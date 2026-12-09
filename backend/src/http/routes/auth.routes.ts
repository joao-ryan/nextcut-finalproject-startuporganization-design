import { Router } from "express";
import { z } from "zod";
import { supabaseAdmin, supabaseAnon } from "../../infra/supabase/client.js";
import { validateBody } from "../middlewares/validate.js";
import { requireAuth } from "../middlewares/auth.js";
import { badRequest, unauthorized } from "../errors.js";

export const authRouter = Router();

const registerSchema = z.object({
  fullName: z.string().min(2).max(120),
  email: z.string().email(),
  password: z.string().min(8).max(128),
  phone: z.string().max(40).optional().default(""),
});

const loginSchema = z.object({
  email: z.string().email(),
  password: z.string().min(1),
});

async function ensureProfileAndShop(userId: string, email?: string, fullName?: string, phone?: string) {
  const { data: profile } = await supabaseAdmin.from("profiles").select("id").eq("id", userId).maybeSingle();
  if (!profile) {
    await supabaseAdmin.from("profiles").upsert({ id: userId, full_name: fullName || "", email: email || "", phone: phone || "" });
  } else {
    await supabaseAdmin.from("profiles").update({ full_name: fullName || undefined, email: email || undefined, phone: phone || undefined }).eq("id", userId);
  }

  const { data: memberships } = await supabaseAdmin.from("shop_memberships").select("shop_id").eq("user_id", userId).limit(1);
  if (!memberships || memberships.length === 0) {
    const { data: shop, error: shopErr } = await supabaseAdmin.from("shops").insert({
      name: "Minha Barbearia",
      tagline: "Configure sua barbearia no painel",
      address: "Endereço não configurado",
      city_state: "Sua Cidade, UF",
      phone: phone || "",
      open_hours_label: "Seg–Sáb · 08:00 às 20:00",
      rating: 0,
      review_count: 0,
      lat: -3.7351,
      lng: -38.5015,
      hero_image_src: "/assets/aistudio/barber5_9c9f52de.png",
    }).select("id").single();
    if (shopErr || !shop) throw shopErr || new Error("Failed to create shop");
    const { error: memErr } = await supabaseAdmin.from("shop_memberships").insert({ shop_id: shop.id, user_id: userId, role: "owner" });
    if (memErr) throw memErr;
  }
}

authRouter.post("/auth/register", validateBody(registerSchema), async (req, res, next) => {
  try {
    const { fullName, email, password, phone } = req.body as z.infer<typeof registerSchema>;
    const { data, error } = await supabaseAdmin.auth.admin.createUser({
      email,
      password,
      email_confirm: true,
      user_metadata: { full_name: fullName, phone },
    });
    if (error || !data.user) return next(badRequest(error?.message || "Could not create user"));

    await ensureProfileAndShop(data.user.id, email, fullName, phone);

    // sign in to return session
    const { data: sessionData, error: signInErr } = await supabaseAnon.auth.signInWithPassword({ email, password });
    if (signInErr || !sessionData.session) return next(badRequest(signInErr?.message || "User created but login failed"));

    return res.status(201).json({
      user: { id: data.user.id, email, fullName, phone },
      session: {
        access_token: sessionData.session.access_token,
        refresh_token: sessionData.session.refresh_token,
        expires_at: sessionData.session.expires_at,
      },
    });
  } catch (err) { next(err); }
});

authRouter.post("/auth/login", validateBody(loginSchema), async (req, res, next) => {
  try {
    const { email, password } = req.body as z.infer<typeof loginSchema>;
    const { data, error } = await supabaseAnon.auth.signInWithPassword({ email, password });
    if (error || !data.session || !data.user) return next(unauthorized("Email ou senha incorretos."));

    await ensureProfileAndShop(data.user.id, data.user.email ?? email, (data.user.user_metadata?.full_name as string) || "", (data.user.user_metadata?.phone as string) || "");

    return res.json({
      user: {
        id: data.user.id,
        email: data.user.email ?? email,
        fullName: (data.user.user_metadata?.full_name as string) || email.split("@")[0],
        phone: (data.user.user_metadata?.phone as string) || "",
      },
      session: {
        access_token: data.session.access_token,
        refresh_token: data.session.refresh_token,
        expires_at: data.session.expires_at,
      },
    });
  } catch (err) { next(err); }
});

authRouter.post("/auth/logout", async (_req, res) => {
  // Stateless JWT: client discards token. (Server-side revoke can be added with admin API if needed.)
  return res.status(204).send();
});

authRouter.get("/auth/me", requireAuth, async (req, res, next) => {
  try {
    const userId = req.authUser!.id;
    const email = req.authUser!.email;
    await ensureProfileAndShop(userId, email);
    const { data: profile } = await supabaseAdmin.from("profiles").select("full_name,email,phone,avatar_url").eq("id", userId).maybeSingle();
    return res.json({
      authenticated: true,
      id: userId,
      email: profile?.email || email || "",
      fullName: profile?.full_name || "Cliente",
      phone: profile?.phone || "",
      avatarUrl: profile?.avatar_url || undefined,
    });
  } catch (err) { next(err); }
});

authRouter.post("/auth/password-recovery", validateBody(z.object({ email: z.string().email() })), async (req, res, next) => {
  try {
    const { email } = req.body as { email: string };
    const redirectTo = process.env.PASSWORD_RESET_REDIRECT_URL;
    const { error } = await supabaseAnon.auth.resetPasswordForEmail(email, redirectTo ? { redirectTo } : undefined);
    if (error) return next(badRequest(error.message));
    return res.json({ ok: true });
  } catch (err) { next(err); }
});
