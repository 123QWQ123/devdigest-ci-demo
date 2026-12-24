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

const fifty = "a".repeat(50);
const fiftyOne = "a".repeat(51);

async function get(query: string): Promise<{ status: number; body: unknown }> {
  const res = await fetch(`${base}/api/users${query}`);
  return { status: res.status, body: await res.json() };
}

const withQ = (value: string) => `?q=${encodeURIComponent(value)}`;
const idsOf = (body: unknown) => (body as { id: number }[]).map((u) => u.id);

test("AC-1: without q the response is all users in their current order", async () => {
  const { status, body } = await get("");

  // AC-1: a call without q is a successful response
  expect(status).toBe(200);
  // AC-1: the seed order is Ada, Linus, Grace, and it is returned unchanged
  expect(idsOf(body)).toEqual([1, 2, 3]);
});

test("AC-2: an empty or whitespace-only q returns all users", async () => {
  const empty = await get(withQ(""));
  const blank = await get(withQ("  "));

  // AC-2: a blank q is not a filter, so the response is a successful one
  expect(empty.status).toBe(200);
  // AC-2: an empty q gives the same users as a call without q
  expect(idsOf(empty.body)).toEqual([1, 2, 3]);
  // AC-2: a q of only spaces is blank after trimming, so the response is a successful one
  expect(blank.status).toBe(200);
  // AC-2: a q of only spaces gives the same users as a call without q
  expect(idsOf(blank.body)).toEqual([1, 2, 3]);
});

test("AC-3: q matches names case-insensitively, after trimming, in input order", async () => {
  const upper = await get(withQ("ADA"));
  const padded = await get(withQ(" ada "));
  const letter = await get(withQ("a"));

  // AC-3: the match ignores case, so ADA matches the name Ada
  expect(upper.status).toBe(200);
  // AC-3: ADA matches only Ada
  expect(idsOf(upper.body)).toEqual([1]);
  // AC-3: the surrounding spaces are trimmed before matching, so " ada " matches Ada only
  expect(idsOf(padded.body)).toEqual([1]);
  // AC-3: "a" is a substring of Ada and Grace but not Linus, and the order is kept
  expect(idsOf(letter.body)).toEqual([1, 3]);
});

test("AC-4: a match on the email address alone does not return the user", async () => {
  const domain = await get(withQ("example"));
  const emailPart = await get(withQ("ada@"));

  // AC-4: "example" appears only in the email addresses, so no user is returned
  expect(domain.status).toBe(200);
  // AC-4: no user name contains "example", so the list is empty
  expect(domain.body).toEqual([]);
  // AC-4: "ada@" is in Ada's email but not in her name, so the list is empty
  expect(emailPart.body).toEqual([]);
});

test("AC-5: a q that matches no name returns an empty list with 200", async () => {
  const word = await get(withQ("zzz"));
  const dot = await get(withQ("."));

  // AC-5: no name contains "zzz", which is a valid search with no result, not an error
  expect(word.status).toBe(200);
  // AC-5: no name contains "zzz", so the body is an empty array
  expect(word.body).toEqual([]);
  // AC-5: "." is a literal character, and no name contains it, so this is a 200 response
  expect(dot.status).toBe(200);
  // AC-5: "." is not a wildcard, so the empty list is returned
  expect(dot.body).toEqual([]);
});

test("AC-6: a trimmed q of 51 characters is rejected with q is too long", async () => {
  const { status, body } = await get(withQ(fiftyOne));

  // AC-6: a trimmed q longer than 50 characters is a client error
  expect(status).toBe(400);
  // AC-6: the error body is the exact message from the contract
  expect(body).toEqual({ error: "q is too long" });
});

test("AC-7: a trimmed q of exactly 50 characters is processed, not rejected", async () => {
  const plain = await get(withQ(fifty));
  const padded = await get(withQ(` ${fifty} `));

  // AC-7: the limit is inclusive, so 50 characters is a valid q and gets a 200 response
  expect(plain.status).toBe(200);
  // AC-7: no name contains 50 "a" characters, so the result is an empty list
  expect(plain.body).toEqual([]);
  // AC-7: 52 raw characters that trim to 50 are valid, because the length is checked after trimming
  expect(padded.status).toBe(200);
  // AC-7: the trimmed 50-character value matches no name, so the result is an empty list
  expect(padded.body).toEqual([]);
});

test("AC-8: a repeated, array or object q is rejected with q must be a single value", async () => {
  const repeated = await get("?q=a&q=b");
  const array = await get("?q[]=a");
  const object = await get("?q[x]=b");

  // AC-8: q sent twice is not a single value, so the request is a client error
  expect(repeated.status).toBe(400);
  // AC-8: the error body is the exact message from the contract for a repeated q
  expect(repeated.body).toEqual({ error: "q must be a single value" });
  // AC-8: q[]=a is parsed as an array, so the request is a client error
  expect(array.status).toBe(400);
  // AC-8: the error body is the same single-value message for an array
  expect(array.body).toEqual({ error: "q must be a single value" });
  // AC-8: q[x]=b is parsed as an object, so the request is a client error
  expect(object.status).toBe(400);
  // AC-8: the error body is the same single-value message for an object
  expect(object.body).toEqual({ error: "q must be a single value" });
});

test("AC-9: a repeated q that is also too long gets the single-value error", async () => {
  const { status, body } = await get(`?q=a&q=${fiftyOne}`);

  // AC-9: the single-value check runs before the length check, so the request is a client error
  expect(status).toBe(400);
  // AC-9: the error is the single-value message, not the length message
  expect(body).toEqual({ error: "q must be a single value" });
});

test("AC-11: every user in a 200 response has exactly the fields id, name and email", async () => {
  const all = await get("");
  const matched = await get(withQ("a"));

  // AC-11: without q, each user has exactly the three contract fields and no extra ones
  for (const user of all.body as object[]) {
    expect(Object.keys(user).sort()).toEqual(["email", "id", "name"]);
  }
  // AC-11: with q, each returned user also has exactly the three contract fields
  for (const user of matched.body as object[]) {
    expect(Object.keys(user).sort()).toEqual(["email", "id", "name"]);
  }
});
