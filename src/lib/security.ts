import { lookup } from "node:dns/promises";
import { isIP } from "node:net";
import { request as httpsRequest } from "node:https";
import { DEFAULT_SECURITY } from "@/lib/theme";
import { getSettings } from "@/lib/settings";

function isPrivateIp(ip: string) {
  const value = ip.toLowerCase().replace(/^\[|\]$/g, "");
  const family = isIP(value);
  if (family === 4) {
    const [a, b, c] = value.split(".").map(Number);
    return a === 0 || a === 10 || a === 127 || a >= 224 ||
      (a === 100 && b >= 64 && b <= 127) || (a === 169 && b === 254) ||
      (a === 172 && b >= 16 && b <= 31) || (a === 192 && b === 168) ||
      (a === 192 && b === 0 && (c === 0 || c === 2)) ||
      (a === 198 && (b === 18 || b === 19 || (b === 51 && c === 100))) ||
      (a === 203 && b === 0 && c === 113);
  }
  if (family === 6) {
    // Only global unicast addresses are eligible; IPv4-mapped and special ranges fail closed.
    const first = parseInt(value.split(":")[0], 16);
    if (!Number.isFinite(first) || first < 0x2000 || first > 0x3fff) return true;
    if (/^2001:0?db8:/i.test(value)) return true;
    return false;
  }
  return true;
}

export function assertSameOrigin(request: Request) {
  const origin = request.headers.get("origin");
  if (!origin) return true;
  try {
    const supplied = new URL(origin);
    if (supplied.protocol !== "http:" && supplied.protocol !== "https:") return false;
    const allowedHosts = [
      request.headers.get("x-forwarded-host")?.split(",")[0]?.trim(),
      request.headers.get("host")?.trim(),
      new URL(request.url).host,
    ].filter((host): host is string => Boolean(host));
    return allowedHosts.some((host) => host.toLowerCase() === supplied.host.toLowerCase());
  } catch {
    return false;
  }
}

async function inspectExternalUrl(rawUrl: string) {
  let url: URL;
  try { url = new URL(rawUrl); } catch { throw new Error("Enter a valid absolute URL."); }
  if (url.protocol !== "https:") throw new Error("Only HTTPS URLs are allowed.");
  if (url.username || url.password) throw new Error("URLs with credentials are not allowed.");
  const hostname = url.hostname.toLowerCase().replace(/^\[|\]$/g, "");
  if (isIP(hostname) || hostname === "localhost" || hostname.endsWith(".local") || hostname.endsWith(".internal")) {
    throw new Error("Private, local, and literal IP addresses are blocked.");
  }
  const config = (await getSettings()).security ?? DEFAULT_SECURITY;
  const allowed = (config.allowedDomains || "").split(",").map((domain) => domain.trim().toLowerCase()).filter(Boolean);
  if (!allowed.length || !allowed.some((domain) => hostname === domain || hostname.endsWith(`.${domain}`))) {
    throw new Error(`Domain is not in the owner's allowlist: ${hostname}`);
  }
  let timer: ReturnType<typeof setTimeout> | undefined;
  let addresses: { address: string; family: number }[];
  try {
    addresses = await Promise.race([
      lookup(hostname, { all: true, verbatim: true }),
      new Promise<never>((_, reject) => { timer = setTimeout(() => reject(new Error("DNS lookup timed out.")), 5000); }),
    ]);
  } finally {
    if (timer) clearTimeout(timer);
  }
  if (!addresses.length || addresses.some((address) => isPrivateIp(address.address))) {
    throw new Error("The domain resolves to a private or non-public address.");
  }
  return { url, addresses };
}

export async function validateExternalUrl(rawUrl: string) {
  return (await inspectExternalUrl(rawUrl)).url.toString();
}

type ProbeResponse = { redirect?: string; mime?: string; contentLength?: number };

function requestPinned(url: URL, address: { address: string; family: number }, timeout: number): Promise<ProbeResponse> {
  return new Promise((resolve, reject) => {
    let settled = false;
    const finish = (error: Error | null, result?: ProbeResponse) => {
      if (settled) return;
      settled = true;
      if (error) reject(error);
      else resolve(result ?? {});
    };
    const req = httpsRequest({
      hostname: address.address,
      family: address.family,
      port: url.port ? Number(url.port) : 443,
      servername: url.hostname,
      path: `${url.pathname}${url.search}`,
      method: "GET",
      headers: { Host: url.host, Range: "bytes=0-2047", "User-Agent": "TKStore-Import/1.0" },
      timeout,
      agent: false,
    }, (res) => {
      const status = res.statusCode || 0;
      if (status >= 300 && status < 400 && res.headers.location) {
        finish(null, { redirect: new URL(res.headers.location, url).toString() });
        res.destroy();
        return;
      }
      if (status < 200 || status >= 300) {
        finish(new Error(`Remote server returned ${status}.`));
        res.destroy();
        return;
      }
      const range = res.headers["content-range"];
      const totalFromRange = range?.match(/\/(\d+)$/)?.[1];
      const length = Number(totalFromRange || (status === 206 ? 0 : res.headers["content-length"]) || 0);
      finish(null, { mime: String(res.headers["content-type"] || "").split(";")[0].trim().toLowerCase(), contentLength: length });
      res.destroy();
    });
    req.on("timeout", () => req.destroy(new Error("Remote request timed out.")));
    req.on("error", (error) => finish(error));
    req.end();
  });
}

export async function probeExternalUrl(rawUrl: string, maxBytes: number) {
  const deadline = Date.now() + 12000;
  let next = rawUrl;
  for (let redirects = 0; redirects <= 3; redirects++) {
    const remaining = deadline - Date.now();
    if (remaining <= 0) throw new Error("Remote request timed out.");
    const inspected = await inspectExternalUrl(next);
    const address = inspected.addresses.find((entry) => entry.family === 4) ?? inspected.addresses[0];
    const response = await requestPinned(inspected.url, address, remaining);
    if (response.redirect) {
      if (redirects === 3) throw new Error("Too many redirects.");
      next = response.redirect;
      continue;
    }
    const length = response.contentLength || 0;
    if (!length) throw new Error("Remote server did not provide a verifiable file size.");
    if (length > maxBytes) throw new Error("Remote file exceeds the configured size limit.");
    return { mime: response.mime || "", contentLength: length, finalUrl: inspected.url.toString() };
  }
  throw new Error("Unable to inspect remote URL.");
}
