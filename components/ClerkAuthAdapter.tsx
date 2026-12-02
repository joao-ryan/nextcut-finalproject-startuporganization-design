'use client';

import { useState } from 'react';
import { useClerk, useSignIn, useSignUp, useUser } from '@clerk/nextjs';
import {
  AuthScreenMode,
  AuthSessionProfile,
  OtpPurpose,
  RegisterFormInput,
  extractDigits,
  mapClerkErrorMessage,
  splitFullName,
} from '@/lib/auth';
import { AppTab } from '@/lib/booking';
import NextCutApp from '@/components/NextCutApp';
import { AuthHandlers } from '@/components/AuthView';

interface ClerkAuthAdapterProps {
  initialShowOnboarding?: boolean;
  initialAutostart?: boolean;
  initialAuthMode?: AuthScreenMode;
  initialTab?: AppTab;
}

export default function ClerkAuthAdapter({
  initialShowOnboarding = false,
  initialAutostart = false,
  initialAuthMode = 'login',
  initialTab = 'home',
}: ClerkAuthAdapterProps) {
  const { isLoaded: userLoaded, isSignedIn, user } = useUser();
  const { signOut } = useClerk();
  const { signIn, fetchStatus: signInStatus } = useSignIn();
  const { signUp, fetchStatus: signUpStatus } = useSignUp();

  const [serverError, setServerError] = useState<string | null>(null);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);
  const [localSignedInProfile, setLocalSignedInProfile] =
    useState<AuthSessionProfile | null>(null);

  const isSubmitting =
    signInStatus === 'fetching' || signUpStatus === 'fetching';

  const userProfile: AuthSessionProfile = isSignedIn && user
    ? {
        authenticated: true,
        firstName: user.firstName || user.username || 'João Ryan',
        fullName:
          user.fullName ||
          [user.firstName, user.lastName].filter(Boolean).join(' ') ||
          'João Ryan',
        email:
          user.primaryEmailAddress?.emailAddress ||
          user.emailAddresses[0]?.emailAddress ||
          '',
      }
    : localSignedInProfile ?? {
        authenticated: false,
        firstName: 'João Ryan',
        fullName: 'João Ryan',
        email: '',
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
      try {
        const { error } = await signIn.password({
          emailAddress: email,
          password,
        });
        if (error) {
          setServerError(mapClerkErrorMessage(error));
          return { ok: false };
        }

        if (signIn.status === 'complete') {
          const finalizeRes = await signIn.finalize();
          if (finalizeRes.error) {
            setServerError(mapClerkErrorMessage(finalizeRes.error));
            return { ok: false };
          }
          setLocalSignedInProfile({
            authenticated: true,
            firstName: signIn.userData?.firstName || 'João Ryan',
            fullName:
              [signIn.userData?.firstName, signIn.userData?.lastName]
                .filter(Boolean)
                .join(' ') || 'João Ryan',
            email,
          });
          return { ok: true };
        }

        if (
          signIn.status === 'needs_second_factor' ||
          signIn.status === 'needs_client_trust'
        ) {
          const sendRes = await signIn.mfa.sendEmailCode();
          if (sendRes.error) {
            setServerError(mapClerkErrorMessage(sendRes.error));
            return { ok: false };
          }
          setStatusMessage(
            'Enviamos um código de segurança para o seu email.'
          );
          return {
            ok: true,
            nextMode: 'verify-otp',
            otpPurpose: 'signin-mfa',
          };
        }

        setServerError(
          'Autenticação adicional necessária para esta conta. Verifique seu email.'
        );
        return { ok: false };
      } catch (err) {
        setServerError(mapClerkErrorMessage(err));
        return { ok: false };
      }
    },

    submitRegister: async (input: RegisterFormInput) => {
      try {
        const { firstName, lastName } = splitFullName(input.fullName);
        const phoneDigits = extractDigits(input.phone);
        const { error } = await signUp.password({
          emailAddress: input.email,
          password: input.password,
          firstName,
          lastName: lastName || undefined,
          unsafeMetadata: {
            phone: `${input.countryCode}${phoneDigits}`,
          },
        });

        if (error) {
          setServerError(mapClerkErrorMessage(error));
          return { ok: false };
        }

        if (signUp.status === 'complete') {
          const finalizeRes = await signUp.finalize();
          if (finalizeRes.error) {
            setServerError(mapClerkErrorMessage(finalizeRes.error));
            return { ok: false };
          }
          setLocalSignedInProfile({
            authenticated: true,
            firstName: firstName || input.fullName,
            fullName: input.fullName,
            email: input.email,
          });
          return { ok: true };
        }

        const sendRes = await signUp.verifications.sendEmailCode();
        if (sendRes.error) {
          setServerError(mapClerkErrorMessage(sendRes.error));
          return { ok: false };
        }

        setStatusMessage(
          'Código de verificação enviado para seu email.'
        );
        return {
          ok: true,
          nextMode: 'verify-otp',
          otpPurpose: 'signup',
        };
      } catch (err) {
        setServerError(mapClerkErrorMessage(err));
        return { ok: false };
      }
    },

    submitOtp: async (code: string, purpose: OtpPurpose) => {
      try {
        if (purpose === 'signup') {
          const verifyRes = await signUp.verifications.verifyEmailCode({
            code,
          });
          if (verifyRes.error) {
            setServerError(mapClerkErrorMessage(verifyRes.error));
            return { ok: false };
          }
          if (signUp.status === 'complete') {
            const finalizeRes = await signUp.finalize();
            if (finalizeRes.error) {
              setServerError(mapClerkErrorMessage(finalizeRes.error));
              return { ok: false };
            }
            setLocalSignedInProfile({
              authenticated: true,
              firstName: signUp.firstName || 'João Ryan',
              fullName:
                [signUp.firstName, signUp.lastName]
                  .filter(Boolean)
                  .join(' ') || 'João Ryan',
              email: signUp.emailAddress || '',
            });
            return { ok: true };
          }
          setServerError(
            'Verificação incompleta. Confira os campos do cadastro.'
          );
          return { ok: false };
        }

        if (purpose === 'signin-mfa') {
          const verifyRes = await signIn.mfa.verifyEmailCode({ code });
          if (verifyRes.error) {
            setServerError(mapClerkErrorMessage(verifyRes.error));
            return { ok: false };
          }
          if (signIn.status === 'complete') {
            const finalizeRes = await signIn.finalize();
            if (finalizeRes.error) {
              setServerError(mapClerkErrorMessage(finalizeRes.error));
              return { ok: false };
            }
            setLocalSignedInProfile({
              authenticated: true,
              firstName: signIn.userData?.firstName || 'João Ryan',
              fullName:
                [signIn.userData?.firstName, signIn.userData?.lastName]
                  .filter(Boolean)
                  .join(' ') || 'João Ryan',
              email: signIn.identifier || '',
            });
            return { ok: true };
          }
          return { ok: false };
        }

        // purpose === 'reset-password'
        const verifyRes = await signIn.resetPasswordEmailCode.verifyCode({
          code,
        });
        if (verifyRes.error) {
          setServerError(mapClerkErrorMessage(verifyRes.error));
          return { ok: false };
        }
        if (signIn.status === 'needs_new_password') {
          setStatusMessage('Código confirmado! Defina sua nova senha abaixo.');
          return { ok: true, nextMode: 'reset-new-password' };
        }
        return { ok: false };
      } catch (err) {
        setServerError(mapClerkErrorMessage(err));
        return { ok: false };
      }
    },

    resendOtp: async (purpose: OtpPurpose) => {
      try {
        if (purpose === 'signup') {
          const res = await signUp.verifications.sendEmailCode();
          if (res.error) {
            setServerError(mapClerkErrorMessage(res.error));
            return false;
          }
        } else if (purpose === 'signin-mfa') {
          const res = await signIn.mfa.sendEmailCode();
          if (res.error) {
            setServerError(mapClerkErrorMessage(res.error));
            return false;
          }
        } else {
          const res = await signIn.resetPasswordEmailCode.sendCode();
          if (res.error) {
            setServerError(mapClerkErrorMessage(res.error));
            return false;
          }
        }
        setStatusMessage('Novo código enviado para seu email.');
        return true;
      } catch (err) {
        setServerError(mapClerkErrorMessage(err));
        return false;
      }
    },

    requestPasswordReset: async (email: string) => {
      try {
        const createRes = await signIn.create({ identifier: email });
        if (createRes.error) {
          setServerError(mapClerkErrorMessage(createRes.error));
          return false;
        }
        const sendRes = await signIn.resetPasswordEmailCode.sendCode();
        if (sendRes.error) {
          setServerError(mapClerkErrorMessage(sendRes.error));
          return false;
        }
        setStatusMessage('Enviamos um código de recuperação para seu email.');
        return true;
      } catch (err) {
        setServerError(mapClerkErrorMessage(err));
        return false;
      }
    },

    submitNewPassword: async (password: string) => {
      try {
        const res = await signIn.resetPasswordEmailCode.submitPassword({
          password,
        });
        if (res.error) {
          setServerError(mapClerkErrorMessage(res.error));
          return false;
        }
        if (signIn.status === 'complete') {
          const finalizeRes = await signIn.finalize();
          if (finalizeRes.error) {
            setServerError(mapClerkErrorMessage(finalizeRes.error));
            return false;
          }
          setLocalSignedInProfile({
            authenticated: true,
            firstName: signIn.userData?.firstName || 'João Ryan',
            fullName:
              [signIn.userData?.firstName, signIn.userData?.lastName]
                .filter(Boolean)
                .join(' ') || 'João Ryan',
            email: signIn.identifier || '',
          });
          return true;
        }
        return false;
      } catch (err) {
        setServerError(mapClerkErrorMessage(err));
        return false;
      }
    },
  };

  const handleSignOut = async () => {
    setLocalSignedInProfile(null);
    await signOut();
  };

  const resolvedAuthenticated =
    initialAutostart || (userLoaded && Boolean(isSignedIn)) || Boolean(localSignedInProfile?.authenticated);

  return (
    <NextCutApp
      initialShowOnboarding={initialShowOnboarding}
      isAuthenticated={resolvedAuthenticated}
      initialAuthMode={initialAuthMode}
      initialTab={initialTab}
      userProfile={userProfile}
      authHandlers={authHandlers}
      onSignOut={handleSignOut}
    />
  );
}
