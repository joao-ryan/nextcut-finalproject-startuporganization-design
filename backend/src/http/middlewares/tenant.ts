import type { NextFunction, Request, Response } from "express";
import { forbidden, unauthorized } from "../errors.js";
import { supabaseAdmin } from "../../infra/supabase/client.js";
import type { RequestContext, Role } from "../context.js";

declare global {
  namespace Express {
    interface Request {
      context?: RequestContext;
    }
  }
}

export async function requireTenantContext(req: Request, _res: Response, next: NextFunction) {
  try {
    const authUser = req.authUser;
    if (!authUser) return next(unauthorized());

    // Resolve membership. Prefer header only if user is superadmin/member of that shop.
    const requestedShopId = (req.header("x-shop-id") || "").trim();

    const { data: memberships, error } = await supabaseAdmin
      .from("shop_memberships")
      .select("shop_id, role")
      .eq("user_id", authUser.id);

    if (error) return next(error);
    if (!memberships || memberships.length === 0) {
      return next(forbidden("User has no shop membership"));
    }

    let membership = memberships[0];
    if (requestedShopId) {
      const found = memberships.find((m) => m.shop_id === requestedShopId);
      if (!found) return next(forbidden("No access to requested shop"));
      membership = found;
    }

    req.context = {
      userId: authUser.id,
      email: authUser.email,
      shopId: membership.shop_id as string,
      role: membership.role as Role,
    };
    return next();
  } catch (err) {
    return next(err);
  }
}

export function requireRole(...roles: Role[]) {
  return (req: Request, _res: Response, next: NextFunction) => {
    const ctx = req.context;
    if (!ctx) return next(unauthorized());
    if (!roles.includes(ctx.role) && ctx.role !== "superadmin") return next(forbidden());
    return next();
  };
}
