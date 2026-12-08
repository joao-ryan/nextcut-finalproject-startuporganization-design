'use client';

import { useState } from 'react';
import {
  AuthScreenMode,
  AuthSessionProfile,
  RegisterFormInput,
  splitFullName,
} from '@/lib/auth';
import { ProfileUpdateInput } from '@/lib/profile';
import { AppTab } from '@/lib/booking';
import { CheckoutStep } from '@/lib/checkout';
import NextCutApp from '@/components/NextCutApp';
import { AuthHandlers } from '@/components/AuthView';
import type { WorkspaceMode } from '@/types/domain';

interface PreviewAuthAdapterProps {
  initialShowOnboarding?: boolean;
  initialAutostart?: boolean;
  initialAuthMode?: AuthScreenMode;
  initialTab?: AppTab;
  initialCheckoutStep?: CheckoutStep;
  initialWorkspaceMode?: WorkspaceMode;
  googleMapsApiKey?: string;
}

export default function PreviewAuthAdapter({
  initialShowOnboarding = false,
  initialAutostart = false,
  initialAuthMode = 'login',
  initialTab = 'home',
  initialCheckoutStep = 'book',
  initialWorkspaceMode = 'client',
  googleMapsApiKey = '',
}: PreviewAuthAdapterProps) {
  const [serverError, setServerError] = useState<string | null>(null);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);
  const [pendingProfile, setPendingProfile] = useState<AuthSessionProfile>({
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
  });
  const [authenticated, setAuthenticated] = useState(initialAutostart);

  const authHandlers: AuthHandlers = {
    isClerkLive: false,
    isSubmitting: false,
    serverError,
    statusMessage,
    clearMessages: () => {
      setServerError(null);
      setStatusMessage(null);
    },

    submitLogin: async (email) => {
      const localPart = email.split('@')[0] || 'Cliente';
      const displayName =
        localPart.charAt(0).toUpperCase() + localPart.slice(1);
      setPendingProfile((prev) => ({
        ...prev,
        authenticated: true,
        firstName: displayName,
        fullName: displayName,
        email,
      }));
      setAuthenticated(true);
      return true;
    },

    submitRegister: async (input: RegisterFormInput) => {
      const { firstName } = splitFullName(input.fullName);
      setPendingProfile((prev) => ({
        ...prev,
        authenticated: true,
        firstName: firstName || input.fullName,
        fullName: input.fullName,
        email: input.email,
        phone: input.phone,
      }));
      setAuthenticated(true);
      return true;
    },
  };

  const handleUpdateProfile = async (
    input: ProfileUpdateInput
  ): Promise<{ ok: boolean; error?: string }> => {
    const { firstName } = splitFullName(input.fullName);
    setPendingProfile((prev) => ({
      ...prev,
      firstName: firstName || input.fullName,
      fullName: input.fullName,
      email: input.email,
      location: input.location || 'Sua Cidade, UF',
      phone: input.phone,
      preferredStyle: input.preferredStyle ?? prev.preferredStyle,
      avatarUrl: input.removeAvatar
        ? undefined
        : typeof input.avatarDataUrl === 'string' && input.avatarDataUrl
          ? input.avatarDataUrl
          : prev.avatarUrl,
    }));
    return { ok: true };
  };

  const handleChangePassword = async (): Promise<{
    ok: boolean;
    error?: string;
  }> => {
    return { ok: true };
  };

  const handleToggleNotifications = async (enabled: boolean) => {
    setPendingProfile((prev) => ({
      ...prev,
      notificationsEnabled: enabled,
    }));
  };

  const handleSignOut = async () => {
    setAuthenticated(false);
    setPendingProfile((prev) => ({
      ...prev,
      authenticated: false,
    }));
  };

  return (
    <NextCutApp
      initialShowOnboarding={initialShowOnboarding}
      isAuthenticated={authenticated}
      initialAuthMode={initialAuthMode}
      initialTab={initialTab}
      initialCheckoutStep={initialCheckoutStep}
      initialWorkspaceMode={initialWorkspaceMode}
      googleMapsApiKey={googleMapsApiKey}
      userProfile={pendingProfile}
      authHandlers={authHandlers}
      onUpdateProfile={handleUpdateProfile}
      onChangePassword={handleChangePassword}
      onToggleNotifications={handleToggleNotifications}
      onSignOut={handleSignOut}
    />
  );
}
