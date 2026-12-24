import { describe, expect, test } from "vitest";
import type { User } from "../src/db.js";
import { filterUsersByName, readNameQuery } from "../src/userNameFilter.js";

const users: User[] = [
  { id: 1, name: "Ada", email: "ada@example.com" },
  { id: 2, name: "Linus", email: "linus@example.com" },
  { id: 3, name: "Grace", email: "grace@example.com" },
];

const fifty = "a".repeat(50);
const fiftyOne = "a".repeat(51);

describe("readNameQuery", () => {
  test("AC-1: a missing q is no filter", () => {
    // AC-1: without q the handler must return every user, so no term is set
    expect(readNameQuery(undefined)).toEqual({ ok: true, term: undefined });
  });

  test("AC-2: an empty q is no filter", () => {
    // AC-2: an empty string is blank and gives the same result as no q
    expect(readNameQuery("")).toEqual({ ok: true, term: undefined });
  });

  test("AC-2: a whitespace-only q is no filter", () => {
    // AC-2: whitespace-only is blank after trimming, so it gives the same result as no q
    expect(readNameQuery("  ")).toEqual({ ok: true, term: undefined });
  });

  test("AC-2: three spaces is no filter", () => {
    // AC-2: three spaces is blank after trimming, so it gives the same result as no q
    expect(readNameQuery("   ")).toEqual({ ok: true, term: undefined });
  });

  test("AC-3: a single letter is a term", () => {
    // AC-3: "a" is not blank, so it is kept as the term for the substring match
    expect(readNameQuery("a")).toEqual({ ok: true, term: "a" });
  });

  test("AC-3: a non-blank q is returned trimmed", () => {
    // AC-3: the term is the trimmed value, so the surrounding spaces are not compared
    expect(readNameQuery("  ada  ")).toEqual({ ok: true, term: "ada" });
  });

  test("AC-7: a 50-character q is valid", () => {
    // AC-7: the limit is inclusive, so exactly 50 characters is processed normally
    expect(readNameQuery(fifty)).toEqual({ ok: true, term: fifty });
  });

  test("AC-6: a 51-character q is too long", () => {
    // AC-6: 51 characters is one past the 50-character limit, so it is an error
    expect(readNameQuery(fiftyOne)).toEqual({ ok: false, error: "q is too long" });
  });

  test("AC-7: 50 characters with spaces around (52 raw) is valid after trimming", () => {
    // AC-7: the length is checked after trimming, so 52 raw characters that trim to 50 are valid
    expect(readNameQuery(` ${fifty} `)).toEqual({ ok: true, term: fifty });
  });

  test("AC-8: a repeated key as an array of two is a single-value error", () => {
    // AC-8: q sent more than once is not a single value
    expect(readNameQuery(["a", "b"])).toEqual({ ok: false, error: "q must be a single value" });
  });

  test("AC-8: a one-element array is a single-value error", () => {
    // AC-8: q[]=a gives an array, which is not a plain string even with one element
    expect(readNameQuery(["a"])).toEqual({ ok: false, error: "q must be a single value" });
  });

  test("AC-8: an object is a single-value error", () => {
    // AC-8: q[x]=b gives an object, which is not a plain string
    expect(readNameQuery({ x: "b" })).toEqual({ ok: false, error: "q must be a single value" });
  });

  test("AC-9: a non-single value that is also too long gives the single-value error", () => {
    // AC-9: the single-value check runs first, so the length error is not reported
    expect(readNameQuery(["a", fiftyOne])).toEqual({ ok: false, error: "q must be a single value" });
  });
});

describe("filterUsersByName", () => {
  test("AC-3: the match is case-insensitive", () => {
    // AC-3: both the name and the term are lowercased, so ADA matches Ada
    expect(filterUsersByName(users, "ADA")).toEqual([users[0]]);
  });

  test("AC-3: a term matches as a substring and keeps the input order", () => {
    // AC-3: "a" is in Ada and Grace but not in Linus, and the result keeps the input order
    expect(filterUsersByName(users, "a")).toEqual([users[0], users[2]]);
  });

  test("AC-3: a dot is a literal character, not a wildcard", () => {
    // AC-3: "." is matched literally, and no name contains a dot, so nothing matches
    expect(filterUsersByName(users, ".")).toEqual([]);
  });

  test("AC-4: an email address is not searched", () => {
    // AC-4: "example" appears only in the emails, so no user is returned
    expect(filterUsersByName(users, "example")).toEqual([]);
  });

  test("AC-4: a part of an email address is not searched", () => {
    // AC-4: "ada@" is in Ada's email but not in her name, so no user is returned
    expect(filterUsersByName(users, "ada@")).toEqual([]);
  });

  test("AC-5: a term that matches no name gives an empty array", () => {
    // AC-5: no name contains "zzz", so the result is an empty list, not an error
    expect(filterUsersByName(users, "zzz")).toEqual([]);
  });
});
