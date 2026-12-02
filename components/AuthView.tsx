'use client';

import { useEffect, useRef, useState } from 'react';
import Image from 'next/image';
import {
  ArrowLeft,
  Check,
  ChevronDown,
  Delete,
  Eye,
  EyeOff,
  KeyRound,
  Mail,
  RotateCcw,
  ShieldCheck,
  User,
} from 'lucide-react';
import {
  AuthScreenMode,
  OtpPurpose,
  RegisterFormInput,
  applyOtpKeypadInput,
  extractDigits,
  formatPhoneDisplay,
  isValidEmail,
  isValidPhone,
  validateLoginForm,
  validateRegisterForm,
} from '@/lib/auth';
import PWAInstallButton from '@/components/PWAInstallButton';

export interface AuthHandlers {
  isClerkLive: boolean;
  isSubmitting: boolean;
  serverError: string | null;
  statusMessage: string | null;
  clearMessages: () => void;
  submitLogin: (email: string, password: string) => Promise<{
    ok: boolean;
    nextMode?: AuthScreenMode;
    otpPurpose?: OtpPurpose;
  }>;
  submitRegister: (input: RegisterFormInput) => Promise<{
    ok: boolean;
    nextMode?: AuthScreenMode;
    otpPurpose?: OtpPurpose;
  }>;
  submitOtp: (
    code: string,
    purpose: OtpPurpose
  ) => Promise<{
    ok: boolean;
    nextMode?: AuthScreenMode;
  }>;
  resendOtp: (purpose: OtpPurpose, email: string) => Promise<boolean>;
  requestPasswordReset: (email: string) => Promise<boolean>;
  submitNewPassword: (password: string) => Promise<boolean>;
}

interface AuthViewProps {
  initialMode?: AuthScreenMode;
  handlers: AuthHandlers;
  onReplayOnboarding: () => void;
}

const KEYPAD_KEYS: readonly { digit: string; letters: string }[] = [
  { digit: '1', letters: '' },
  { digit: '2', letters: 'ABC' },
  { digit: '3', letters: 'DEF' },
  { digit: '4', letters: 'GHI' },
  { digit: '5', letters: 'JKL' },
  { digit: '6', letters: 'MNO' },
  { digit: '7', letters: 'PQRS' },
  { digit: '8', letters: 'TUV' },
  { digit: '9', letters: 'WXYZ' },
];

export default function AuthView({
  initialMode = 'login',
  handlers,
  onReplayOnboarding,
}: AuthViewProps) {
  const [mode, setMode] = useState<AuthScreenMode>(initialMode);
  const [otpPurpose, setOtpPurpose] = useState<OtpPurpose>('signup');

  // Login state
  const [loginEmail, setLoginEmail] = useState('');
  const [loginPassword, setLoginPassword] = useState('');
  const [showLoginPassword, setShowLoginPassword] = useState(false);
  const [loginErrors, setLoginErrors] = useState<{
    email?: string;
    password?: string;
  }>({});

  // Register state
  const [fullName, setFullName] = useState('');
  const [regEmail, setRegEmail] = useState('');
  const [countryCode, setCountryCode] = useState('+55');
  const [phone, setPhone] = useState('');
  const [regPassword, setRegPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showRegPassword, setShowRegPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [regErrors, setRegErrors] = useState<{
    fullName?: string;
    email?: string;
    phone?: string;
    password?: string;
    confirmPassword?: string;
  }>({});

  // OTP state
  const [otpCode, setOtpCode] = useState('');
  const [otpEmailContext, setOtpEmailContext] = useState('');
  const [otpError, setOtpError] = useState<string | null>(null);
  const [resendCooldown, setResendCooldown] = useState(0);
  const otpInputRef = useRef<HTMLInputElement | null>(null);

  // Forgot password state
  const [resetEmail, setResetEmail] = useState('');
  const [resetEmailError, setResetEmailError] = useState<string | null>(null);
  const [newPassword, setNewPassword] = useState('');
  const [confirmNewPassword, setConfirmNewPassword] = useState('');
  const [showNewPassword, setShowNewPassword] = useState(false);
  const [newPasswordError, setNewPasswordError] = useState<string | null>(null);

  useEffect(() => {
    if (resendCooldown <= 0) return;
    const timer = window.setTimeout(
      () => setResendCooldown((prev) => Math.max(0, prev - 1)),
      1000
    );
    return () => window.clearTimeout(timer);
  }, [resendCooldown]);

  const switchMode = (nextMode: AuthScreenMode) => {
    handlers.clearMessages();
    setLoginErrors({});
    setRegErrors({});
    setOtpError(null);
    setResetEmailError(null);
    setNewPasswordError(null);
    setMode(nextMode);
  };

  const handleLoginSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    handlers.clearMessages();
    const validation = validateLoginForm(loginEmail, loginPassword);
    setLoginErrors(validation.errors);
    if (!validation.valid) return;

    const result = await handlers.submitLogin(loginEmail.trim(), loginPassword);
    if (result.ok && result.nextMode === 'verify-otp') {
      setOtpPurpose(result.otpPurpose ?? 'signin-mfa');
      setOtpEmailContext(loginEmail.trim());
      setOtpCode('');
      setMode('verify-otp');
    }
  };

  const handleRegisterSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    handlers.clearMessages();
    const payload: RegisterFormInput = {
      fullName: fullName.trim(),
      email: regEmail.trim(),
      countryCode,
      phone,
      password: regPassword,
      confirmPassword,
    };
    const validation = validateRegisterForm(payload);
    setRegErrors(validation.errors);
    if (!validation.valid) return;

    const result = await handlers.submitRegister(payload);
    if (result.ok && result.nextMode === 'verify-otp') {
      setOtpPurpose(result.otpPurpose ?? 'signup');
      setOtpEmailContext(payload.email);
      setOtpCode('');
      setResendCooldown(30);
      setMode('verify-otp');
    }
  };

  const handleOtpSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    handlers.clearMessages();
    if (otpCode.length < 6) {
      setOtpError('Digite os 6 dígitos do código enviado para seu email.');
      return;
    }
    setOtpError(null);
    const result = await handlers.submitOtp(otpCode, otpPurpose);
    if (result.ok && result.nextMode === 'reset-new-password') {
      setMode('reset-new-password');
    }
  };

  const handleResendOtp = async () => {
    if (resendCooldown > 0 || handlers.isSubmitting) return;
    const ok = await handlers.resendOtp(otpPurpose, otpEmailContext);
    if (ok) {
      setResendCooldown(30);
    }
  };

  const handleForgotSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    handlers.clearMessages();
    if (!isValidEmail(resetEmail)) {
      setResetEmailError('Informe um email válido cadastrado.');
      return;
    }
    setResetEmailError(null);
    const ok = await handlers.requestPasswordReset(resetEmail.trim());
    if (ok) {
      setOtpPurpose('reset-password');
      setOtpEmailContext(resetEmail.trim());
      setOtpCode('');
      setResendCooldown(30);
      setMode('verify-otp');
    }
  };

  const handleNewPasswordSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    handlers.clearMessages();
    if (newPassword.length < 8) {
      setNewPasswordError('A nova senha deve ter pelo menos 8 caracteres.');
      return;
    }
    if (newPassword !== confirmNewPassword) {
      setNewPasswordError('As senhas não coincidem.');
      return;
    }
    setNewPasswordError(null);
    await handlers.submitNewPassword(newPassword);
  };

  const phoneValid = isValidPhone(phone);

  const renderDesktopLeftRail = () => (
    <aside
      aria-label="Apresentação NextCut"
      className="hidden lg:flex lg:col-span-5 xl:col-span-5 flex-col justify-between p-10 xl:p-12 text-white relative overflow-hidden"
      style={{
        background:
          'radial-gradient(circle at 30% 25%, #1E3A9A 0%, #10165C 52%, #080B2E 100%)',
      }}
    >
      <div className="relative z-10 flex items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="w-11 h-11 rounded-xl bg-white/10 border border-white/15 flex items-center justify-center overflow-hidden">
            <Image
              src="/pwa-192x192.png"
              alt="NextCut"
              width={36}
              height={36}
              referrerPolicy="no-referrer"
              className="w-9 h-9 object-contain"
            />
          </div>
          <div>
            <span className="font-display text-xl font-bold tracking-tight">
              Next<span className="text-[#4AA3FF]">Cut</span>
            </span>
            <p className="text-[11px] text-[#B8C4E0]">
              Agendamento Inteligente
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={onReplayOnboarding}
          className="inline-flex items-center gap-1.5 h-9 px-3 rounded-lg bg-white/10 hover:bg-white/18 text-xs font-medium text-white/90 transition-colors cursor-pointer"
        >
          <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
          <span>Ver introdução</span>
        </button>
      </div>

      <div className="relative z-10 my-auto py-8 space-y-6">
        <div className="rounded-[24px] overflow-hidden border border-white/15 shadow-[0_24px_48px_rgba(4,7,32,0.45)] bg-[#296FC9] max-w-[380px]">
          <Image
            src="/assets/aistudio/login_barber_hero.png"
            alt="Barbeiro especialista NextCut"
            width={544}
            height={432}
            priority
            referrerPolicy="no-referrer"
            className="w-full aspect-[272/216] object-cover object-center"
          />
        </div>

        <div className="max-w-md">
          <h2 className="font-display text-[28px] xl:text-[32px] font-bold leading-[1.15] tracking-tight text-white text-balance">
            Sua barbearia favorita a um toque de distância.
          </h2>
          <p className="mt-3 text-sm leading-relaxed text-[#CBD5E1]">
            Acesse sua conta para gerenciar horários, escolher especialistas e
            acompanhar atendimentos em tempo real na web ou no aplicativo
            Android.
          </p>
        </div>

        <div className="grid grid-cols-2 gap-3 max-w-md pt-2">
          <div className="rounded-xl bg-white/8 border border-white/10 px-4 py-3">
            <p className="font-display text-lg font-bold text-white tabular-nums">
              4.8 / 5.0
            </p>
            <p className="text-xs text-[#CBD5E1]">Avaliação dos clientes</p>
          </div>
          <div className="rounded-xl bg-white/8 border border-white/10 px-4 py-3">
            <p className="font-display text-lg font-bold text-white">
              Web &amp; Android
            </p>
            <p className="text-xs text-[#CBD5E1]">Autenticação segura Clerk</p>
          </div>
        </div>
      </div>

      <div className="relative z-10 pt-5 border-t border-white/12 flex items-center justify-between gap-4">
        <div className="flex items-center gap-2 text-xs text-[#CBD5E1]">
          <ShieldCheck className="w-4 h-4 text-[#4AA3FF]" aria-hidden="true" />
          <span>Sessão protegida com verificação em email</span>
        </div>
        <PWAInstallButton variant="dark" compact />
      </div>
    </aside>
  );

  const renderFeedbackBanners = () => (
    <>
      {handlers.serverError && (
        <div
          role="alert"
          className="mt-4 rounded-[10px] border border-[#FECACA] bg-[#FEF2F2] px-3.5 py-2.5 text-xs font-medium text-[#B91C1C]"
        >
          {handlers.serverError}
        </div>
      )}
      {handlers.statusMessage && (
        <div
          role="status"
          className="mt-4 rounded-[10px] border border-[#BFDBFE] bg-[#EFF6FF] px-3.5 py-2.5 text-xs font-medium text-[#1E40AF]"
        >
          {handlers.statusMessage}
        </div>
      )}
    </>
  );

  return (
    <main className="min-h-[100dvh] w-full bg-white lg:bg-[#F5F7FA] lg:grid lg:grid-cols-12">
      {renderDesktopLeftRail()}

      <section
        aria-label="Autenticação NextCut"
        className="lg:col-span-7 xl:col-span-7 min-h-[100dvh] flex flex-col justify-between lg:justify-center lg:items-center lg:px-10 lg:py-8 bg-white lg:bg-[#F5F7FA]"
      >
        {/* LOGIN MODE */}
        {mode === 'login' && (
          <div className="w-full lg:max-w-[440px] lg:rounded-[26px] lg:bg-white lg:border lg:border-[#E5E7EB] lg:shadow-[0_14px_40px_rgba(15,23,42,0.06)] lg:overflow-hidden flex flex-col min-h-[100dvh] lg:min-h-0">
            {/* Mobile Hero Banner matching prototype 1:1 */}
            <div className="relative lg:hidden h-[250px] sm:h-[280px] w-full bg-[#296FC9] overflow-hidden shrink-0">
              <Image
                src="/assets/aistudio/login_barber_hero.png"
                alt="Barbeiro sorridente NextCut"
                fill
                priority
                sizes="(max-width: 1024px) 100vw, 440px"
                referrerPolicy="no-referrer"
                className="object-cover object-top"
              />
            </div>

            {/* White Rounded Bottom Sheet */}
            <div className="relative z-10 flex-1 bg-white rounded-t-[28px] -mt-7 lg:mt-0 lg:rounded-none px-6 pt-7 pb-8 lg:p-8 flex flex-col">
              <div>
                <h1 className="font-display text-[25px] font-bold tracking-[-0.015em] text-[#232B6B]">
                  Bem-Vindo de Volta
                </h1>
                <p className="mt-1.5 text-[13px] leading-[1.45] text-[#7D8597]">
                  Por favor, Logue usando seus dados para ter acesso aos nossos
                  serviços
                </p>

                {renderFeedbackBanners()}

                <form
                  onSubmit={handleLoginSubmit}
                  noValidate
                  className="mt-6 space-y-4"
                >
                  <div>
                    <label
                      htmlFor="login-email"
                      className="block text-[13px] font-medium text-[#1F2937] mb-1.5"
                    >
                      Email
                    </label>
                    <div
                      className={`h-12 rounded-[10px] border px-3.5 flex items-center gap-3 transition-colors ${
                        loginErrors.email
                          ? 'border-[#EF4444] bg-[#FEF2F2]/40'
                          : 'border-[#E2E8F0] focus-within:border-[#1E5AF2] focus-within:ring-2 focus-within:ring-[#1E5AF2]/15'
                      }`}
                    >
                      <Mail
                        className="w-[18px] h-[18px] text-[#2478E6] shrink-0"
                        aria-hidden="true"
                      />
                      <input
                        id="login-email"
                        type="email"
                        autoComplete="email"
                        value={loginEmail}
                        onChange={(e) => setLoginEmail(e.target.value)}
                        placeholder="Joesamanta@gmail.com"
                        className="w-full bg-transparent text-sm text-[#111827] placeholder:text-[#9CA3AF] outline-none"
                      />
                    </div>
                    {loginErrors.email && (
                      <p className="mt-1 text-xs text-[#DC2626]">
                        {loginErrors.email}
                      </p>
                    )}
                  </div>

                  <div>
                    <label
                      htmlFor="login-password"
                      className="block text-[13px] font-medium text-[#1F2937] mb-1.5"
                    >
                      Senha
                    </label>
                    <div
                      className={`h-12 rounded-[10px] border px-3.5 flex items-center gap-3 transition-colors ${
                        loginErrors.password
                          ? 'border-[#EF4444] bg-[#FEF2F2]/40'
                          : 'border-[#E2E8F0] focus-within:border-[#1E5AF2] focus-within:ring-2 focus-within:ring-[#1E5AF2]/15'
                      }`}
                    >
                      <KeyRound
                        className="w-[18px] h-[18px] text-[#2478E6] shrink-0"
                        aria-hidden="true"
                      />
                      <input
                        id="login-password"
                        type={showLoginPassword ? 'text' : 'password'}
                        autoComplete="current-password"
                        value={loginPassword}
                        onChange={(e) => setLoginPassword(e.target.value)}
                        placeholder="••••••••"
                        className="w-full bg-transparent text-sm text-[#111827] placeholder:text-[#9CA3AF] outline-none"
                      />
                      <button
                        type="button"
                        onClick={() => setShowLoginPassword((p) => !p)}
                        aria-label={
                          showLoginPassword ? 'Ocultar senha' : 'Mostrar senha'
                        }
                        className="p-1 text-[#9CA3AF] hover:text-[#4B5563] cursor-pointer"
                      >
                        {showLoginPassword ? (
                          <Eye className="w-4 h-4" aria-hidden="true" />
                        ) : (
                          <EyeOff className="w-4 h-4" aria-hidden="true" />
                        )}
                      </button>
                    </div>
                    {loginErrors.password && (
                      <p className="mt-1 text-xs text-[#DC2626]">
                        {loginErrors.password}
                      </p>
                    )}
                  </div>

                  <div className="flex justify-end">
                    <button
                      type="button"
                      onClick={() => {
                        setResetEmail(loginEmail);
                        switchMode('forgot-password');
                      }}
                      className="text-[12.5px] font-semibold text-[#1E5AF2] hover:underline cursor-pointer"
                    >
                      Forgot password?
                    </button>
                  </div>

                  <button
                    type="submit"
                    disabled={handlers.isSubmitting}
                    className="w-full h-12 rounded-[10px] font-display font-semibold text-[15px] text-white shadow-[0_6px_18px_rgba(27,71,168,0.28)] hover:brightness-110 active:scale-[0.99] transition-all cursor-pointer disabled:opacity-60"
                    style={{
                      background:
                        'linear-gradient(180deg, #2D8AF8 0%, #1B47A8 100%)',
                    }}
                  >
                    {handlers.isSubmitting ? 'Entrando...' : 'Login'}
                  </button>
                </form>

                <p className="mt-6 text-center text-[13px] text-[#6B7280]">
                  Não possui uma conta?{' '}
                  <button
                    type="button"
                    onClick={() => switchMode('register')}
                    className="font-semibold text-[#1E5AF2] hover:underline cursor-pointer"
                  >
                    Registre-se
                  </button>
                </p>
              </div>

              <div className="lg:hidden mt-7 flex items-center justify-center">
                <button
                  type="button"
                  onClick={onReplayOnboarding}
                  className="inline-flex items-center gap-1.5 text-xs font-medium text-[#7D8597] hover:text-[#1E5AF2] cursor-pointer"
                >
                  <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>Ver telas de introdução</span>
                </button>
              </div>
            </div>
          </div>
        )}

        {/* REGISTER MODE */}
        {mode === 'register' && (
          <div className="w-full lg:max-w-[440px] lg:rounded-[26px] lg:bg-white lg:border lg:border-[#E5E7EB] lg:shadow-[0_14px_40px_rgba(15,23,42,0.06)] px-6 pt-8 pb-8 lg:p-8 flex flex-col justify-between min-h-[100dvh] lg:min-h-0">
            <div>
              <h1 className="font-display text-[25px] font-bold tracking-[-0.015em] text-[#232B6B]">
                Registre-se aqui
              </h1>
              <p className="mt-1.5 text-[13px] leading-[1.45] text-[#7D8597]">
                Se registre com seus dados para ter sua conta criada no
                aplicativo.
              </p>

              {renderFeedbackBanners()}

              <form
                onSubmit={handleRegisterSubmit}
                noValidate
                className="mt-5 space-y-3.5"
              >
                <div>
                  <label
                    htmlFor="register-name"
                    className="block text-[13px] font-medium text-[#1F2937] mb-1.5"
                  >
                    Nome
                  </label>
                  <div
                    className={`h-12 rounded-[10px] border px-3.5 flex items-center gap-3 transition-colors ${
                      regErrors.fullName
                        ? 'border-[#EF4444]'
                        : 'border-[#E2E8F0] focus-within:border-[#1E5AF2] focus-within:ring-2 focus-within:ring-[#1E5AF2]/15'
                    }`}
                  >
                    <User
                      className="w-[18px] h-[18px] text-[#2478E6] shrink-0"
                      aria-hidden="true"
                    />
                    <input
                      id="register-name"
                      type="text"
                      autoComplete="name"
                      value={fullName}
                      onChange={(e) => setFullName(e.target.value)}
                      placeholder="João Ryan"
                      className="w-full bg-transparent text-sm text-[#111827] placeholder:text-[#9CA3AF] outline-none"
                    />
                  </div>
                  {regErrors.fullName && (
                    <p className="mt-1 text-xs text-[#DC2626]">
                      {regErrors.fullName}
                    </p>
                  )}
                </div>

                <div>
                  <label
                    htmlFor="register-email"
                    className="block text-[13px] font-medium text-[#1F2937] mb-1.5"
                  >
                    Email
                  </label>
                  <div
                    className={`h-12 rounded-[10px] border px-3.5 flex items-center gap-3 transition-colors ${
                      regErrors.email
                        ? 'border-[#EF4444]'
                        : 'border-[#E2E8F0] focus-within:border-[#1E5AF2] focus-within:ring-2 focus-within:ring-[#1E5AF2]/15'
                    }`}
                  >
                    <Mail
                      className="w-[18px] h-[18px] text-[#2478E6] shrink-0"
                      aria-hidden="true"
                    />
                    <input
                      id="register-email"
                      type="email"
                      autoComplete="email"
                      value={regEmail}
                      onChange={(e) => setRegEmail(e.target.value)}
                      placeholder="Joesamanta@gmail.com"
                      className="w-full bg-transparent text-sm text-[#111827] placeholder:text-[#9CA3AF] outline-none"
                    />
                  </div>
                  {regErrors.email && (
                    <p className="mt-1 text-xs text-[#DC2626]">
                      {regErrors.email}
                    </p>
                  )}
                </div>

                <div>
                  <label
                    htmlFor="register-phone"
                    className="block text-[13px] font-medium text-[#1F2937] mb-1.5"
                  >
                    Telefone
                  </label>
                  <div
                    className={`h-12 rounded-[10px] border flex items-center overflow-hidden transition-colors ${
                      regErrors.phone
                        ? 'border-[#EF4444]'
                        : 'border-[#E2E8F0] focus-within:border-[#1E5AF2] focus-within:ring-2 focus-within:ring-[#1E5AF2]/15'
                    }`}
                  >
                    <div className="relative h-full bg-[#F8FAFC] border-r border-[#E2E8F0] flex items-center shrink-0">
                      <select
                        aria-label="Código do país"
                        value={countryCode}
                        onChange={(e) => setCountryCode(e.target.value)}
                        className="appearance-none bg-transparent pl-3 pr-6 h-full text-xs font-medium text-[#475569] outline-none cursor-pointer tabular-nums"
                      >
                        <option value="+55">+55</option>
                        <option value="+351">+351</option>
                        <option value="+1">+1</option>
                      </select>
                      <ChevronDown
                        className="w-3.5 h-3.5 text-[#64748B] pointer-events-none absolute right-2"
                        aria-hidden="true"
                      />
                    </div>

                    <input
                      id="register-phone"
                      type="tel"
                      inputMode="tel"
                      autoComplete="tel-national"
                      value={phone}
                      onChange={(e) =>
                        setPhone(formatPhoneDisplay(e.target.value))
                      }
                      placeholder="99999-9999"
                      className="flex-1 min-w-0 bg-transparent px-3 text-sm text-[#111827] placeholder:text-[#9CA3AF] outline-none tabular-nums"
                    />

                    <span
                      aria-hidden="true"
                      className={`mr-3 w-5 h-5 rounded-full flex items-center justify-center shrink-0 transition-colors ${
                        phoneValid
                          ? 'bg-[#10B981] text-white'
                          : 'bg-[#CBD5E1] text-white'
                      }`}
                    >
                      <Check className="w-3 h-3 stroke-[3]" />
                    </span>
                  </div>
                  {regErrors.phone && (
                    <p className="mt-1 text-xs text-[#DC2626]">
                      {regErrors.phone}
                    </p>
                  )}
                </div>

                <div>
                  <label
                    htmlFor="register-password"
                    className="block text-[13px] font-medium text-[#1F2937] mb-1.5"
                  >
                    Crie uma senha
                  </label>
                  <div
                    className={`h-12 rounded-[10px] border px-3.5 flex items-center gap-3 transition-colors ${
                      regErrors.password
                        ? 'border-[#EF4444]'
                        : 'border-[#E2E8F0] focus-within:border-[#1E5AF2] focus-within:ring-2 focus-within:ring-[#1E5AF2]/15'
                    }`}
                  >
                    <KeyRound
                      className="w-[18px] h-[18px] text-[#2478E6] shrink-0"
                      aria-hidden="true"
                    />
                    <input
                      id="register-password"
                      type={showRegPassword ? 'text' : 'password'}
                      autoComplete="new-password"
                      value={regPassword}
                      onChange={(e) => setRegPassword(e.target.value)}
                      placeholder="••••••••"
                      className="w-full bg-transparent text-sm text-[#111827] placeholder:text-[#9CA3AF] outline-none"
                    />
                    <button
                      type="button"
                      onClick={() => setShowRegPassword((p) => !p)}
                      aria-label={
                        showRegPassword ? 'Ocultar senha' : 'Mostrar senha'
                      }
                      className="p-1 text-[#9CA3AF] hover:text-[#4B5563] cursor-pointer"
                    >
                      {showRegPassword ? (
                        <Eye className="w-4 h-4" aria-hidden="true" />
                      ) : (
                        <EyeOff className="w-4 h-4" aria-hidden="true" />
                      )}
                    </button>
                  </div>
                  {regErrors.password && (
                    <p className="mt-1 text-xs text-[#DC2626]">
                      {regErrors.password}
                    </p>
                  )}
                </div>

                <div>
                  <label
                    htmlFor="register-confirm-password"
                    className="block text-[13px] font-medium text-[#1F2937] mb-1.5"
                  >
                    Repita a senha
                  </label>
                  <div
                    className={`h-12 rounded-[10px] border px-3.5 flex items-center gap-3 transition-colors ${
                      regErrors.confirmPassword
                        ? 'border-[#EF4444]'
                        : 'border-[#E2E8F0] focus-within:border-[#1E5AF2] focus-within:ring-2 focus-within:ring-[#1E5AF2]/15'
                    }`}
                  >
                    <KeyRound
                      className="w-[18px] h-[18px] text-[#2478E6] shrink-0"
                      aria-hidden="true"
                    />
                    <input
                      id="register-confirm-password"
                      type={showConfirmPassword ? 'text' : 'password'}
                      autoComplete="new-password"
                      value={confirmPassword}
                      onChange={(e) => setConfirmPassword(e.target.value)}
                      placeholder="••••••••"
                      className="w-full bg-transparent text-sm text-[#111827] placeholder:text-[#9CA3AF] outline-none"
                    />
                    <button
                      type="button"
                      onClick={() => setShowConfirmPassword((p) => !p)}
                      aria-label={
                        showConfirmPassword
                          ? 'Ocultar confirmação de senha'
                          : 'Mostrar confirmação de senha'
                      }
                      className="p-1 text-[#9CA3AF] hover:text-[#4B5563] cursor-pointer"
                    >
                      {showConfirmPassword ? (
                        <Eye className="w-4 h-4" aria-hidden="true" />
                      ) : (
                        <EyeOff className="w-4 h-4" aria-hidden="true" />
                      )}
                    </button>
                  </div>
                  {regErrors.confirmPassword && (
                    <p className="mt-1 text-xs text-[#DC2626]">
                      {regErrors.confirmPassword}
                    </p>
                  )}
                </div>

                <button
                  type="submit"
                  disabled={handlers.isSubmitting}
                  className="mt-2 w-full h-12 rounded-[10px] font-display font-semibold text-[15px] text-white shadow-[0_6px_18px_rgba(27,71,168,0.28)] hover:brightness-110 active:scale-[0.99] transition-all cursor-pointer disabled:opacity-60"
                  style={{
                    background:
                      'linear-gradient(180deg, #2D8AF8 0%, #1B47A8 100%)',
                  }}
                >
                  {handlers.isSubmitting ? 'Registrando...' : 'Registrar'}
                </button>
              </form>

              <p className="mt-5 text-center text-[13px] text-[#6B7280]">
                Já possui uma Conta?{' '}
                <button
                  type="button"
                  onClick={() => switchMode('login')}
                  className="font-semibold text-[#1E5AF2] hover:underline cursor-pointer"
                >
                  Entrar
                </button>
              </p>
            </div>
          </div>
        )}

        {/* OTP AUTHENTICATION MODE */}
        {mode === 'verify-otp' && (
          <div className="w-full lg:max-w-[440px] lg:rounded-[26px] lg:bg-white lg:border lg:border-[#E5E7EB] lg:shadow-[0_14px_40px_rgba(15,23,42,0.06)] flex flex-col justify-between min-h-[100dvh] lg:min-h-0 overflow-hidden">
            <div className="px-6 pt-6 pb-8 lg:p-8 flex-1 flex flex-col justify-center">
              <button
                type="button"
                onClick={() =>
                  switchMode(otpPurpose === 'signup' ? 'register' : 'login')
                }
                aria-label="Voltar"
                className="w-10 h-10 -ml-2 mb-4 rounded-xl flex items-center justify-center text-[#232B6B] hover:bg-[#F3F4F6] cursor-pointer"
              >
                <ArrowLeft className="w-5 h-5" aria-hidden="true" />
              </button>

              <h1 className="font-display text-[25px] font-bold tracking-[-0.015em] text-[#232B6B]">
                Autenticação
              </h1>
              <p className="mt-1.5 text-[13px] leading-[1.45] text-[#7D8597]">
                Use o código de autenticação que enviaremos para seu email
                {otpEmailContext ? ` (${otpEmailContext})` : ''}.
              </p>

              {renderFeedbackBanners()}
              {otpError && (
                <div
                  role="alert"
                  className="mt-3 rounded-[10px] border border-[#FECACA] bg-[#FEF2F2] px-3.5 py-2 text-xs font-medium text-[#B91C1C]"
                >
                  {otpError}
                </div>
              )}

              <form onSubmit={handleOtpSubmit} className="mt-5">
                {/* Interactive 6-digit OTP Boxes backed by accessible input */}
                <div
                  onClick={() => otpInputRef.current?.focus()}
                  className="relative grid grid-cols-6 gap-2 sm:gap-2.5 max-w-[340px] mx-auto cursor-text"
                >
                  <input
                    ref={otpInputRef}
                    type="text"
                    inputMode="numeric"
                    autoComplete="one-time-code"
                    aria-label="Código de autenticação de 6 dígitos"
                    maxLength={6}
                    value={otpCode}
                    onChange={(e) => {
                      setOtpError(null);
                      setOtpCode(extractDigits(e.target.value).slice(0, 6));
                    }}
                    className="sr-only"
                  />
                  {Array.from({ length: 6 }).map((_, idx) => {
                    const digit = otpCode[idx] ?? '';
                    const isActive =
                      idx === Math.min(otpCode.length, 5) &&
                      otpCode.length < 6;
                    return (
                      <div
                        key={idx}
                        aria-hidden="true"
                        className={`h-13 sm:h-14 rounded-[12px] border flex items-center justify-center font-display text-lg font-bold tabular-nums transition-all ${
                          isActive
                            ? 'border-[1.5px] border-[#232B6B] bg-[#F8FAFF] text-[#232B6B] shadow-[0_0_0_3px_rgba(35,43,107,0.08)]'
                            : digit
                              ? 'border-[#CBD5E1] bg-white text-[#111827]'
                              : 'border-[#E2E8F0] bg-white text-[#9CA3AF]'
                        }`}
                      >
                        {digit || (isActive ? '|' : '')}
                      </div>
                    );
                  })}
                </div>

                {/* Desktop hint input fallback for fast typing */}
                <div className="mt-4 hidden lg:block">
                  <label htmlFor="desktop-otp-input" className="sr-only">
                    Digite o código de 6 dígitos
                  </label>
                  <input
                    id="desktop-otp-input"
                    type="text"
                    inputMode="numeric"
                    maxLength={6}
                    value={otpCode}
                    onChange={(e) => {
                      setOtpError(null);
                      setOtpCode(extractDigits(e.target.value).slice(0, 6));
                    }}
                    placeholder="Digite ou cole o código de 6 dígitos"
                    className="w-full h-10 rounded-[10px] border border-[#E2E8F0] px-3 text-center text-sm tracking-widest text-[#111827] placeholder:tracking-normal placeholder:text-xs placeholder:text-[#9CA3AF] outline-none focus:border-[#1E5AF2]"
                  />
                </div>

                <button
                  type="submit"
                  disabled={handlers.isSubmitting}
                  className="mt-6 w-full h-12 rounded-[10px] font-display font-semibold text-[15px] text-white shadow-[0_6px_18px_rgba(27,71,168,0.28)] hover:brightness-110 active:scale-[0.99] transition-all cursor-pointer disabled:opacity-60"
                  style={{
                    background:
                      'linear-gradient(180deg, #2D8AF8 0%, #1B47A8 100%)',
                  }}
                >
                  {handlers.isSubmitting ? 'Verificando...' : 'Enviar'}
                </button>
              </form>

              <div className="mt-5 text-center">
                <button
                  type="button"
                  onClick={handleResendOtp}
                  disabled={resendCooldown > 0 || handlers.isSubmitting}
                  className="text-[13px] font-semibold text-[#1E5AF2] hover:underline disabled:text-[#9CA3AF] disabled:no-underline cursor-pointer tabular-nums"
                >
                  {resendCooldown > 0
                    ? `Reenviar código em ${resendCooldown}s`
                    : 'Não recebeu o código?'}
                </button>
              </div>
            </div>

            {/* Functional Charcoal Numeric Keypad on Mobile matching prototype */}
            <div
              aria-label="Teclado numérico de verificação"
              className="lg:hidden bg-[#2C2D30] px-2 pt-2.5 pb-6 grid grid-cols-3 gap-1.5 select-none"
            >
              {KEYPAD_KEYS.map((item) => (
                <button
                  key={item.digit}
                  type="button"
                  onClick={() => {
                    setOtpError(null);
                    setOtpCode((prev) =>
                      applyOtpKeypadInput(prev, item.digit, 6)
                    );
                  }}
                  className="h-12 rounded-[6px] bg-[#52545A] hover:bg-[#61646B] active:bg-[#72757E] text-white flex flex-col items-center justify-center leading-none transition-colors cursor-pointer"
                >
                  <span className="text-[19px] font-medium tabular-nums">
                    {item.digit}
                  </span>
                  {item.letters && (
                    <span className="text-[9px] font-semibold tracking-[0.14em] text-white/80 mt-0.5">
                      {item.letters}
                    </span>
                  )}
                </button>
              ))}

              <div aria-hidden="true" />

              <button
                type="button"
                onClick={() => {
                  setOtpError(null);
                  setOtpCode((prev) => applyOtpKeypadInput(prev, '0', 6));
                }}
                className="h-12 rounded-[6px] bg-[#52545A] hover:bg-[#61646B] active:bg-[#72757E] text-white flex items-center justify-center text-[19px] font-medium tabular-nums transition-colors cursor-pointer"
              >
                0
              </button>

              <button
                type="button"
                aria-label="Apagar último dígito"
                onClick={() => {
                  setOtpError(null);
                  setOtpCode((prev) =>
                    applyOtpKeypadInput(prev, 'backspace', 6)
                  );
                }}
                className="h-12 rounded-[6px] bg-transparent hover:bg-white/10 active:bg-white/20 text-white flex items-center justify-center transition-colors cursor-pointer"
              >
                <Delete className="w-5 h-5" aria-hidden="true" />
              </button>
            </div>
          </div>
        )}

        {/* FORGOT PASSWORD MODE */}
        {mode === 'forgot-password' && (
          <div className="w-full lg:max-w-[440px] lg:rounded-[26px] lg:bg-white lg:border lg:border-[#E5E7EB] lg:shadow-[0_14px_40px_rgba(15,23,42,0.06)] px-6 pt-8 pb-8 lg:p-8 min-h-[100dvh] lg:min-h-0">
            <button
              type="button"
              onClick={() => switchMode('login')}
              aria-label="Voltar para login"
              className="w-10 h-10 -ml-2 mb-4 rounded-xl flex items-center justify-center text-[#232B6B] hover:bg-[#F3F4F6] cursor-pointer"
            >
              <ArrowLeft className="w-5 h-5" aria-hidden="true" />
            </button>

            <h1 className="font-display text-[25px] font-bold tracking-[-0.015em] text-[#232B6B]">
              Recuperar Senha
            </h1>
            <p className="mt-1.5 text-[13px] leading-[1.45] text-[#7D8597]">
              Informe seu email cadastrado para enviarmos um código de
              redefinição de senha.
            </p>

            {renderFeedbackBanners()}

            <form onSubmit={handleForgotSubmit} noValidate className="mt-6 space-y-4">
              <div>
                <label
                  htmlFor="forgot-email"
                  className="block text-[13px] font-medium text-[#1F2937] mb-1.5"
                >
                  Email
                </label>
                <div className="h-12 rounded-[10px] border border-[#E2E8F0] px-3.5 flex items-center gap-3 focus-within:border-[#1E5AF2] focus-within:ring-2 focus-within:ring-[#1E5AF2]/15">
                  <Mail
                    className="w-[18px] h-[18px] text-[#2478E6] shrink-0"
                    aria-hidden="true"
                  />
                  <input
                    id="forgot-email"
                    type="email"
                    value={resetEmail}
                    onChange={(e) => setResetEmail(e.target.value)}
                    placeholder="Joesamanta@gmail.com"
                    className="w-full bg-transparent text-sm text-[#111827] placeholder:text-[#9CA3AF] outline-none"
                  />
                </div>
                {resetEmailError && (
                  <p className="mt-1 text-xs text-[#DC2626]">
                    {resetEmailError}
                  </p>
                )}
              </div>

              <button
                type="submit"
                disabled={handlers.isSubmitting}
                className="w-full h-12 rounded-[10px] font-display font-semibold text-[15px] text-white shadow-[0_6px_18px_rgba(27,71,168,0.28)] hover:brightness-110 active:scale-[0.99] transition-all cursor-pointer disabled:opacity-60"
                style={{
                  background:
                    'linear-gradient(180deg, #2D8AF8 0%, #1B47A8 100%)',
                }}
              >
                {handlers.isSubmitting ? 'Enviando...' : 'Enviar código'}
              </button>
            </form>
          </div>
        )}

        {/* RESET NEW PASSWORD MODE */}
        {mode === 'reset-new-password' && (
          <div className="w-full lg:max-w-[440px] lg:rounded-[26px] lg:bg-white lg:border lg:border-[#E5E7EB] lg:shadow-[0_14px_40px_rgba(15,23,42,0.06)] px-6 pt-8 pb-8 lg:p-8 min-h-[100dvh] lg:min-h-0">
            <h1 className="font-display text-[25px] font-bold tracking-[-0.015em] text-[#232B6B]">
              Nova Senha
            </h1>
            <p className="mt-1.5 text-[13px] leading-[1.45] text-[#7D8597]">
              Código verificado. Defina uma nova senha segura para acessar sua
              conta NextCut.
            </p>

            {renderFeedbackBanners()}

            <form
              onSubmit={handleNewPasswordSubmit}
              noValidate
              className="mt-6 space-y-4"
            >
              <div>
                <label
                  htmlFor="new-password"
                  className="block text-[13px] font-medium text-[#1F2937] mb-1.5"
                >
                  Nova senha
                </label>
                <div className="h-12 rounded-[10px] border border-[#E2E8F0] px-3.5 flex items-center gap-3 focus-within:border-[#1E5AF2]">
                  <KeyRound
                    className="w-[18px] h-[18px] text-[#2478E6] shrink-0"
                    aria-hidden="true"
                  />
                  <input
                    id="new-password"
                    type={showNewPassword ? 'text' : 'password'}
                    value={newPassword}
                    onChange={(e) => setNewPassword(e.target.value)}
                    placeholder="••••••••"
                    className="w-full bg-transparent text-sm text-[#111827] outline-none"
                  />
                  <button
                    type="button"
                    onClick={() => setShowNewPassword((p) => !p)}
                    aria-label={
                      showNewPassword ? 'Ocultar senha' : 'Mostrar senha'
                    }
                    className="p-1 text-[#9CA3AF] hover:text-[#4B5563] cursor-pointer"
                  >
                    {showNewPassword ? (
                      <Eye className="w-4 h-4" aria-hidden="true" />
                    ) : (
                      <EyeOff className="w-4 h-4" aria-hidden="true" />
                    )}
                  </button>
                </div>
              </div>

              <div>
                <label
                  htmlFor="confirm-new-password"
                  className="block text-[13px] font-medium text-[#1F2937] mb-1.5"
                >
                  Confirmar nova senha
                </label>
                <div className="h-12 rounded-[10px] border border-[#E2E8F0] px-3.5 flex items-center gap-3 focus-within:border-[#1E5AF2]">
                  <KeyRound
                    className="w-[18px] h-[18px] text-[#2478E6] shrink-0"
                    aria-hidden="true"
                  />
                  <input
                    id="confirm-new-password"
                    type={showNewPassword ? 'text' : 'password'}
                    value={confirmNewPassword}
                    onChange={(e) => setConfirmNewPassword(e.target.value)}
                    placeholder="••••••••"
                    className="w-full bg-transparent text-sm text-[#111827] outline-none"
                  />
                </div>
              </div>

              {newPasswordError && (
                <p className="text-xs text-[#DC2626]">{newPasswordError}</p>
              )}

              <button
                type="submit"
                disabled={handlers.isSubmitting}
                className="w-full h-12 rounded-[10px] font-display font-semibold text-[15px] text-white shadow-[0_6px_18px_rgba(27,71,168,0.28)] hover:brightness-110 transition-all cursor-pointer disabled:opacity-60"
                style={{
                  background:
                    'linear-gradient(180deg, #2D8AF8 0%, #1B47A8 100%)',
                }}
              >
                {handlers.isSubmitting ? 'Salvando...' : 'Salvar nova senha'}
              </button>
            </form>
          </div>
        )}
      </section>
    </main>
  );
}
