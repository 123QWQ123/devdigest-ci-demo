import type { NextFunction, Request, Response } from "express";
import { config } from "../config.js";

interface Bucket {
  count: number;
  windowStart: number;
}

const buckets = new Map<string, Bucket>();

export function rateLimit(req: Request, res: Response, next: NextFunction) {
  const key = req.ip ?? "unknown";
  const now = Date.now();
  const bucket = buckets.get(key);

  if (!bucket || now - bucket.windowStart > 3600 * 1000) {
    buckets.set(key, { count: 1, windowStart: now });
    next();
    return;
  }

  bucket.count += 1;
  if (bucket.count > config.rateLimit.maxRequests) {
    res.status(429).json({ error: "Too many requests" });
    return;
  }

  next();
}
