# Spec: Filter users by name on GET /api/users
- Spec ID: SPEC-01
- Status: approved
- Supersedes: none

## Problem and why
`GET /api/users` always returns every user and gives no way to ask for users by name. The endpoint is public and has been
used by several teams for a long time, so the change must be additive. An optional `q` query parameter lets a caller get
only the users whose name matches. Calls that do not send `q` keep their current result.

## Goals and non-goals
- Goal: a caller can get the users whose name contains a given text, with the existing response shape.
- Goal: calls without `q` return the same result as today.
- Non-goal: searching by email or by any field other than `name`.
- Non-goal: pagination, sorting, or a cap on the number of results. Results keep the current order.
- Non-goal: locale-aware or accent-insensitive matching. Only the lowercasing in AC-3 applies.
- Non-goal: any change to `GET /api/users/:id` or `GET /health`.

## Acceptance criteria
- **AC-1** (verify: test) WHEN `GET /api/users` is called without `q`, the response shall be 200 with a JSON array of all users in their current order.
- **AC-2** (verify: test) WHEN `q` is an empty string or contains only whitespace, the response shall be 200 with the same array as AC-1.
- **AC-3** (verify: test) WHEN `q` contains a value that is not blank, the response shall be 200 with a JSON array of exactly those users whose `name` contains the trimmed value as a literal substring, with both the name and the trimmed value converted by `toLowerCase` before comparison, in the same order as AC-1.
- **AC-4** (verify: test) WHEN `q` matches a user's email address but not that user's name, the response shall not include that user.
- **AC-5** (verify: test) WHEN no user's name contains the trimmed `q`, the response shall be 200 with an empty JSON array `[]`.
- **AC-6** (verify: test) IF the trimmed `q` is longer than 50 characters, THEN the response shall be 400 with the body `{"error":"q is too long"}`. The length is the JavaScript string length (`String.prototype.length`, UTF-16 code units).
- **AC-7** (verify: test) IF the trimmed `q` is exactly 50 characters long, THEN the response shall be handled as in AC-3 and AC-5, not as an error.
- **AC-8** (verify: test) IF `q` is sent more than once, or as an array or object (for example `q[]=a` or `q[x]=b`), THEN the response shall be 400 with the body `{"error":"q must be a single value"}`.
- **AC-9** (verify: test) WHEN `q` is not a single value and would also fail AC-6, the response shall be the error of AC-8.
- **AC-10** (verify: test) WHEN `GET /health` or `GET /api/users/:id` is called, the response shall be unchanged: `GET /health` returns `{"status":"ok"}`, and `GET /api/users/:id` returns the user or the 404 body `{"error":"not found"}`.
- **AC-11** (verify: test) Every user in a 200 response of `GET /api/users` shall have exactly the fields `id`, `name` and `email`, with or without `q`.

## Edge cases
- `q` is missing → all users, see AC-1.
- `q=` or `q=%20%20` → all users, see AC-2.
- `q=ADA` or `q=%20ada%20` → only Ada, see AC-3.
- `q=a` → Ada and Grace (Linus has no "a"), see AC-3.
- `q=.` → no user, because the dot is a literal character and no name contains it, see AC-3 and AC-5.
- `q=example` → no user, because only email addresses contain it, see AC-4 and AC-5.
- 50 characters after trimming → processed normally, see AC-7.
- 51 characters after trimming → 400 `q is too long`, see AC-6.
- 50 characters with spaces around them (52 raw) → processed normally, see AC-7.
- `q=a&q=b` → 400 `q must be a single value`, see AC-8.
- `q[]=a` → 400 `q must be a single value`, see AC-8.
- `q=a&q=<51 characters>` (a repeated `q` whose value would also be too long) → 400 `q must be a single value`, see AC-9.
- Many matches → all matches are returned, with no cap, see AC-3.

## Inputs
- `q`: new. Optional query parameter of `GET /api/users`, plain text sent by the caller.
- User `name` and `email`: existing. Read through `usersRepo`, the data source of the routes.

## Untrusted inputs
- `q` from the query string → used only as a literal substring comparison against user names. It is never used as a pattern or in a query. Its length is limited to 50 characters (AC-6), and only a single plain string is accepted (AC-8).

## Verified facts
| Fact | Evidence |
|---|---|
| `GET /api/users` ignores the query string and returns `usersRepo.list()` as JSON | src/server.ts:12-15 |
| The users are Ada (id 1), Linus (id 2) and Grace (id 3), each with `id`, `name` and `email`, in this order | src/db.ts:12-16; test/api.test.ts:23-27 |
| Routes read data only through `usersRepo` | CLAUDE.md, Rules, line 14 |
| An error response is `{ "error": "<message>" }` with a matching status code | CLAUDE.md, Rules, line 16; src/server.ts:19-21 |
| Tests call the API over HTTP with Vitest, and `npm test` runs them | test/api.test.ts:1-15; package.json scripts |
| The API is built on Express 4 (`^4.21.2`) | package.json:13 |

## Open questions
None.

## Revisions
None (draft).
