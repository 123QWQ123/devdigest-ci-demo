import { exec } from "node:child_process";
import type { Request, Response } from "express";

export function ping(req: Request, res: Response) {
  const host = String(req.query.host ?? "");
  exec(`ping -c 1 ${host}`, (_err, stdout) => res.type("text").send(stdout));
}
