import dns from "node:dns/promises";
import http from "node:http";
import https from "node:https";
import net from "node:net";
import { AppError } from "../../middleware/errorHandler.js";

const BLOCKED_HOSTNAMES = new Set([
  "localhost",
  "localhost.localdomain",
  "metadata.google.internal",
  "metadata.goog",
  "metadata",
  "instance-data",
]);

const DEFAULT_MAX_REDIRECTS = 3;
const DEFAULT_MAX_BYTES = 1024 * 1024; // 1 MB
const DEFAULT_TIMEOUT_MS = 8000;

function ipv4ToInt(ip) {
  const parts = ip.split(".").map(Number);
  if (parts.length !== 4 || parts.some((p) => Number.isNaN(p) || p < 0 || p > 255)) {
    return null;
  }
  return ((parts[0] << 24) | (parts[1] << 16) | (parts[2] << 8) | parts[3]) >>> 0;
}

function isInCidr4(ipInt, baseIp, prefixLen) {
  const baseInt = ipv4ToInt(baseIp);
  const mask = prefixLen === 0 ? 0 : (~0 << (32 - prefixLen)) >>> 0;
  return (ipInt & mask) === (baseInt & mask);
}

export function isBlockedIp(rawIp) {
  if (!rawIp || typeof rawIp !== "string") return true;
  const ip = rawIp.trim().toLowerCase().replace(/^\[|\]$/g, "").split("%")[0];
  const version = net.isIP(ip);

  if (version === 4) {
    const ipInt = ipv4ToInt(ip);
    if (ipInt === null) return true;
    const blockedCidrs = [
      ["0.0.0.0", 8],        // Unspecified / current network
      ["10.0.0.0", 8],       // RFC1918 private
      ["100.64.0.0", 10],    // Carrier-grade NAT (also Alibaba metadata 100.100.100.200)
      ["127.0.0.0", 8],      // Loopback
      ["169.254.0.0", 16],   // Link-local & AWS/Azure/GCP metadata (169.254.169.254)
      ["172.16.0.0", 12],    // RFC1918 private
      ["192.0.0.0", 24],     // IETF protocol assignments
      ["192.0.2.0", 24],     // TEST-NET-1
      ["192.168.0.0", 16],   // RFC1918 private
      ["198.18.0.0", 15],    // Benchmarking
      ["198.51.100.0", 24],  // TEST-NET-2
      ["203.0.113.0", 24],   // TEST-NET-3
      ["224.0.0.0", 4],      // Multicast
      ["240.0.0.0", 4],      // Reserved / broadcast
    ];
    return blockedCidrs.some(([base, len]) => isInCidr4(ipInt, base, len));
  }

  if (version === 6) {
    // Handle IPv4-mapped IPv6 addresses like ::ffff:127.0.0.1 or ::ffff:169.254.169.254
    const v4MappedMatch = ip.match(/^::ffff:(\d+\.\d+\.\d+\.\d+)$/i);
    if (v4MappedMatch) {
      return isBlockedIp(v4MappedMatch[1]);
    }
    // Check hex IPv4-mapped form ::ffff:7f00:1
    const v4MappedHex = ip.match(/^::ffff:([0-9a-f]{1,4}):([0-9a-f]{1,4})$/i);
    if (v4MappedHex) {
      const hi = parseInt(v4MappedHex[1], 16);
      const lo = parseInt(v4MappedHex[2], 16);
      const dotted = `${(hi >> 8) & 0xff}.${hi & 0xff}.${(lo >> 8) & 0xff}.${lo & 0xff}`;
      return isBlockedIp(dotted);
    }

    if (ip === "::" || ip === "::1") return true;
    // Unique local (fc00::/7 — includes AWS IPv6 metadata fd00:ec2::254)
    if (/^f[cd][0-9a-f]{2}:/.test(ip) || ip.startsWith("fc") || ip.startsWith("fd")) return true;
    // Link-local (fe80::/10)
    if (/^fe[89ab][0-9a-f]:/.test(ip) || ip.startsWith("fe80:")) return true;
    // Multicast (ff00::/8)
    if (ip.startsWith("ff")) return true;
    return false;
  }

  return true;
}

export function validateAndNormalizeWebsiteUrl(rawUrl) {
  if (typeof rawUrl !== "string") {
    throw new AppError("Website URL must be a string", 400, "INVALID_WEBSITE_URL");
  }

  const trimmed = rawUrl.trim();
  if (!trimmed || trimmed.length > 2048) {
    throw new AppError("Website URL is required", 400, "INVALID_WEBSITE_URL");
  }

  let parsed;
  try {
    parsed = new URL(trimmed);
  } catch {
    throw new AppError(
      "Enter a valid http:// or https:// website URL",
      400,
      "INVALID_WEBSITE_URL"
    );
  }

  if (parsed.protocol !== "http:" && parsed.protocol !== "https:") {
    throw new AppError(
      "Only http:// and https:// URLs are supported",
      400,
      "UNSUPPORTED_URL_PROTOCOL"
    );
  }

  if (parsed.username || parsed.password) {
    throw new AppError(
      "URLs containing credentials are not allowed",
      400,
      "UNSAFE_WEBSITE_URL"
    );
  }

  const hostname = parsed.hostname.toLowerCase().replace(/\.$/, "").replace(/^\[|\]$/g, "");
  if (!hostname) {
    throw new AppError("Website URL is missing a hostname", 400, "INVALID_WEBSITE_URL");
  }

  if (
    BLOCKED_HOSTNAMES.has(hostname) ||
    hostname.endsWith(".localhost") ||
    hostname.endsWith(".local") ||
    hostname.endsWith(".internal")
  ) {
    throw new AppError(
      "Access to local or internal hostnames is blocked",
      400,
      "SSRF_BLOCKED"
    );
  }

  // If hostname is already an IP literal, validate it immediately
  if (net.isIP(hostname)) {
    if (isBlockedIp(hostname)) {
      throw new AppError(
        "Access to private, loopback, or metadata IP addresses is blocked",
        400,
        "SSRF_BLOCKED"
      );
    }
  } else if (!hostname.includes(".")) {
    throw new AppError(
      "Enter a publicly accessible domain name",
      400,
      "INVALID_WEBSITE_URL"
    );
  }

  parsed.hash = "";
  return parsed;
}

export async function resolveAndValidateHost(hostname, resolver = dns.lookup) {
  const cleanHost = hostname.toLowerCase().replace(/\.$/, "").replace(/^\[|\]$/g, "");

  if (net.isIP(cleanHost)) {
    if (isBlockedIp(cleanHost)) {
      throw new AppError(
        "Access to private, loopback, or metadata IP addresses is blocked",
        400,
        "SSRF_BLOCKED"
      );
    }
    return { address: cleanHost, family: net.isIP(cleanHost) };
  }

  let addresses;
  try {
    addresses = await resolver(cleanHost, { all: true, verbatim: true });
  } catch {
    throw new AppError(
      "Could not resolve website domain",
      400,
      "DNS_RESOLUTION_FAILED"
    );
  }

  if (!addresses || addresses.length === 0) {
    throw new AppError(
      "Website domain resolved to no IP addresses",
      400,
      "DNS_RESOLUTION_FAILED"
    );
  }

  for (const record of addresses) {
    if (isBlockedIp(record.address)) {
      throw new AppError(
        "Website domain resolves to a blocked internal IP address",
        400,
        "SSRF_BLOCKED"
      );
    }
  }

  return addresses[0];
}

function singlePinnedRequest(parsedUrl, pinned, { timeoutMs, maxBytes }) {
  const isHttps = parsedUrl.protocol === "https:";
  const transport = isHttps ? https : http;
  const hostname = parsedUrl.hostname.replace(/^\[|\]$/g, "");

  return new Promise((resolve, reject) => {
    const req = transport.request(
      {
        protocol: parsedUrl.protocol,
        hostname,
        port: parsedUrl.port || (isHttps ? 443 : 80),
        path: `${parsedUrl.pathname}${parsedUrl.search}`,
        method: "GET",
        headers: {
          "User-Agent": "BriefberryBot/1.0 (+https://briefberry.ai)",
          Accept: "text/html,application/xhtml+xml;q=0.9,*/*;q=0.1",
          "Accept-Language": "en-US,en;q=0.8",
          Host: parsedUrl.host,
        },
        // Pin DNS lookup to the already-validated IP to prevent DNS rebinding (TOCTOU)
        lookup: (_host, opts, cb) => {
          if (opts?.all) {
            cb(null, [{ address: pinned.address, family: pinned.family }]);
          } else {
            cb(null, pinned.address, pinned.family);
          }
        },
        servername: isHttps ? hostname : undefined,
        timeout: timeoutMs,
      },
      (res) => {
        const statusCode = res.statusCode || 0;
        const location = res.headers.location;
        const contentType = String(res.headers["content-type"] || "");

        // Redirect response — drain and return location for manual revalidation
        if (statusCode >= 300 && statusCode < 400 && location) {
          res.resume();
          resolve({ statusCode, location, contentType, body: "" });
          return;
        }

        const declaredLength = Number(res.headers["content-length"] || 0);
        if (declaredLength > maxBytes) {
          res.destroy();
          reject(new AppError("Website response exceeds size limit", 413, "RESPONSE_TOO_LARGE"));
          return;
        }

        const chunks = [];
        let receivedBytes = 0;

        res.on("data", (chunk) => {
          receivedBytes += chunk.length;
          if (receivedBytes > maxBytes) {
            res.destroy();
            reject(new AppError("Website response exceeds size limit", 413, "RESPONSE_TOO_LARGE"));
            return;
          }
          chunks.push(chunk);
        });

        res.on("end", () => {
          resolve({
            statusCode,
            location: null,
            contentType,
            body: Buffer.concat(chunks).toString("utf8"),
          });
        });

        res.on("error", (err) => reject(err));
      }
    );

    req.on("timeout", () => {
      req.destroy(new AppError("Website request timed out", 504, "FETCH_TIMEOUT"));
    });

    req.on("error", (err) => {
      if (err instanceof AppError) {
        reject(err);
      } else {
        reject(new AppError("Failed to fetch public website page", 502, "FETCH_FAILED"));
      }
    });

    req.end();
  });
}

/**
 * Safely fetch a public website URL with full SSRF, DNS-rebinding, redirect,
 * timeout, and response-size protections.
 */
export async function safeFetchPublicPage(
  rawUrl,
  {
    maxRedirects = DEFAULT_MAX_REDIRECTS,
    maxBytes = DEFAULT_MAX_BYTES,
    timeoutMs = DEFAULT_TIMEOUT_MS,
    allowedContentTypes = ["text/html", "application/xhtml+xml"],
    resolver = dns.lookup,
    requestFn = singlePinnedRequest,
  } = {}
) {
  let currentUrl = validateAndNormalizeWebsiteUrl(rawUrl);

  for (let hop = 0; hop <= maxRedirects; hop += 1) {
    const pinned = await resolveAndValidateHost(currentUrl.hostname, resolver);
    const response = await requestFn(currentUrl, pinned, { timeoutMs, maxBytes });

    if (response.statusCode >= 300 && response.statusCode < 400 && response.location) {
      if (hop === maxRedirects) {
        throw new AppError("Website exceeded maximum redirect limit", 400, "TOO_MANY_REDIRECTS");
      }
      const nextUrl = new URL(response.location, currentUrl.toString()).toString();
      currentUrl = validateAndNormalizeWebsiteUrl(nextUrl);
      continue;
    }

    if (response.statusCode < 200 || response.statusCode >= 300) {
      throw new AppError(
        `Website returned HTTP ${response.statusCode}`,
        502,
        "UPSTREAM_HTTP_ERROR"
      );
    }

    if (
      response.contentType &&
      allowedContentTypes.length > 0 &&
      !allowedContentTypes.some((ct) =>
        response.contentType.toLowerCase().includes(ct.toLowerCase())
      )
    ) {
      throw new AppError(
        "Website URL did not return an HTML page",
        400,
        "UNSUPPORTED_CONTENT_TYPE"
      );
    }

    return {
      finalUrl: currentUrl.toString(),
      statusCode: response.statusCode,
      contentType: response.contentType,
      html: response.body,
    };
  }

  throw new AppError("Website exceeded maximum redirect limit", 400, "TOO_MANY_REDIRECTS");
}
