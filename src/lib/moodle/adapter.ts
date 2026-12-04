import { lookup } from "node:dns/promises";
import { isIP } from "node:net";
import { request as httpsRequest } from "node:https";

export type MoodleCapability = "siteInfo" | "listCourses";
export type MoodleRemoteCourse = { id: string; name: string; shortName?: string; remoteCode?: string; url?: string; visible: boolean };
export type MoodleSiteInfo = { userId: string; fullName?: string; version?: string };
export type MoodleAdapter = {
  readonly authMode: "OAUTH2" | "WEB_SERVICE";
  readonly capabilities: ReadonlySet<MoodleCapability>;
  siteInfo(): Promise<MoodleSiteInfo>;
  listCourses(): Promise<MoodleRemoteCourse[]>;
};

export class MoodleAdapterError extends Error {
  readonly code: "UNSAFE_URL" | "UNSUPPORTED" | "REMOTE_ERROR" | "REMOTE_RETRYABLE" | "INVALID_RESPONSE" | "TIMEOUT";
  constructor(code: "UNSAFE_URL" | "UNSUPPORTED" | "REMOTE_ERROR" | "REMOTE_RETRYABLE" | "INVALID_RESPONSE" | "TIMEOUT") { super(code); this.code = code; }
}

function isPrivateIpv4(address: string) {
  const [a, b] = address.split(".").map(Number);
  return a === 0 || a === 10 || a === 127 || a >= 224 || (a === 169 && b === 254) || (a === 172 && b >= 16 && b <= 31) || (a === 192 && b === 168) || (a === 100 && b >= 64 && b <= 127);
}
function isPrivateIp(address: string) {
  if (isIP(address) === 4) return isPrivateIpv4(address);
  if (isIP(address) === 6) return address === "::1" || address === "::" || address.toLowerCase().startsWith("fc") || address.toLowerCase().startsWith("fd") || address.toLowerCase().startsWith("fe80:") || address.startsWith("::ffff:");
  return true;
}

export async function assertSafeMoodleUrl(raw: string): Promise<URL> {
  let url: URL;
  try { url = new URL(raw); } catch { throw new MoodleAdapterError("UNSAFE_URL"); }
  if (url.protocol !== "https:" || url.username || url.password || url.hash || url.port && url.port !== "443") throw new MoodleAdapterError("UNSAFE_URL");
  const hostname = url.hostname.toLowerCase().replace(/\.$/, "");
  if (["localhost", "localhost.localdomain"].includes(hostname) || hostname.endsWith(".localhost") || hostname.endsWith(".local") || isPrivateIp(hostname)) throw new MoodleAdapterError("UNSAFE_URL");
  try {
    const addresses = await lookup(hostname, { all: true, verbatim: true });
    if (!addresses.length || addresses.some(({ address }) => isPrivateIp(address))) throw new MoodleAdapterError("UNSAFE_URL");
  } catch (error) { if (error instanceof MoodleAdapterError) throw error; throw new MoodleAdapterError("UNSAFE_URL"); }
  url.hostname = hostname;
  return url;
}

async function pinnedHttpsRequest(url: URL, init: RequestInit): Promise<unknown> {
  const addresses = await lookup(url.hostname, { all: true, verbatim: true });
  if (!addresses.length || addresses.some(({ address }) => isPrivateIp(address))) throw new MoodleAdapterError("UNSAFE_URL");
  const { address, family } = addresses[0]!;
  return new Promise((resolve, reject) => {
    let settled = false;
    const finish = (error?: Error, value?: unknown) => { if (settled) return; settled = true; clearTimeout(timer); if (error) reject(error); else resolve(value); };
    const timer = setTimeout(() => { req.destroy(); finish(new MoodleAdapterError("TIMEOUT")); }, 8000);
    const headers = Object.fromEntries(new Headers(init.headers).entries());
    headers.accept = "application/json";
    const req = httpsRequest(url, {
      method: init.method ?? "GET", headers,
      lookup: (_hostname, _options, callback) => callback(null, address, family),
    }, (response) => {
      const status = response.statusCode ?? 0;
      if (status >= 300 && status < 400) { response.resume(); finish(new MoodleAdapterError("UNSAFE_URL")); return; }
      if (status < 200 || status >= 300) { response.resume(); finish(new MoodleAdapterError(status === 429 || status >= 500 ? "REMOTE_RETRYABLE" : "REMOTE_ERROR")); return; }
      const chunks: Buffer[] = [];
      let size = 0;
      response.on("data", (chunk: Buffer) => { size += chunk.length; if (size > 1_000_000) { response.destroy(); finish(new MoodleAdapterError("INVALID_RESPONSE")); } else chunks.push(chunk); });
      response.on("end", () => { try { finish(undefined, JSON.parse(Buffer.concat(chunks).toString("utf8"))); } catch { finish(new MoodleAdapterError("INVALID_RESPONSE")); } });
      response.on("error", () => finish(new MoodleAdapterError("REMOTE_ERROR")));
    });
    req.on("error", (error) => finish(error instanceof MoodleAdapterError ? error : new MoodleAdapterError("REMOTE_ERROR")));
    if (typeof init.body === "string") req.write(init.body);
    req.end();
  });
}

async function request(url: URL, init: RequestInit = {}, fetcher: typeof fetch = fetch) {
  try {
    if (fetcher === fetch) return await pinnedHttpsRequest(url, init);
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 8000);
    try {
      const response = await fetcher(url, { ...init, redirect: "manual", signal: controller.signal, headers: { accept: "application/json", ...init.headers } });
      if (response.status >= 300 && response.status < 400) throw new MoodleAdapterError("UNSAFE_URL");
      if (!response.ok) throw new MoodleAdapterError(response.status === 429 || response.status >= 500 ? "REMOTE_RETRYABLE" : "REMOTE_ERROR");
      return await response.json() as unknown;
    } finally { clearTimeout(timer); }
  } catch (error) {
    if (error instanceof MoodleAdapterError) throw error;
    if (error instanceof Error && error.name === "AbortError") throw new MoodleAdapterError("TIMEOUT");
    throw new MoodleAdapterError("REMOTE_ERROR");
  }
}

function object(value: unknown): Record<string, unknown> {
  if (!value || typeof value !== "object" || Array.isArray(value)) throw new MoodleAdapterError("INVALID_RESPONSE");
  const record = value as Record<string, unknown>;
  if (typeof record.exception === "string" || typeof record.error === "string") throw new MoodleAdapterError("REMOTE_ERROR");
  return record;
}

export class MoodleWebServiceAdapter implements MoodleAdapter {
  readonly authMode = "WEB_SERVICE" as const;
  readonly capabilities: Set<MoodleCapability>;
  private readonly root: URL;
  private readonly baseUrl: URL;
  private readonly token: string;
  private readonly fetcher: typeof fetch;
  private readonly urlValidator: (raw: string) => Promise<URL>;
  constructor(instanceUrl: URL, token: string, capabilities: Iterable<MoodleCapability> = ["siteInfo", "listCourses"], fetcher: typeof fetch = fetch, urlValidator: (raw: string) => Promise<URL> = assertSafeMoodleUrl) {
    this.token = token;
    this.fetcher = fetcher;
    this.urlValidator = urlValidator;
    this.baseUrl = new URL(instanceUrl);
    this.root = new URL(instanceUrl);
    this.root.pathname = `${this.root.pathname.replace(/\/$/, "")}/webservice/rest/server.php`;
    this.root.search = "";
    this.capabilities = new Set(capabilities);
  }
  private async call<T>(functionName: string, parameters: Record<string, string> = {}): Promise<T> {
    const safe = await this.urlValidator(this.root.toString());
    const body = new URLSearchParams({ wstoken: this.token, wsfunction: functionName, moodlewsrestformat: "json", ...parameters });
    for (let attempt = 0; attempt < 3; attempt += 1) {
      try { return await request(safe, { method: "POST", headers: { "content-type": "application/x-www-form-urlencoded" }, body }, this.fetcher) as T; }
      catch (error) {
        const retryable = error instanceof MoodleAdapterError && ["REMOTE_RETRYABLE", "TIMEOUT"].includes(error.code);
        if (!retryable || attempt === 2) throw error;
        await new Promise((resolve) => setTimeout(resolve, 150 * (2 ** attempt)));
      }
    }
    throw new MoodleAdapterError("REMOTE_ERROR");
  }
  async discoverCapabilities(): Promise<ReadonlySet<MoodleCapability>> {
    try { await this.siteInfo(); } catch { this.capabilities.delete("siteInfo"); this.capabilities.delete("listCourses"); return this.capabilities; }
    try { await this.listCourses(); } catch { this.capabilities.delete("listCourses"); }
    return this.capabilities;
  }
  async siteInfo(): Promise<MoodleSiteInfo> {
    if (!this.capabilities.has("siteInfo")) throw new MoodleAdapterError("UNSUPPORTED");
    const info = object(await this.call("core_webservice_get_site_info"));
    if (typeof info.userid !== "number" && typeof info.userid !== "string") throw new MoodleAdapterError("INVALID_RESPONSE");
    return { userId: String(info.userid), fullName: typeof info.fullname === "string" ? info.fullname : undefined, version: typeof info.release === "string" ? info.release : undefined };
  }
  async listCourses(): Promise<MoodleRemoteCourse[]> {
    if (!this.capabilities.has("listCourses")) throw new MoodleAdapterError("UNSUPPORTED");
    const me = await this.siteInfo();
    const raw = await this.call<unknown>("core_enrol_get_users_courses", { userid: me.userId });
    if (!Array.isArray(raw)) throw new MoodleAdapterError("INVALID_RESPONSE");
    return raw.map((item) => {
      const course = object(item);
      if ((typeof course.id !== "number" && typeof course.id !== "string") || typeof course.fullname !== "string") throw new MoodleAdapterError("INVALID_RESPONSE");
      const url = new URL("course/view.php", this.baseUrl);
      url.searchParams.set("id", String(course.id));
      return { id: String(course.id), name: course.fullname, shortName: typeof course.shortname === "string" ? course.shortname : undefined, remoteCode: typeof course.idnumber === "string" && course.idnumber ? course.idnumber.slice(0, 100) : undefined, url: url.toString(), visible: course.visible !== 0 };
    });
  }
}

export class MoodleOAuthAdapter implements MoodleAdapter {
  private readonly implementation: MoodleAdapter;
  readonly authMode = "OAUTH2" as const;
  readonly capabilities: ReadonlySet<MoodleCapability>;
  constructor(implementation: MoodleAdapter) {
    this.implementation = implementation;
    this.capabilities = implementation.capabilities;
  }
  siteInfo() { return this.implementation.siteInfo(); }
  listCourses() { return this.implementation.listCourses(); }
}
