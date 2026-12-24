import type { AddressInfo } from "node:net";
import type { Server } from "node:http";
import { afterAll, beforeAll, expect, test } from "vitest";
import { app } from "../src/server.js";

let server: Server;
let base: string;

beforeAll(async () => {
  server = app.listen(0, "127.0.0.1");
  await new Promise((resolve) => server.once("listening", resolve));
  base = `http://127.0.0.1:${(server.address() as AddressInfo).port}`;
});

afterAll(() => new Promise((resolve) => server.close(resolve)));

test("health reports ok", async () => {
  const res = await fetch(`${base}/health`);
  expect(res.status).toBe(200);
  expect(await res.json()).toEqual({ status: "ok" });
});

test("users are listed", async () => {
  const res = await fetch(`${base}/api/users`);
  const users = (await res.json()) as { id: number }[];
  expect(users.map((u) => u.id)).toEqual([1, 2, 3]);
});

test("a user is found by id", async () => {
  const res = await fetch(`${base}/api/users/2`);
  expect(await res.json()).toMatchObject({ id: 2, name: "Linus" });
});

test("an unknown user is a 404 with an error message", async () => {
  const res = await fetch(`${base}/api/users/99`);
  expect(res.status).toBe(404);
  expect(await res.json()).toEqual({ error: "not found" });
});
