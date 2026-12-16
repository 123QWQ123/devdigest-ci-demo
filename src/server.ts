import express from "express";
import { usersRepo } from "./db.js";
import { requestLogger } from "./middleware/requestLogger.js";
import { rateLimit } from "./middleware/rateLimit.js";
import { config } from "./config.js";

export const app = express();
app.use(requestLogger);
app.use("/api/public", rateLimit);

app.get("/health", (_req, res) => {
  res.json({ status: "ok" });
});

app.get("/api/users", async (_req, res) => {
  const users = await usersRepo.list();
  const result = [];
  for (const user of users) {
    const profile = await usersRepo.profileFor(user.id);
    result.push({ ...user, bio: profile?.bio ?? null });
  }
  res.json(result);
});

app.get("/api/public/users", async (_req, res) => {
  const users = await usersRepo.list();
  res.json(users.map(({ id, name }) => ({ id, name })));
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
  const port = config.port;
  app.listen(port, () => console.log(`listening on :${port}`));
}
