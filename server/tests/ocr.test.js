import { EventEmitter } from "node:events";
import { expect, it, vi } from "vitest";
import { parseDocument } from "../src/modules/business-profile/documents.js";
import { leaseOcr, limits, remainingBudget, superviseParser } from "../src/modules/business-profile/ocrBudget.js";
import { mergeText, usefulText } from "../src/modules/business-profile/pdfOcr.js";
import { makePdf } from "./fixtures/ocrPdf.js";

function parse(types, options = {}) {
  return parseDocument("fixture.pdf", makePdf(types), { acquire: async () => () => {}, ...options });
}

it("keeps native and blank pages out of OCR", async () => {
  const acquire = vi.fn();
  const result = await parse(["native", "blank"], { acquire });
  expect(acquire).not.toHaveBeenCalled();
  expect(result.ocrPages).toBe(0);
  expect(result.pages.map((p) => p.method)).toEqual(["text", "blank"]);
  expect(result.text).toContain("Company Profile");
}, 40000);

it("reads a full scan and mixed pages in order, once per page, with one worker lease", async () => {
  const release = vi.fn();
  const acquire = vi.fn(async () => release);
  const onScan = vi.fn();
  const result = await parse(["scan", "native", "mixed"], { acquire, onScan });
  expect(result.issues).toEqual([]);
  expect(result.text).toMatch(/Page 1.*Page 2.*Page 3/i);
  expect(result.text.match(/Company Profile/gi)).toHaveLength(3);
  expect(result.pages.map((p) => p.method)).toEqual(["ocr", "text", "mixed"]);
  expect(onScan.mock.calls.flat()).toEqual([1, 3]);
  expect(acquire).toHaveBeenCalledTimes(1);
  expect(release).toHaveBeenCalledTimes(1);
}, 90000);

it("reports low confidence, render bounds and page limits without discarding later native pages", async () => {
  const result = await parse(["low", "large", "scan", "native"], { config: { ...limits, pages: 1 } });
  expect(result.issues.map((p) => p.issue)).toEqual(["low confidence", "render size limit", "OCR page limit"]);
  expect(result.text).toMatch(/^Briefberry Company Profile Page 4/);
}, 60000);

it("rejects password-protected PDFs, broken PDFs, too many pages and unsupported images", async () => {
  for (const data of [makePdf(["native"], true), Buffer.from("%PDF-1.7\ninvalid\n%%EOF"), makePdf(Array(101).fill("blank"))]) {
    await expect(parseDocument("file.pdf", data)).rejects.toMatchObject({ code: "UNREADABLE_DOCUMENT" });
  }
  expect(() => parseDocument("file.jpg", Buffer.from("image"))).toThrow();
}, 45000);

it("deduplicates native and OCR lines and rejects corrupt glyphs", () => {
  expect(usefulText("������")).toBe(false);
  expect(mergeText("Company Profile", "COMPANY PROFILE\nProduct details\nProduct details")).toBe("Company Profile Product details");
});

it("enforces a combined budget across documents", () => {
  expect(remainingBudget([{ ocrPages: 9, ocrMs: 80000 }, { ocrPages: 11, ocrMs: 100000 }]))
    .toMatchObject({ pages: 0, budgetMs: 0 });
  expect(() => remainingBudget([{ ocrPages: 21 }])).toThrow();
  expect(() => remainingBudget([{ ocrMs: 180001 }])).toThrow();
});

it("rejects simultaneous OCR reservations and releases only the owning token", async () => {
  let owner;
  const store = {
    set: async (_key, token, px, ttl, nx) => {
      expect([px, nx]).toEqual(["PX", "NX"]);
      expect(ttl).toBeGreaterThan(limits.budgetMs);
      if (owner) return null;
      owner = token;
      return "OK";
    },
    eval: async (_script, _n, _key, token) => { if (owner === token) owner = null; },
  };
  const results = await Promise.allSettled([leaseOcr(store, limits), leaseOcr(store, limits)]);
  expect(results[1].reason.code).toBe("OCR_BUSY");
  await results[0].value();
  const release = await leaseOcr(store, limits);
  await results[0].value();
  expect(owner).toBeTruthy();
  await release();
  expect(owner).toBeNull();
});

it.each(["page", "budget", "crash", "abort"])("terminates or recovers from %s and cleans up", async (mode) => {
  const child = Object.assign(new EventEmitter(), { connected: true, send: vi.fn() });
  child.kill = vi.fn(() => child.emit("close", 1));
  const release = vi.fn();
  const controller = new AbortController();
  const pending = superviseParser(child, {}, {
    config: { ...limits, pageMs: mode === "page" ? 25 : 500, budgetMs: mode === "budget" ? 25 : 1000 },
    acquire: async () => release, signal: controller.signal,
  });
  child.emit("message", { plan: [{ page: 1, text: "Native" }, { page: 2, text: "", pending: true }] });
  await Promise.resolve();
  child.emit("message", { start: 2 });
  if (mode === "crash") child.emit("close", 1);
  if (mode === "abort") {
    controller.abort();
    await expect(pending).rejects.toMatchObject({ code: "CANCELLED" });
  } else {
    const result = await pending;
    expect(result.text).toBe("Native");
    expect(result.issues[0].issue).toBe({ page: "OCR page timeout", budget: "OCR time limit", crash: "OCR interrupted" }[mode]);
  }
  if (mode !== "crash") expect(child.kill).toHaveBeenCalled();
  expect(release).toHaveBeenCalledTimes(1);
});
