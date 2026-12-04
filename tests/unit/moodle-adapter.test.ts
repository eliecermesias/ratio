import test from "node:test";
import assert from "node:assert/strict";
import { assertSafeMoodleUrl, MoodleAdapterError } from "../../src/lib/moodle/adapter.ts";

test("Moodle bloquea protocolo inseguro, credenciales, localhost y direcciones privadas", async () => {
  for (const value of ["http://moodle.example.org", "https://user:pass@moodle.example.org", "https://localhost", "https://127.0.0.1", "https://192.168.1.20", "https://moodle.local"]) {
    await assert.rejects(assertSafeMoodleUrl(value), (error: unknown) => error instanceof MoodleAdapterError && error.code === "UNSAFE_URL");
  }
});

test("los errores de adaptador Moodle usan códigos sin conservar tokens o respuestas remotas", () => {
  const error = new MoodleAdapterError("REMOTE_ERROR");
  assert.equal(error.message, "REMOTE_ERROR");
  assert.equal(JSON.stringify(error), "{\"code\":\"REMOTE_ERROR\"}");
});

test("servicio web envía el token solo en el cuerpo y normaliza cursos permitidos", async () => {
  const { MoodleWebServiceAdapter } = await import("../../src/lib/moodle/adapter.ts");
  const calls: Array<{ url: string; body: URLSearchParams }> = [];
  const fetcher: typeof fetch = async (input, init) => {
    const body = new URLSearchParams(String(init?.body));
    calls.push({ url: String(input), body });
    if (body.get("wsfunction") === "core_webservice_get_site_info") return Response.json({ userid: 17, fullname: "Docente", release: "4.5" });
    return Response.json([{ id: 51, fullname: "Curso de prueba", shortname: "CUR-51", visible: 1 }]);
  };
  const adapter = new MoodleWebServiceAdapter(new URL("https://moodle.example.org/campus/"), "secret-do-not-log", undefined, fetcher, async (value) => new URL(value));
  const info = await adapter.siteInfo();
  const courses = await adapter.listCourses();
  assert.deepEqual(info, { userId: "17", fullName: "Docente", version: "4.5" });
  assert.equal(courses[0]?.id, "51");
  assert.equal(courses[0]?.url, "https://moodle.example.org/campus/course/view.php?id=51");
  assert.equal(calls[0]?.url.includes("secret-do-not-log"), false);
  assert.equal(calls[0]?.body.get("wstoken"), "secret-do-not-log");
  assert.equal(calls[2]?.body.get("userid"), "17");
});

test("el descubrimiento de capacidades degrada sin guardar errores del Moodle remoto", async () => {
  const { MoodleWebServiceAdapter } = await import("../../src/lib/moodle/adapter.ts");
  const fetcher: typeof fetch = async () => Response.json({ exception: "moodle_exception", errorcode: "accessexception", message: "token secret-do-not-log rejected" });
  const adapter = new MoodleWebServiceAdapter(new URL("https://moodle.example.org"), "secret-do-not-log", undefined, fetcher, async (value) => new URL(value));
  assert.deepEqual([...await adapter.discoverCapabilities()], []);
  await assert.rejects(() => adapter.siteInfo(), (error: unknown) => error instanceof MoodleAdapterError && error.code === "UNSUPPORTED" && !error.message.includes("secret-do-not-log"));
});

test("reintenta como máximo dos veces ante límites o fallos temporales", async () => {
  const { MoodleWebServiceAdapter } = await import("../../src/lib/moodle/adapter.ts");
  let attempts = 0;
  const fetcher: typeof fetch = async () => {
    attempts += 1;
    return attempts < 3 ? new Response("{}", { status: 503 }) : Response.json({ userid: 8 });
  };
  const adapter = new MoodleWebServiceAdapter(new URL("https://moodle.example.org"), "token", undefined, fetcher, async (value) => new URL(value));
  assert.deepEqual(await adapter.siteInfo(), { userId: "8", fullName: undefined, version: undefined });
  assert.equal(attempts, 3);
});
