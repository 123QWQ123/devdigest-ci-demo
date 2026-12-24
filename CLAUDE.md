# devdigest-ci-demo

Small Express 4 API in TypeScript (ESM, Node 22). Demo project, data lives in memory.

## Map

- `src/server.ts`: routes. It exports `app` and listens only when `NODE_ENV` is not `test`.
- `src/db.ts`: `usersRepo`, the only place that knows the data.
- `src/middleware/`: Express middleware.
- `test/`: Vitest tests that call the API over HTTP.

## Rules

- Routes read data only through `usersRepo`.
- Imports of local files end in `.js` (NodeNext).
- An error response is `{ "error": "<message>" }` with a matching status code.
- No new runtime dependency without asking.

## Checks

`npm run typecheck` and `npm test`. Both must pass before a change is finished.

## Workflow

A feature with more than one obvious reading goes through the `sdd-engineering` plugin: spec in `specs/`, plan in `docs/plans/`,
then `/sdd-engineering:run-plan`.
