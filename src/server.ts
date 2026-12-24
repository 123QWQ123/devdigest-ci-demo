import express from "express";
import { usersRepo } from "./db.js";
import { requestLogger } from "./middleware/requestLogger.js";
import { filterUsersByName, readNameQuery } from "./userNameFilter.js";

export const app = express();
app.use(requestLogger);

app.get("/health", (_req, res) => {
  res.json({ status: "ok" });
});

app.get("/api/users", async (req, res) => {
  const query = readNameQuery(req.query.q);
  if (!query.ok) {
    res.status(400).json({ error: query.error });
    return;
  }
  const users = await usersRepo.list();
  res.json(query.term === undefined ? users : filterUsersByName(users, query.term));
});

app.get("/api/users/:id", async (req, res) => {
  const user = await usersRepo.findById(Number(req.params.id));
  if (!user) {
    res.status(404).json({ error: "not found" });
    return;
  }
  res.json(user);
});

if (process.env.NODE_ENV !== "test") {
  const port = Number(process.env.PORT ?? 3000);
  app.listen(port, () => console.log(`listening on :${port}`));
}
