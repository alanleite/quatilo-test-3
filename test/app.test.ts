import { expect, test } from "bun:test";
import { createApp } from "../src/app.ts";

const call = (app: ReturnType<typeof createApp>, path: string, init?: RequestInit) =>
  app(new Request(`http://local${path}`, init));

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
  expect((await call(createApp(), "/nope")).status).toBe(404);
});
