# Plan: Filter users by name on GET /api/users
- Status: APPROVED
- Revision: 1
- Spec: specs/2026-12-24-users-name-filter.md (SPEC-01)
- Execution mode: multi-agent      (chosen by the user; see section 7 for the honest trade-off)

## 1. Goal and scope
- Goal: `GET /api/users` accepts an optional `q` query parameter. Without `q`, or with a blank `q`, the response is unchanged. With a non-blank `q`, the response lists the users whose `name` contains the trimmed `q` (case-insensitive literal substring), in the current order. Invalid `q` gets a 400 with the body the spec names.
- In scope: `src/server.ts` (the `/api/users` handler only), one new helper module, new and extended tests.
- Out of scope (spec non-goals): email or other fields, pagination, sorting, result cap, locale or accent matching, `GET /api/users/:id`, `GET /health`, `src/db.ts`.

## 2. Traceability
| AC-ID | Tasks | Test or other verification |
|---|---|---|
| AC-1 | T2, T3 | T3: no `q` returns `[1,2,3]` (Ada, Linus, Grace) |
| AC-2 | T1, T2, T3 | T1 unit: `""`, `"  "`, `"%20%20"` give no filter. T3: HTTP 200 with all users |
| AC-3 | T1, T2, T3 | T1 unit: case-insensitive, trimmed, literal (`.` is not a wildcard). T3: `ADA`, `%20ada%20` give `[1]`; `a` gives `[1,3]` |
| AC-4 | T1, T3 | T1 unit: email is not searched. T3: `example` and `ada@` give `[]` |
| AC-5 | T1, T3 | T3: `zzz` and `.` give `[]` with status 200 |
| AC-6 | T1, T2, T3 | T1 unit: 51 characters is an error. T3: 51 characters give 400 and `{"error":"q is too long"}` |
| AC-7 | T1, T3 | T1 unit: 50 characters is valid. T3: 50 characters, and 50 characters with spaces around (52 raw), give 200 |
| AC-8 | T1, T2, T3 | T1 unit: `string[]`, one-element array, object and repeated key. T3: `a&q=b`, `q[]=a`, `q[x]=b` give 400 `{"error":"q must be a single value"}` |
| AC-9 | T1, T3 | T1 unit: non-single value with 51 characters gives the single-value error. T3: `a&q=<51 chars>` gives the same 400 |
| AC-10 | T2 (not touched) | Existing tests `test/api.test.ts:17-38` (health, id, id 404) must still pass, checked in T4 |
| AC-11 | T3 | T3: every user in the `q` and no-`q` responses has exactly the keys `email`, `id`, `name` |

## 3. Context read
| Source | Constraint or fact |
|---|---|
| CLAUDE.md:7-10 (Map) | Routes live in `src/server.ts`; `src/db.ts` holds `usersRepo`; tests are Vitest over HTTP in `test/` |
| CLAUDE.md:14 (Rules) | Routes read data only through `usersRepo` |
| CLAUDE.md:15 (Rules) | Local imports end in `.js` (NodeNext) |
| CLAUDE.md:16 (Rules) | Error body is `{ "error": "<message>" }` with a matching status |
| CLAUDE.md:17 (Rules) | No new runtime dependency without asking |
| CLAUDE.md:21 (Checks) | `npm run typecheck` and `npm test` must both pass |
| src/server.ts:12-15 | `/api/users` ignores the query string and returns `usersRepo.list()` as JSON. The handler is `async` |
| src/server.ts:19-21 | The 404 pattern `res.status(404).json({ error: "not found" })` with a `return` |
| src/server.ts:26 | The server listens only when `NODE_ENV` is not `test` |
| src/db.ts:1-5 | `User` is exactly `{ id: number; name: string; email: string }` |
| src/db.ts:12-16 | Seed data: Ada (1), Linus (2), Grace (3), with emails `*@example.com` |
| src/db.ts:24, 28-30 | `usersRepo.list()` has a fixed 5 ms delay and returns a copy of the array; the repo is read-only, so there are no concurrent writes |
| test/api.test.ts:9-15 | Server setup: `app.listen(0, "127.0.0.1")` in `beforeAll`, `server.close` in `afterAll`, base URL from `server.address()` |
| test/api.test.ts:17-38 | Existing tests for health, list (ids `[1,2,3]`), id and id 404 |
| tsconfig.json | `strict: true`, `module: NodeNext`, `rootDir: src`, `include: ["src"]` |
| package.json:13 and :16 | Runtime `express ^4.21.2`; types `@types/express ^5.0.0` (version mismatch, see section 8) |
| node_modules/express/lib/application.js:84 | Default `query parser` is `extended`, so `q=a&q=b` and `q[]=a` give arrays and `q[x]=b` gives an object |
| src/middleware/requestLogger.ts | Logs method, path, status and time on `finish`. It is not changed |
| .github/workflows/devdigest-review.yml | A review runner, not a test CI. Not used as a check command |
| INSIGHTS.md | None found in `src/` or `test/` |
| docs/plans/ | Did not exist before this plan. No run file next to it |

## 4. Contracts
- **HTTP `GET /api/users`**
  - New optional query parameter `q` (string). Absent `q` and blank `q` give the current behaviour.
  - 200: `User[]` with exactly `id`, `name`, `email`. Unchanged shape.
  - 400 (new): `{"error":"q must be a single value"}` when `q` is repeated, an array or an object. `{"error":"q is too long"}` when the trimmed `q` is longer than 50 UTF-16 code units. Single-value check runs first (AC-9).
- **Module `src/userNameFilter.ts`** (new), signatures only:
  - `readNameQuery(raw: unknown): { ok: true; term: string | undefined } | { ok: false; error: "q must be a single value" | "q is too long" }`
  - `filterUsersByName(users: User[], term: string): User[]`
- **`usersRepo`**: no change. `User` type: no change.
- **Storage and schema**: none. **Migrations**: none. **New dependencies**: none.

## 5. Check commands
| Purpose | Command | Found in |
|---|---|---|
| Typecheck | `npm run typecheck` | package.json scripts; CLAUDE.md:21 |
| Test | `npm test` | package.json scripts; CLAUDE.md:21 |
| Build (optional, not required by CLAUDE.md) | `npm run build` | package.json scripts |
| Lint | not found | no eslint config in the repo |
| Architecture | not found | no dependency-cruiser config in the repo |

## 6. Tasks

### T1 Parse and match helpers, with unit tests
- Files:
  - `src/userNameFilter.ts` (new)
  - `test/userNameFilter.test.ts` (new)
- Change: add the two functions in section 4. `readNameQuery` takes `raw` as `unknown`, so the types of `req.query` do not matter. Order of checks:
  1. `raw === undefined`: `{ ok: true, term: undefined }`.
  2. `typeof raw !== "string"`: error "q must be a single value".
  3. `trimmed = raw.trim()`. If `trimmed.length > 50`: error "q is too long".
  4. `trimmed === ""`: `{ ok: true, term: undefined }`.
  5. Otherwise `{ ok: true, term: trimmed }`.

  `filterUsersByName` keeps users where `u.name.toLowerCase().includes(term.toLowerCase())`. It uses `includes`, not a regex. It does not look at `email`. It keeps the input order. Import `User` from `./db.js`.
- AC: AC-2, AC-3, AC-4, AC-5, AC-6, AC-7, AC-8, AC-9
- Skills: engineering-paved-path:unit-testing, engineering-paved-path:security
- Depends on: none
- Acceptance: unit tests pass for every boundary: `undefined`, `""`, `"   "`, `"a"`, 50 characters, 51 characters, 50 characters with spaces (52 raw), `["a","b"]`, `["a"]`, `{x:"b"}`, and a repeated key with a 51-character value. Also case-insensitive match, `.` treated as a literal, and email not searched. Each assertion has a comment with the expected behaviour (unit-testing rule).
- Verify: `npm test`

### T2 Wire the helpers into GET /api/users
- Files: `src/server.ts` (edit, the `/api/users` handler only)
- Change: in the handler, call `readNameQuery(req.query.q)`. On error, `res.status(400).json({ error })` and `return` before any repo call. Otherwise `const users = await usersRepo.list()`, filter when `term` is set, and `res.json(...)`. The handler must not throw, because Express 4 does not catch rejected promises. `/health`, `/api/users/:id` and `requestLogger` are not touched.
- AC: AC-1, AC-2, AC-3, AC-5, AC-6, AC-8, AC-9, AC-10 (unchanged)
- Skills: none
- Depends on: T1
- Acceptance: `GET /api/users` without `q` returns the same array as before. With `q` it returns the filtered array. The 400 bodies match section 4 exactly. The repo is not called on a 400.
- Verify: `npm run typecheck`, then `npm test`

### T3 HTTP tests for the endpoint
- Files: `test/users-name-filter.test.ts` (new)
- Change: copy the server setup from `test/api.test.ts:6-15` (`app.listen(0, "127.0.0.1")`, base URL, `server.close`). Write one test per criterion with a comment before each assertion. Encode `q` with `encodeURIComponent`. Expected values are from the spec's edge cases:
  - AC-1: no `q` gives ids `[1,2,3]`.
  - AC-2: `q=` and `q=%20%20` give all users.
  - AC-3: `q=ADA` and `q=%20ada%20` give `[1]`. `q=a` gives `[1,3]`.
  - AC-4: `q=example` and `q=ada@` give `[]`.
  - AC-5: `q=zzz` and `q=.` give `[]` with status 200.
  - AC-6: 51 characters give 400 and `{"error":"q is too long"}`.
  - AC-7: 50 characters, and 50 characters with spaces around, give 200 and `[]`.
  - AC-8: `q=a&q=b`, `q[]=a` and `q[x]=b` give 400 and `{"error":"q must be a single value"}`.
  - AC-9: `q=a&q=<51 characters>` gives the single-value error.
  - AC-11: keys of every user in the `q` and no-`q` responses are exactly `email`, `id`, `name`.
- AC: AC-1, AC-2, AC-3, AC-4, AC-5, AC-6, AC-7, AC-8, AC-9, AC-11
- Skills: engineering-paved-path:unit-testing
- Depends on: T2
- Acceptance: every test passes. Tests use the real in-memory repo, which is fixed data and needs no fake.
- Verify: `npm test`

### T4 Final checks
- Files: none
- Change: run the check commands. Confirm `test/api.test.ts` is unchanged and still passes (AC-10). Confirm `package.json` has no new dependency. Confirm only the files listed in T1 to T3 changed.
- AC: AC-1 to AC-11 (final gate)
- Skills: none
- Depends on: T1, T2, T3
- Acceptance: typecheck and tests pass. The changed-file list matches T1 to T3.
- Verify: `npm run typecheck`, `npm test`

## 7. Execution mode
- Mode: **multi-agent**, as requested by the user.
- Groups:
  - G1: T1 (`src/userNameFilter.ts`, `test/userNameFilter.test.ts`)
  - G2: T2, T3, T4 (`src/server.ts`, `test/users-name-filter.test.ts`), started after G1 is done
- What may run in parallel: nothing. G2 imports the functions that G1 writes, and all files are in one package.
- Recommendation and why: the user asked for multi-agent, so it is recorded. The honest trade-off: the work is about 4 small tasks in one package with a strict order, so parallel runs save no time. Single-agent is equally correct and simpler. Switch to single-agent if you prefer that.

## 8. Risks, assumptions, open questions
### Risks and assumptions
- **Type mismatch**: `@types/express` is `^5` while the runtime is Express 4 (package.json:13, :16). `readNameQuery` takes `unknown`, which avoids depending on the `req.query` type. Not verified by a typecheck yet.
- **Async errors**: Express 4 does not catch rejected promises. T2 must not throw inside the handler. A repo error is not expected (in-memory data).
- **Parser limits**: `qs` converts large `q[]` arrays into objects (arrayLimit). Both are non-strings and get the AC-8 error, so the result is the same.
- **Whitespace**: "whitespace" in AC-2 and AC-3 is taken as `String.prototype.trim()`. Assumed, not checked against the spec's author.
- **NODE_ENV**: assumed that Vitest sets `NODE_ENV=test`, so the server does not listen on port 3000 in tests. The existing tests rely on this too. Not verified in this session.
- **Callers that already send `q`**: a caller that sends `q` today gets all users. After this change it gets a filtered result, or a 400 for a repeated or long `q`. The spec scopes only calls without `q` as unchanged, so this is expected, but teams should know.

### Choices made by the planner (redirectable)
1. The filter lives in a new module `src/userNameFilter.ts`. The route filters the list from `usersRepo.list()`. `usersRepo` is unchanged.
2. Validation runs before the repo call, so a 400 reads no data.
3. Check order: single value, then length, then blank. This implements AC-9.
4. Trimming uses `String.prototype.trim()`. Length uses `.length` (UTF-16 units), as the spec says.
5. Matching uses `toLowerCase()` and `includes()`. No regex, no locale.
6. No new dependency. Checks are hand-written. `zod` was not added because CLAUDE.md:17 requires asking first.
7. No timeouts, retries or limits on external calls: there are none. No result cap (spec non-goal).
8. No injected clock: no criterion depends on time.
9. No locks: the repo is read-only.
10. Tests: unit tests for the helpers in a new file, and HTTP tests in a new file that follows the existing setup.

### Open questions
- None block the plan. No question for the user.

## 9. Notes for reviewers
- Boundaries crossed: none. No new dependency, no migration, no change to `usersRepo`, `User`, `/health` or `/api/users/:id`.
- Contract: additive. `q` is new. Absent `q` gives the same 200 body. New 400 bodies only when `q` is sent.
- New inputs: `q` from the query string. Used only as a literal substring against `name`. Never a pattern or a query. Limited to 50 characters. Only one plain string is accepted.
- Data exposure: no new fields. `id`, `name` and `email` are already returned by the endpoint today.
