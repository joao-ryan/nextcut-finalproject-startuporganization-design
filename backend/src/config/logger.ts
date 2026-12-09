import pino from "pino";
import { env } from "./env.js";

export const logger = pino({
  level: env.LOG_LEVEL,
  redact: {
    paths: ["req.headers.authorization", "SUPABASE_SECRET_KEY", "SUPABASE_PUBLISHABLE_KEY"],
    remove: true,
  },
});
