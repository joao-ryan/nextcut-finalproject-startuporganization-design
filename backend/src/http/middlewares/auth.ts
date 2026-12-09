import type { NextFunction, Request, Response } from "express";
import { supabaseAnon } from "../../infra/supabase/client.js";
import { unauthorized } from "../errors.js";

export interface AuthUser {
  id: string;
  email?: string;
}

declare global {
  namespace Express {
    interface Request {
      authUser?: AuthUser;
      accessToken?: string;
    }
  }
}

export async function requireAuth(req: Request, _res: Response, next: NextFunction) {
  try {
    const header = req.headers.authorization;
    if (!header?.startsWith("Bearer ")) return next(unauthorized("Missing Bearer token"));
    const token = header.slice("Bearer ".length).trim();
    if (!token) return next(unauthorized("Missing Bearer token"));

    const { data, error } = await supabaseAnon.auth.getUser(token);
    if (error || !data.user) return next(unauthorized("Invalid or expired token"));

    req.authUser = { id: data.user.id, email: data.user.email ?? undefined };
    req.accessToken = token;
    return next();
  } catch (err) {
    return next(err);
  }
}
