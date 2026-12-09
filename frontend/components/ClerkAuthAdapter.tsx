'use client';

import { useState } from 'react';
import { useClerk, useSignIn, useUser } from '@clerk/nextjs';
import {
  AuthScreenMode,
  AuthSessionProfile,
  RegisterFormInput,
  mapClerkErrorMessage,
  splitFullName,
} from '@/lib/auth';
import {
  MemberTierId,
  ProfileUpdateInput,
  resolveMemberTierByPoints,
} from '@/lib/profile';
import { AppTab } from '@/lib/booking';
import { CheckoutStep } from '@/lib/checkout';
import NextCutApp from '@/components/NextCutApp';
import { AuthHandlers } from '@/components/AuthView';
import type { WorkspaceMode } from '@/types/domain';

interface ClerkAuthAdapterProps {
  initialShowOnboarding?: boolean;
  initialAutostart?: boolean;
  initialAuthMode?: AuthScreenMode;
  initialTab?: AppTab;
  initialCheckoutStep?: CheckoutStep;
  initialWorkspaceMode?: WorkspaceMode;
  googleMapsApiKey?: string;
}

export default function ClerkAuthAdapter({
  initialShowOnboarding = false,
  initialAutostart = false,
  initialAuthMode = 'login',
  initialTab = 'home',
  initialCheckoutStep = 'book',
  initialWorkspaceMode = 'client',
  googleMapsApiKey = '',
}: ClerkAuthAdapterProps) {
  const { isLoaded: userLoaded, isSignedIn, user } = useUser();
  const { signOut } = useClerk();
  const { signIn, fetchStatus: signInStatus } = useSignIn();

  const [serverError, setServerError] = useState<string | null>(null);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);
  const [isProcessingApi, setIsProcessingApi] = useState(false);
  const [localSignedInProfile, setLocalSignedInProfile] =
    useState<AuthSessionProfile | null>(null);
  const [profileOverride, setProfileOverride] = useState<
    Partial<AuthSessionProfile>
  >({});

  const isSubmitting = signInStatus === 'fetching' || isProcessingApi;

  const publicMeta = (user?.publicMetadata || {}) as Record<string, unknown>;
  const unsafeMeta = (user?.unsafeMetadata || {}) as Record<string, unknown>;

  const clerkAvatarUrl =
    typeof publicMeta.customAvatarUrl === 'string' &&
    publicMeta.customAvatarUrl.trim().length > 0
      ? publicMeta.customAvatarUrl
      : user?.hasImage
        ? user.imageUrl
        : undefined;

  const resolvedClerkPoints =
    typeof publicMeta.points === 'number' ? publicMeta.points : 0;
  const resolvedClerkTier =
    (publicMeta.memberLevel as MemberTierId | undefined) ||
    resolveMemberTierByPoints(resolvedClerkPoints);

  const baseProfile: AuthSessionProfile =
    isSignedIn && user
      ? {
          authenticated: true,
          firstName: user.firstName || user.username || 'Novo Cliente',
          fullName:
            user.fullName ||
            [user.firstName, user.lastName].filter(Boolean).join(' ') ||
            'Novo Cliente',
          email:
            user.primaryEmailAddress?.emailAddress ||
            user.emailAddresses[0]?.emailAddress ||
            '',
          location:
            typeof publicMeta.location === 'string' && publicMeta.location
              ? publicMeta.location
              : typeof unsafeMeta.location === 'string' && unsafeMeta.location
                ? unsafeMeta.location
                : 'Sua Cidade, UF',
          phone:
            typeof unsafeMeta.phone === 'string'
              ? unsafeMeta.phone
              : typeof publicMeta.phone === 'string'
                ? publicMeta.phone
                : '',
          preferredStyle:
            typeof unsafeMeta.preferredStyle === 'string'
              ? unsafeMeta.preferredStyle
              : typeof publicMeta.preferredStyle === 'string'
                ? publicMeta.preferredStyle
                : '',
          avatarUrl: clerkAvatarUrl,
          memberLevel: resolvedClerkTier,
          points: resolvedClerkPoints,
          notificationsEnabled:
            typeof publicMeta.notificationsEnabled === 'boolean'
              ? publicMeta.notificationsEnabled
              : true,
        }
      : localSignedInProfile ?? {
          authenticated: initialAutostart,
          firstName: 'Novo Cliente',
          fullName: 'Novo Cliente',
          email: 'cliente@nextcut.app',
          location: 'Sua Cidade, UF',
          phone: '',
          preferredStyle: '',
          memberLevel: 'silver',
          points: 0,
          notificationsEnabled: true,
        };

  const userProfile: AuthSessionProfile = {
    ...baseProfile,
    ...profileOverride,
  };

  const completeWithTicket = async (
    ticket: string,
    profile: { firstName: string; fullName: string; email: string }
  ): Promise<boolean> => {
    const ticketRes = await signIn.ticket({ ticket });
    if (ticketRes.error) {
      setServerError(mapClerkErrorMessage(ticketRes.error));
      return false;
    }

    const finalizeRes = await signIn.finalize();
    if (finalizeRes.error) {
      setServerError(mapClerkErrorMessage(finalizeRes.error));
      return false;
    }

    setProfileOverride({});
    setLocalSignedInProfile({
      authenticated: true,
      firstName: profile.firstName,
      fullName: profile.fullName,
      email: profile.email,
      location: 'Sua Cidade, UF',
      preferredStyle: '',
      memberLevel: 'silver',
      points: 0,
      notificationsEnabled: true,
    });
    return true;
  };

  const authHandlers: AuthHandlers = {
    isClerkLive: true,
    isSubmitting,
    serverError,
    statusMessage,
    clearMessages: () => {
      setServerError(null);
      setStatusMessage(null);
    },

    submitLogin: async (email, password) => {
      setIsProcessingApi(true);
      try {
        const { error } = await signIn.password({
          emailAddress: email,
          password,
        });
        if (error) {
          setServerError(mapClerkErrorMessage(error));
          return false;
        }

        if (signIn.status === 'complete') {
          const finalizeRes = await signIn.finalize();
          if (finalizeRes.error) {
            setServerError(mapClerkErrorMessage(finalizeRes.error));
            return false;
          }
          setProfileOverride({});
          setLocalSignedInProfile({
            authenticated: true,
            firstName: signIn.userData?.firstName || 'Novo Cliente',
            fullName:
              [signIn.userData?.firstName, signIn.userData?.lastName]
                .filter(Boolean)
                .join(' ') || 'Novo Cliente',
            email,
            location: 'Sua Cidade, UF',
            preferredStyle: '',
            memberLevel: 'silver',
            points: 0,
            notificationsEnabled: true,
          });
          return true;
        }

        const res = await fetch('/api/auth/direct-login', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ email, password }),
        });
        const data = (await res.json()) as {
          error?: string;
          ticket?: string;
          firstName?: string;
          fullName?: string;
          email?: string;
        };

        if (!res.ok || !data.ticket) {
          setServerError(data.error || 'Email ou senha incorretos.');
          return false;
        }

        return await completeWithTicket(data.ticket, {
          firstName: data.firstName || 'João Ryan',
          fullName: data.fullName || 'João Ryan',
          email: data.email || email,
        });
      } catch (err) {
        setServerError(mapClerkErrorMessage(err));
        return false;
      } finally {
        setIsProcessingApi(false);
      }
    },

    submitRegister: async (input: RegisterFormInput) => {
      setIsProcessingApi(true);
      try {
        const res = await fetch('/api/auth/register', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(input),
        });
        const data = (await res.json()) as {
          error?: string;
          ticket?: string;
          firstName?: string;
          fullName?: string;
          email?: string;
        };

        if (!res.ok || !data.ticket) {
          setServerError(
            data.error || 'Não foi possível criar sua conta. Tente novamente.'
          );
          return false;
        }

        return await completeWithTicket(data.ticket, {
          firstName: data.firstName || input.fullName,
          fullName: data.fullName || input.fullName,
          email: data.email || input.email,
        });
      } catch (err) {
        setServerError(mapClerkErrorMessage(err));
        return false;
      } finally {
        setIsProcessingApi(false);
      }
    },
  };

  const handleUpdateProfile = async (
    input: ProfileUpdateInput
  ): Promise<{ ok: boolean; error?: string }> => {
    const { firstName } = splitFullName(input.fullName);

    // If previewing via ?autostart=1 without an active Clerk session, update local state cleanly
    if (!isSignedIn || !user) {
      setProfileOverride((prev) => ({
        ...prev,
        firstName: firstName || input.fullName,
        fullName: input.fullName,
        email: input.email,
        location: input.location || 'Sua Cidade, UF',
        phone: input.phone,
        preferredStyle: input.preferredStyle ?? prev.preferredStyle,
        avatarUrl: input.removeAvatar
          ? undefined
          : input.avatarDataUrl || prev.avatarUrl,
      }));
      return { ok: true };
    }

    try {
      const res = await fetch('/api/account/profile', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(input),
      });
      const data = (await res.json()) as Partial<AuthSessionProfile> & {
        error?: string;
      };

      if (!res.ok) {
        return {
          ok: false,
          error: data.error || 'Não foi possível salvar seu perfil.',
        };
      }

      setProfileOverride({
        firstName: data.firstName || firstName || input.fullName,
        fullName: data.fullName || input.fullName,
        email: data.email || input.email,
        location: data.location || input.location || 'Sua Cidade, UF',
        phone: data.phone ?? input.phone,
        preferredStyle: data.preferredStyle ?? input.preferredStyle,
        avatarUrl: input.removeAvatar
          ? undefined
          : data.avatarUrl ||
            (typeof input.avatarDataUrl === 'string'
              ? input.avatarDataUrl
              : undefined),
        memberLevel: data.memberLevel || 'silver',
        points: data.points ?? 0,
        notificationsEnabled: data.notificationsEnabled ?? true,
      });

      await user.reload().catch(() => {});
      return { ok: true };
    } catch {
      return {
        ok: false,
        error: 'Erro de conexão ao salvar o perfil. Tente novamente.',
      };
    }
  };

  const handleChangePassword = async (input: {
    currentPassword: string;
    newPassword: string;
    confirmNewPassword: string;
  }): Promise<{ ok: boolean; error?: string }> => {
    if (!isSignedIn || !user) {
      return { ok: true };
    }

    try {
      const res = await fetch('/api/account/security', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(input),
      });
      const data = (await res.json()) as { error?: string };
      if (!res.ok) {
        return {
          ok: false,
          error: data.error || 'Não foi possível alterar sua senha.',
        };
      }
      return { ok: true };
    } catch {
      return {
        ok: false,
        error: 'Erro de conexão ao alterar sua senha.',
      };
    }
  };

  const handleToggleNotifications = async (enabled: boolean) => {
    setProfileOverride((prev) => ({
      ...prev,
      notificationsEnabled: enabled,
    }));

    if (isSignedIn && user) {
      await fetch('/api/account/profile', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ notificationsEnabled: enabled }),
      }).catch(() => {});
      await user.reload().catch(() => {});
    }
  };

  const handleSignOut = async () => {
    setLocalSignedInProfile(null);
    setProfileOverride({});
    await signOut();
  };

  const resolvedAuthenticated =
    initialAutostart ||
    (userLoaded && Boolean(isSignedIn)) ||
    Boolean(localSignedInProfile?.authenticated);

  return (
    <NextCutApp
      initialShowOnboarding={initialShowOnboarding}
      isAuthenticated={resolvedAuthenticated}
      initialAuthMode={initialAuthMode}
      initialTab={initialTab}
      initialCheckoutStep={initialCheckoutStep}
      initialWorkspaceMode={initialWorkspaceMode}
      googleMapsApiKey={googleMapsApiKey}
      userProfile={userProfile}
      authHandlers={authHandlers}
      onUpdateProfile={handleUpdateProfile}
      onChangePassword={handleChangePassword}
      onToggleNotifications={handleToggleNotifications}
      onSignOut={handleSignOut}
    />
  );
}
