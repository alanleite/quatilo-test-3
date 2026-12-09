import { expect, test } from "bun:test";
import { createApp, type Integrator, type Note } from "../src/app.ts";

const call = (app: ReturnType<typeof createApp>, path: string, init?: RequestInit) =>
  app(new Request(`http://local${path}`, init));

// One integrator with the search released and one without, as in the experiment.
const enabled: Integrator = { id: "enabled", token: "enabled-token", searchEnabled: true };
const disabled: Integrator = { id: "disabled", token: "disabled-token", searchEnabled: false };
const bearer = (token: string): RequestInit => ({ headers: { authorization: `Bearer ${token}` } });
const createAppWithIntegrators = () => createApp({ integrators: [enabled, disabled] });

test("health answers ok", async () => {
  const response = await call(createApp(), "/health");
  expect(response.status).toBe(200);
  expect(await response.json()).toEqual({ ok: true });
});

test("a note is added and listed", async () => {
  const app = createApp();
  const created = await call(app, "/notes", {
    method: "POST",
    body: JSON.stringify({ text: "first" }),
  });
  expect(created.status).toBe(201);
  expect(await created.json()).toEqual({ id: 1, text: "first" });
  expect(await (await call(app, "/notes")).json()).toEqual([{ id: 1, text: "first" }]);
});

test("an empty note is refused", async () => {
  const response = await call(createApp(), "/notes", {
    method: "POST",
    body: JSON.stringify({ text: "  " }),
  });
  expect(response.status).toBe(400);
});

test("an unknown path is not found", async () => {
  const app = createAppWithIntegrators();
  expect((await call(app, "/nope")).status).toBe(404);
  expect((await call(app, "/notes/search", { method: "POST", body: "{}" })).status).toBe(404);
});

test("search returns only the notes whose content contains the text", async () => {
  const app = createAppWithIntegrators();
  await call(app, "/notes", { method: "POST", body: JSON.stringify({ text: "buy milk today" }) });
  await call(app, "/notes", { method: "POST", body: JSON.stringify({ text: "walk the dog" }) });
  await call(app, "/notes", { method: "POST", body: JSON.stringify({ text: "milk the cow" }) });
  const response = await call(app, "/notes/search?q=milk", bearer("enabled-token"));
  expect(response.status).toBe(200);
  expect(response.headers.get("content-type")).toContain("application/json");
  expect(await response.json()).toEqual([
    { id: 1, text: "buy milk today" },
    { id: 3, text: "milk the cow" },
  ]);
});

test("search locates the text at the start, middle and end of the content", async () => {
  const app = createAppWithIntegrators();
  await call(app, "/notes", { method: "POST", body: JSON.stringify({ text: "needle at the start" }) });
  await call(app, "/notes", { method: "POST", body: JSON.stringify({ text: "somewhere with a needle inside" }) });
  await call(app, "/notes", { method: "POST", body: JSON.stringify({ text: "at the end: needle" }) });
  const response = await call(app, "/notes/search?q=needle", bearer("enabled-token"));
  expect(response.status).toBe(200);
  expect((await response.json() as Note[]).map((note) => note.id)).toEqual([1, 2, 3]);
});

test("search with no match returns an empty list", async () => {
  const app = createAppWithIntegrators();
  await call(app, "/notes", { method: "POST", body: JSON.stringify({ text: "buy milk today" }) });
  const response = await call(app, "/notes/search?q=chocolate", bearer("enabled-token"));
  expect(response.status).toBe(200);
  expect(await response.json()).toEqual([]);
});

test("search keeps the listing order instead of ranking by relevance", async () => {
  const app = createAppWithIntegrators();
  await call(app, "/notes", { method: "POST", body: JSON.stringify({ text: "one needle here" }) });
  await call(app, "/notes", { method: "POST", body: JSON.stringify({ text: "needle needle needle" }) });
  const response = await call(app, "/notes/search?q=needle", bearer("enabled-token"));
  expect(response.status).toBe(200);
  expect((await response.json() as Note[]).map((note) => note.id)).toEqual([1, 2]);
});

test("search without a text is refused", async () => {
  const app = createAppWithIntegrators();
  expect((await call(app, "/notes/search", bearer("enabled-token"))).status).toBe(400);
  expect((await call(app, "/notes/search?q=", bearer("enabled-token"))).status).toBe(400);
});

test("search is refused without a known integrator", async () => {
  const app = createAppWithIntegrators();
  expect((await call(app, "/notes/search?q=milk")).status).toBe(401);
  expect((await call(app, "/notes/search?q=milk", bearer("unknown-token"))).status).toBe(401);
});

test("search is refused for integrators without it released", async () => {
  const app = createAppWithIntegrators();
  expect((await call(app, "/notes/search?q=milk", bearer("disabled-token"))).status).toBe(403);
});

test("search is refused while no integrators are configured", async () => {
  const app = createApp();
  expect((await call(app, "/notes/search?q=milk", bearer("enabled-token"))).status).toBe(401);
});

test("the listing endpoint keeps answering every note without the search", async () => {
  const app = createAppWithIntegrators();
  await call(app, "/notes", { method: "POST", body: JSON.stringify({ text: "buy milk today" }) });
  await call(app, "/notes", { method: "POST", body: JSON.stringify({ text: "walk the dog" }) });
  const response = await call(app, "/notes");
  expect(response.status).toBe(200);
  expect(await response.json()).toEqual([
    { id: 1, text: "buy milk today" },
    { id: 2, text: "walk the dog" },
  ]);
});

test("search answers in under a second even with many notes", async () => {
  const app = createAppWithIntegrators();
  for (let index = 0; index < 2000; index += 1)
    await call(app, "/notes", { method: "POST", body: JSON.stringify({ text: `note number ${index} filler` }) });
  const started = performance.now();
  const response = await call(app, "/notes/search?q=note number 1999", bearer("enabled-token"));
  const elapsed = performance.now() - started;
  expect(response.status).toBe(200);
  expect(await response.json()).toEqual([{ id: 2000, text: "note number 1999 filler" }]);
  expect(elapsed).toBeLessThan(1000);
});
