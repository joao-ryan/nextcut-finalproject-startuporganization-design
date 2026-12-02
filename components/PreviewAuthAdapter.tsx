'use client';

import { useState } from 'react';
import {
  AuthScreenMode,
  AuthSessionProfile,
  RegisterFormInput,
  splitFullName,
} from '@/lib/auth';
import { AppTab } from '@/lib/booking';
import NextCutApp from '@/components/NextCutApp';
import { AuthHandlers } from '@/components/AuthView';

interface PreviewAuthAdapterProps {
  initialShowOnboarding?: boolean;
  initialAutostart?: boolean;
  initialAuthMode?: AuthScreenMode;
  initialTab?: AppTab;
}

export default function PreviewAuthAdapter({
  initialShowOnboarding = false,
  initialAutostart = false,
  initialAuthMode = 'login',
  initialTab = 'home',
}: PreviewAuthAdapterProps) {
  const [serverError, setServerError] = useState<string | null>(null);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);
  const [pendingProfile, setPendingProfile] = useState<AuthSessionProfile>({
    authenticated: initialAutostart,
    firstName: 'João Ryan',
    fullName: 'João Ryan',
    email: 'Joesamanta@gmail.com',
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
      const localPart = email.split('@')[0] || 'João Ryan';
      const displayName =
        localPart.toLowerCase().includes('joe') ||
        localPart.toLowerCase().includes('joao')
          ? 'João Ryan'
          : localPart.charAt(0).toUpperCase() + localPart.slice(1);
      setPendingProfile({
        authenticated: true,
        firstName: displayName,
        fullName: displayName,
        email,
      });
      setAuthenticated(true);
      return { ok: true };
    },

    submitRegister: async (input: RegisterFormInput) => {
      const { firstName } = splitFullName(input.fullName);
      setPendingProfile({
        authenticated: false,
        firstName: firstName || input.fullName,
        fullName: input.fullName,
        email: input.email,
      });
      setStatusMessage(
        'Digite os 6 dígitos enviados para seu email para confirmar a conta.'
      );
      return {
        ok: true,
        nextMode: 'verify-otp',
        otpPurpose: 'signup',
      };
    },

    submitOtp: async (_code, purpose) => {
      if (purpose === 'reset-password') {
        setStatusMessage('Código confirmado! Defina sua nova senha.');
        return { ok: true, nextMode: 'reset-new-password' };
      }
      setPendingProfile((prev) => ({
        ...prev,
        authenticated: true,
      }));
      setAuthenticated(true);
      return { ok: true };
    },

    resendOtp: async (_purpose, email) => {
      setStatusMessage(
        `Novo código reenviado para ${email || 'seu email'}.`
      );
      return true;
    },

    requestPasswordReset: async (email) => {
      setPendingProfile((prev) => ({
        ...prev,
        email,
      }));
      setStatusMessage(
        `Enviamos um código de recuperação para ${email}.`
      );
      return true;
    },

    submitNewPassword: async () => {
      setPendingProfile((prev) => ({
        ...prev,
        authenticated: true,
      }));
      setAuthenticated(true);
      return true;
    },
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
      userProfile={pendingProfile}
      authHandlers={authHandlers}
      onSignOut={handleSignOut}
    />
  );
}
