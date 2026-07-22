import { validateUrl } from "@/lib/validate-url";

const BLOCKED_HOSTNAMES = new Set([
  "localhost",
  "127.0.0.1",
  "0.0.0.0",
  "[::1]",
]);

function isPrivateIpv4(hostname: string): boolean {
  const parts = hostname.split(".").map(Number);
  if (parts.length !== 4 || parts.some((p) => Number.isNaN(p))) return false;

  const [a, b] = parts;
  if (a === 10) return true;
  if (a === 127) return true;
  if (a === 0) return true;
  if (a === 169 && b === 254) return true;
  if (a === 192 && b === 168) return true;
  if (a === 172 && b >= 16 && b <= 31) return true;

  return false;
}

export function assertPublicHttpUrl(input: string): string {
  const result = validateUrl(input);
  if (!result.valid) {
    throw new Error(result.error);
  }

  const parsed = new URL(result.normalized);

  if (!["http:", "https:"].includes(parsed.protocol)) {
    throw new Error("Only HTTP and HTTPS URLs are allowed.");
  }

  const hostname = parsed.hostname.toLowerCase();
  const allowLocal = process.env.UXRADAR_ALLOW_LOCAL_SCAN === "1";

  if (
    !allowLocal &&
    (BLOCKED_HOSTNAMES.has(hostname) ||
      hostname.endsWith(".local") ||
      hostname.endsWith(".internal") ||
      isPrivateIpv4(hostname))
  ) {
    throw new Error("Scans of local or private network addresses are not allowed.");
  }

  return parsed.href;
}
