"use client";

import { useEffect, useState } from "react";
import NextCutApp from "@/components/NextCutApp";
import type { AuthHandlers } from "@/components/AuthView";
import type { AuthScreenMode, AuthSessionProfile, RegisterFormInput } from "@/lib/auth";
import type { ProfileUpdateInput } from "@/lib/profile";
import type { AppTab } from "@/lib/booking";
import type { CheckoutStep } from "@/lib/checkout";
import type { WorkspaceMode } from "@/types/domain";

interface ApiAuthAdapterProps {
  initialShowOnboarding?: boolean;
  initialAutostart?: boolean;
  initialAuthMode?: AuthScreenMode;
  initialTab?: AppTab;
  initialCheckoutStep?: CheckoutStep;
  initialWorkspaceMode?: WorkspaceMode;
  googleMapsApiKey?: string;
}

type SessionResponse = {
  user?: { id: string; email: string; fullName?: string; phone?: string };
  session?: { access_token: string; refresh_token?: string; expires_at?: number };
  authenticated?: boolean;
  email?: string;
  fullName?: string;
  phone?: string;
  avatarUrl?: string;
  error?: { message?: string } | string;
};

const TOKEN_KEY = "nextcut_access_token";

export default function ApiAuthAdapter({
  initialShowOnboarding = false,
  initialAutostart = false,
  initialAuthMode = "login",
  initialTab = "home",
  initialCheckoutStep = "book",
  initialWorkspaceMode = "client",
  googleMapsApiKey = "",
}: ApiAuthAdapterProps) {
  const baseUrl = (process.env.NEXT_PUBLIC_API_BASE_URL || "/api/v1").replace(/\/$/, "");
  const [serverError, setServerError] = useState<string | null>(null);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [profile, setProfile] = useState<AuthSessionProfile>({
    authenticated: false,
    firstName: "Novo Cliente",
    fullName: "Novo Cliente",
    email: "cliente@nextcut.app",
    location: "Sua Cidade, UF",
    phone: "",
    preferredStyle: "",
    memberLevel: "silver",
    points: 0,
    notificationsEnabled: true,
  });

  useEffect(() => {
    const token = window.localStorage.getItem(TOKEN_KEY);
    if (!token) return;
    (async () => {
      try {
        const res = await fetch(`${baseUrl}/auth/me`, { headers: { Authorization: `Bearer ${token}` } });
        if (!res.ok) { window.localStorage.removeItem(TOKEN_KEY); return; }
        const data = (await res.json()) as SessionResponse;
        const fullName = data.fullName || "Cliente";
        setProfile((p) => ({
          ...p,
          authenticated: true,
          fullName,
          firstName: fullName.split(/\s+/)[0] || "Cliente",
          email: data.email || p.email,
          phone: data.phone || "",
          avatarUrl: data.avatarUrl,
        }));
      } catch {
        // ignore restore errors
      }
    })();
  }, [baseUrl]);

  useEffect(() => {
    const handleUnauthorized = () => {
      window.localStorage.removeItem(TOKEN_KEY);
      setProfile((p) => ({ ...p, authenticated: false }));
      setServerError("Sua sess?o expirou. Fa?a login novamente.");
    };
    window.addEventListener("nextcut:unauthorized", handleUnauthorized);
    return () => window.removeEventListener("nextcut:unauthorized", handleUnauthorized);
  }, []);

  const saveSession = (data: SessionResponse): boolean => {
    const token = data.session?.access_token;
    if (!token) {
      return false;
    }
    window.localStorage.setItem(TOKEN_KEY, token);
    const fullName = data.user?.fullName || "Cliente";
    setProfile((p) => ({
      ...p,
      authenticated: true,
      fullName,
      firstName: fullName.split(/\s+/)[0] || "Cliente",
      email: data.user?.email || p.email,
      phone: data.user?.phone || "",
    }));
    return true;
  };

  const parseError = async (res: Response) => {
    try { const data = await res.json(); return data?.error?.message || data?.error || data?.message || "Erro na autenticação."; } catch { return "Erro na autenticação."; }
  };

  const authHandlers: AuthHandlers = {
    isClerkLive: false,
    isSubmitting,
    serverError,
    statusMessage,
    clearMessages: () => { setServerError(null); setStatusMessage(null); },
    submitLogin: async (email, password) => {
      setIsSubmitting(true); setServerError(null);
      try {
        const res = await fetch(`${baseUrl}/auth/login`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ email, password }) });
        if (!res.ok) { setServerError(await parseError(res)); return false; }
        const ok = saveSession((await res.json()) as SessionResponse);
        if (!ok) { setServerError("Login n?o retornou sess?o v?lida. Tente novamente."); return false; }
        return true;
      } catch {
        setServerError("Falha de conex?o com o backend.");
        return false;
      } finally {
        setIsSubmitting(false);
      }
    },
    submitRegister: async (input: RegisterFormInput) => {
      setIsSubmitting(true); setServerError(null);
      try {
        const res = await fetch(`${baseUrl}/auth/register`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ fullName: input.fullName, email: input.email, password: input.password, phone: input.phone }),
        });
        if (!res.ok) { setServerError(await parseError(res)); return false; }
        const ok = saveSession((await res.json()) as SessionResponse);
        if (!ok) { setServerError("Conta criada, mas a sess?o n?o foi retornada. Fa?a login."); return false; }
        return true;
      } catch {
        setServerError("Falha de conex?o com o backend.");
        return false;
      } finally {
        setIsSubmitting(false);
      }
    },
  };

  const handleUpdateProfile = async (input: ProfileUpdateInput): Promise<{ ok: boolean; error?: string }> => {
    setProfile((p) => ({ ...p, fullName: input.fullName, firstName: input.fullName.split(/\s+/)[0] || p.firstName, email: input.email, location: input.location || p.location, phone: input.phone, preferredStyle: input.preferredStyle ?? p.preferredStyle, avatarUrl: input.removeAvatar ? undefined : (typeof input.avatarDataUrl === "string" && input.avatarDataUrl ? input.avatarDataUrl : p.avatarUrl) }));
    return { ok: true };
  };
  const handleChangePassword = async () => ({ ok: true });
  const handleToggleNotifications = async (enabled: boolean) => { setProfile((p) => ({ ...p, notificationsEnabled: enabled })); };
  const handleSignOut = async () => { window.localStorage.removeItem(TOKEN_KEY); setProfile((p) => ({ ...p, authenticated: false })); };

  return (
    <NextCutApp
      initialShowOnboarding={initialShowOnboarding}
      isAuthenticated={profile.authenticated}
      initialAuthMode={initialAuthMode}
      initialTab={initialTab}
      initialCheckoutStep={initialCheckoutStep}
      initialWorkspaceMode={initialWorkspaceMode}
      googleMapsApiKey={googleMapsApiKey}
      userProfile={profile}
      authHandlers={authHandlers}
      onUpdateProfile={handleUpdateProfile}
      onChangePassword={handleChangePassword}
      onToggleNotifications={handleToggleNotifications}
      onSignOut={handleSignOut}
    />
  );
}

