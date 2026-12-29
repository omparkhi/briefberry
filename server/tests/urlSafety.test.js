import { describe, it, expect, vi } from "vitest";
import {
  isBlockedIp,
  validateAndNormalizeWebsiteUrl,
  resolveAndValidateHost,
  safeFetchPublicPage,
} from "../src/modules/business-profile/urlSafety.js";

describe("URL Validation & SSRF Security (M02-T002 / QA-018)", () => {
  it("blocks private, loopback, link-local, metadata, and reserved IPv4/IPv6 addresses", () => {
    const blockedIps = [
      "127.0.0.1",
      "127.255.255.254",
      "10.0.0.1",
      "172.16.0.1",
      "172.31.255.255",
      "192.168.1.1",
      "169.254.169.254",
      "100.100.100.200",
      "0.0.0.0",
      "::1",
      "::",
      "::ffff:127.0.0.1",
      "::ffff:169.254.169.254",
      "fd00:ec2::254",
      "fe80::1",
    ];
    for (const ip of blockedIps) {
      expect(isBlockedIp(ip), `Expected ${ip} to be blocked`).toBe(true);
    }

    expect(isBlockedIp("93.184.216.34")).toBe(false);
    expect(isBlockedIp("8.8.8.8")).toBe(false);
  });

  it("rejects malformed URLs, unsupported protocols, credentials, and localhost", () => {
    expect(() => validateAndNormalizeWebsiteUrl("")).toThrow();
    expect(() => validateAndNormalizeWebsiteUrl("not a url")).toThrow();
    expect(() => validateAndNormalizeWebsiteUrl("file:///etc/passwd")).toThrow(/http/i);
    expect(() => validateAndNormalizeWebsiteUrl("ftp://example.com")).toThrow(/http/i);
    expect(() => validateAndNormalizeWebsiteUrl("javascript:alert(1)")).toThrow(/http/i);
    expect(() => validateAndNormalizeWebsiteUrl("https://user:pass@example.com")).toThrow(/credentials/i);
    expect(() => validateAndNormalizeWebsiteUrl("http://localhost:5000")).toThrow(/blocked/i);
    expect(() => validateAndNormalizeWebsiteUrl("http://127.0.0.1")).toThrow(/blocked/i);
    expect(() => validateAndNormalizeWebsiteUrl("http://169.254.169.254/latest/meta-data/")).toThrow(/blocked/i);
    expect(() => validateAndNormalizeWebsiteUrl("http://metadata.google.internal")).toThrow(/blocked/i);
    expect(() => validateAndNormalizeWebsiteUrl("http://service.internal")).toThrow(/blocked/i);
  });

  it("accepts and normalizes valid public URLs (strips hash)", () => {
    const parsed = validateAndNormalizeWebsiteUrl("https://example.com/about#team");
    expect(parsed.toString()).toBe("https://example.com/about");
  });

  it("blocks DNS names that resolve to private/metadata IPs (DNS rebinding guard)", async () => {
    const fakeResolver = vi.fn().mockResolvedValue([{ address: "169.254.169.254", family: 4 }]);
    await expect(resolveAndValidateHost("evil.example.com", fakeResolver)).rejects.toThrow(
      /blocked internal IP/i
    );
  });

  it("QA-018: blocks redirects to private, localhost, or metadata IPs", async () => {
    const publicResolver = vi.fn().mockResolvedValue([{ address: "93.184.216.34", family: 4 }]);

    for (const target of [
      "http://127.0.0.1:8080/secret",
      "http://169.254.169.254/latest/meta-data/",
      "http://10.0.0.5/admin",
      "http://localhost/internal",
    ]) {
      const requestFn = vi.fn().mockResolvedValueOnce({
        statusCode: 302,
        location: target,
        contentType: "text/html",
        body: "",
      });

      await expect(
        safeFetchPublicPage("https://public.example.com", {
          resolver: publicResolver,
          requestFn,
        })
      ).rejects.toThrow(/blocked/i);
      expect(requestFn).toHaveBeenCalledTimes(1);
    }
  });

  it("enforces maximum redirect limit", async () => {
    const publicResolver = vi.fn().mockResolvedValue([{ address: "93.184.216.34", family: 4 }]);
    const requestFn = vi.fn().mockResolvedValue({
      statusCode: 302,
      location: "https://public.example.com/loop",
      contentType: "text/html",
      body: "",
    });

    await expect(
      safeFetchPublicPage("https://public.example.com", {
        maxRedirects: 2,
        resolver: publicResolver,
        requestFn,
      })
    ).rejects.toThrow(/redirect limit/i);
  });

  it("rejects non-HTML content types", async () => {
    const publicResolver = vi.fn().mockResolvedValue([{ address: "93.184.216.34", family: 4 }]);
    const requestFn = vi.fn().mockResolvedValue({
      statusCode: 200,
      location: null,
      contentType: "application/pdf",
      body: "%PDF-1.7",
    });

    await expect(
      safeFetchPublicPage("https://public.example.com/file.pdf", {
        resolver: publicResolver,
        requestFn,
      })
    ).rejects.toThrow(/HTML/i);
  });
});
