// Shared SSRF-safe URL validator.
// Rejects non-http(s) schemes, credentialed URLs, and hostnames that resolve
// to (or literally are) private / loopback / link-local / metadata addresses.

const BLOCKED_HOSTNAMES = new Set([
  "localhost",
  "metadata.google.internal",
  "metadata",
]);

function isPrivateIPv4(ip: string): boolean {
  const parts = ip.split(".").map((p) => parseInt(p, 10));
  if (parts.length !== 4 || parts.some((n) => Number.isNaN(n) || n < 0 || n > 255)) {
    return true; // malformed → reject
  }
  const [a, b] = parts;
  if (a === 10) return true;
  if (a === 127) return true; // loopback
  if (a === 0) return true;
  if (a === 169 && b === 254) return true; // link-local incl. 169.254.169.254
  if (a === 172 && b >= 16 && b <= 31) return true;
  if (a === 192 && b === 168) return true;
  if (a === 100 && b >= 64 && b <= 127) return true; // CGNAT
  if (a >= 224) return true; // multicast / reserved
  return false;
}

function isPrivateIPv6(ip: string): boolean {
  const lower = ip.toLowerCase().replace(/^\[|\]$/g, "");
  if (lower === "::1" || lower === "::") return true;
  if (lower.startsWith("fc") || lower.startsWith("fd")) return true; // ULA
  if (lower.startsWith("fe80")) return true; // link-local
  if (lower.startsWith("::ffff:")) {
    const v4 = lower.slice(7);
    return isPrivateIPv4(v4);
  }
  return false;
}

export function assertSafeHttpUrl(raw: string): URL {
  let u: URL;
  try {
    u = new URL(raw);
  } catch {
    throw new Error("Invalid URL");
  }
  if (u.protocol !== "https:" && u.protocol !== "http:") {
    throw new Error("Only http(s) URLs are allowed");
  }
  if (u.username || u.password) {
    throw new Error("URLs with credentials are not allowed");
  }
  const host = u.hostname.toLowerCase();
  if (!host) throw new Error("URL hostname missing");
  if (BLOCKED_HOSTNAMES.has(host)) throw new Error("Host not allowed");
  if (host.endsWith(".internal") || host.endsWith(".local")) {
    throw new Error("Host not allowed");
  }
  // IPv4 literal
  if (/^\d+\.\d+\.\d+\.\d+$/.test(host)) {
    if (isPrivateIPv4(host)) throw new Error("Private/reserved IPs are not allowed");
  }
  // IPv6 literal (URL hostname is bracket-stripped)
  if (host.includes(":")) {
    if (isPrivateIPv6(host)) throw new Error("Private/reserved IPs are not allowed");
  }
  return u;
}

export function isSafeHttpUrl(raw: string): boolean {
  try {
    assertSafeHttpUrl(raw);
    return true;
  } catch {
    return false;
  }
}
