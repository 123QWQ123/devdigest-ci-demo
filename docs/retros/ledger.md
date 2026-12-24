# Workflow retros

Append-only. One block per retrospective, newest last.

## 2026-12-24 · users-name-filter plan · session 4a1396d4
| Metric | Value |
|---|---|
| Agent runs | 6 incl. main: main (1), implementer (2: G1; G2 with resume), architecture-reviewer (1), general-purpose (1, unnamed in logs, probably the code-review fan-out), plan-verifier (1). Run file counts 3 implementer runs; logs show 2 rows. (logs, claude-haiku-5-5) |
| Tokens: input / cache write / cache read / output | 146 / 230 770 / 2 411 369 / 57 187 (logs, partial: the verification-rerun session 67bb9c98 was not found, so its cost is missing) |
| By model | claude-haiku-5-5: 2 699 472 (all kinds, logs) |
| Cache reads | 91% of all input (2 411 369 of 2 642 285; logs) |
| Duration | ~265 s wall (main session start to last agent end; logs) |
| Review rounds and findings | 1 of 2 rounds, 2 findings: fixed 0, rejected 1 (spec defines length in UTF-16 units), deferred 1 (minor), regressions 0 (run file) |
| Acceptance criteria | 11 of 11 met (plan-verifier rerun with Bash allowed, verdict PASS; run file) |

Cost per agent (logs, total tokens, claude-haiku-5-5):
- main: 1 492 065 (55% of all tokens; 31 turns; 36 tool calls)
- implementer, G2 (T2-T4): 550 532 (16 turns; 18 tool calls)
- implementer, G1 (T1): 278 474 (9 turns; 13 tool calls)
- general-purpose, unnamed: 172 712
- architecture-reviewer: 119 389 (5 turns; 6 tool calls; 2 minor findings, 1 deferred)
- plan-verifier: 86 300 (4 turns; first verdict FAIL came from denied Bash, not from a criterion)

- Went well: Test-first groups finished with 33 of 33 tests green and no fix round. Each AC-ID mapped to named tests. The plan's order of work (G1 helper, then G2 wiring) held.
- Hard: The implementer's Bash was denied twice, so the orchestrator ran the checks itself. The plan-verifier's first FAIL came from denied Bash and needed a rerun. The reviewer's length finding (R1-1) came from a spec-vs-reviewer unit mismatch (characters vs UTF-16 units). The spec header said `Status: approved` but `Revisions: None (draft)`. Files read by several agents were not measured: the script does not report per-file reads.
- Proposals:
  1) Allow `npm run typecheck` and `npm test` for implementer and plan-verifier in the project permission allowlist → `.claude/settings.json` (avoids the denied-Bash rework and the verifier rerun, about 86 k tokens; estimate).
  2) Make plan-verifier report "cannot verify" rather than FAIL when a check command is denied → plugin agent definition for plan-verifier (clearer verdict; no rerun).
  3) Name the length unit (characters or UTF-16 code units) in every length-limit AC at spec time → spec template in the sdd-spec skill (would have prevented R1-1).
  4) Reconcile the spec's `Status` and `Revisions` lines and check them before marking `implemented` → sdd-spec update rules (spec consistency).
  5) Run the architecture-reviewer only when the diff touches layer boundaries or new modules → workflow-run skill (this diff produced 2 minor notes for 119 k tokens; estimate).
  6) Add the helper unit-test location and the type-only import rule to the `test/` description → CLAUDE.md (removes two low-confidence notes).
  7) Keep orchestrator turns to batched independent tool calls → workflow-run skill (main took 55% of tokens over 31 turns; effect not measured).
