import { access } from "node:fs/promises";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

export function usefulText(text) {
  const words = text.match(/[\p{L}\p{N}]+/gu) ?? [];
  const meaningful = words.filter((word) => /\p{L}{2}/u.test(word) && !/^(.)\1{3,}$/u.test(word));
  const symbols = text.replace(/\s/g, "");
  return meaningful.length > 0 && meaningful.length * 4 >= words.length &&
    !/[\uFFFD\p{Co}\p{Cc}]/u.test(text) &&
    words.join("").length >= symbols.length * 0.55;
}

function canonical(value) {
  return value.normalize("NFKC").toLowerCase().replace(/[^\p{L}\p{N}]/gu, "");
}

export function mergeText(native, recognized) {
  let result = native;
  for (const line of recognized.split(/\r?\n/)) {
    const key = canonical(line);
    if (!key || canonical(result).includes(key)) continue;
    if (result && key.includes(canonical(result))) result = line.trim();
    else result = (result + " " + line.trim()).trim();
  }
  return result;
}

// Resolve the packaged model before starting the worker. Never use the CDN default.
export async function createEnglishReader(config) {
  const { default: tesseract } = await import("tesseract.js");
  const root = dirname(fileURLToPath(import.meta.resolve("@tesseract.js-data/eng")));
  const langPath = join(root, "4.0.0_best_int");
  await access(join(langPath, config.language + ".traineddata.gz"));
  const worker = await tesseract.createWorker(config.language, 1, {
    langPath, cacheMethod: "none", errorHandler: () => {},
  });
  return {
    async recognize(image) {
      const { data: result } = await worker.recognize(image, {}, { text: true, blocks: true });
      if (!(result.confidence >= config.minConfidence)) return { text: "", incomplete: true };
      const lines = (result.blocks ?? []).flatMap((block) => block.paragraphs.flatMap((p) => p.lines));
      const trusted = lines.filter((line) => line.confidence >= config.minConfidence);
      return { text: trusted.map((line) => line.text.trim()).join("\n"), incomplete: trusted.length !== lines.length };
    },
    close: () => worker.terminate(),
  };
}

function dimensions(page, config) {
  const view = page.getViewport({ scale: config.dpi / 72 });
  const width = Math.ceil(view.width);
  const height = Math.ceil(view.height);
  if (![width, height].every((n) => Number.isSafeInteger(n) && n > 0 && n <= config.maxDimension) ||
      width * height > config.maxPixels) return null;
  return { view, width, height };
}

async function inspect(page, OPS, config) {
  let text = "";
  let failed = false;
  try {
    const content = await page.getTextContent();
    text = content.items.map((item) => item.str).join(" ").replace(/\s+/g, " ").trim();
  } catch { failed = true; }
  const readable = usefulText(text);
  const ops = await page.getOperatorList();
  const images = [OPS.paintImageXObject, OPS.paintInlineImageXObject, OPS.paintImageMaskXObject,
    OPS.paintImageXObjectRepeat, OPS.paintInlineImageXObjectGroup];
  let largest = 0;
  let painted = false;
  for (let i = 0; i < ops.fnArray.length; i++) {
    const op = ops.fnArray[i];
    if (images.includes(op)) {
      const [image, w, h] = ops.argsArray[i];
      largest = Math.max(largest, (image?.width ?? w ?? 0) * (image?.height ?? h ?? 0) || 1);
    }
    if ([OPS.constructPath, OPS.showText, OPS.showSpacedText, OPS.shadingFill].includes(op)) painted = true;
  }
  const words = text.split(" ").length;
  const needsOcr = failed || (!readable && (text || largest || painted)) ||
    (readable && largest >= 250000 && words < 60);
  const row = { page: page.pageNumber, text: readable || !needsOcr ? text : "", method: text ? "text" : "blank" };
  if (needsOcr) {
    if (dimensions(page, config)) row.pending = true;
    else row.issue = "render size limit";
  }
  return row;
}

async function recognizePage(page, reader, config, pdfjs) {
  const { createCanvas } = await import("@napi-rs/canvas");
  const { width, height, view } = dimensions(page, config);
  const canvas = createCanvas(width, height);
  try {
    await page.render({ canvasContext: canvas.getContext("2d"), viewport: view,
      annotationMode: pdfjs.AnnotationMode.DISABLE, background: "white" }).promise;
    const scan = await reader.recognize(canvas.toBuffer("image/png"));
    return usefulText(scan.text.replace(/\s+/g, " ").trim()) ? scan : { text: "", incomplete: true };
  } finally {
    canvas.width = canvas.height = 1;
    page.cleanup();
  }
}

export async function processPdf(buffer, config, channel) {
  if (buffer.subarray(0, 5).toString() !== "%PDF-" || !buffer.subarray(-2048).includes("%%EOF")) throw Error();
  const pdfjs = await import("pdfjs-dist/legacy/build/pdf.mjs");
  const task = pdfjs.getDocument({
    data: new Uint8Array(buffer), enableScripting: false, isEvalSupported: false, enableXfa: false,
    useSystemFonts: false, disableFontFace: true, stopAtErrors: true, verbosity: 0,
    maxImageSize: 16000000, canvasMaxAreaInBytes: config.maxPixels * 4,
  });
  let reader;
  try {
    const file = await task.promise;
    if (file.numPages > 100 || !file.numPages || (await file.getMetadata()).info.EncryptFilterName) throw Error();
    const rows = [];
    let remaining = 30000;
    for (let n = 1; n <= file.numPages; n++) {
      if (remaining <= 0) {
        rows.push({ page: n, text: "", issue: "text limit" });
        continue;
      }
      let page;
      try {
        page = await file.getPage(n);
        const row = await inspect(page, pdfjs.OPS, config);
        if (row.text.length > remaining) {
          row.text = row.text.slice(0, remaining);
          row.issue = "text limit";
          delete row.pending;
        }
        remaining -= row.text.length;
        rows.push(row);
      } catch {
        rows.push({ page: n, text: "", issue: "unreadable page" });
      } finally { page?.cleanup(); }
    }
    const candidates = rows.filter((row) => row.pending);
    if (!candidates.length) return { rows };
    const permitted = await channel.plan(rows);
    for (const row of candidates.slice(0, permitted)) {
      await channel.start(row.page);
      const start = performance.now();
      if (!reader) reader = await createEnglishReader(config);
      const initMs = performance.now() - start;
      const scan = await recognizePage(await file.getPage(row.page), reader, config, pdfjs);
      const text = mergeText(row.text, scan.text);
      const method = row.text ? "mixed" : "ocr";
      channel.result({ page: row.page, text: text.slice(0, 30000), method, initMs,
        issue: text.length > 30000 ? "text limit" : scan.incomplete ? "low confidence" : undefined });
    }
    return { finished: true };
  } finally {
    await reader?.close();
    await task.destroy();
  }
}
