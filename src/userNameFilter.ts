import type { User } from "./db.js";

const MAX_NAME_QUERY_LENGTH = 50;

export type NameQueryError = "q must be a single value" | "q is too long";

export type NameQueryResult =
  | { ok: true; term: string | undefined }
  | { ok: false; error: NameQueryError };

// Reads the raw `q` query value. Only a single plain string is accepted; a repeated key,
// an array or an object is rejected before the length is checked.
export function readNameQuery(raw: unknown): NameQueryResult {
  if (raw === undefined) {
    return { ok: true, term: undefined };
  }
  if (typeof raw !== "string") {
    return { ok: false, error: "q must be a single value" };
  }
  const trimmed = raw.trim();
  if (trimmed.length > MAX_NAME_QUERY_LENGTH) {
    return { ok: false, error: "q is too long" };
  }
  if (trimmed === "") {
    return { ok: true, term: undefined };
  }
  return { ok: true, term: trimmed };
}

// Literal, case-insensitive substring match on `name` only. Keeps the input order.
export function filterUsersByName(users: User[], term: string): User[] {
  const needle = term.toLowerCase();
  return users.filter((u) => u.name.toLowerCase().includes(needle));
}
