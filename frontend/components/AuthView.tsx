'use client';

import { useState } from 'react';
import Image from 'next/image';
import {
  ArrowLeft,
  Check,
  ChevronDown,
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
  RegisterFormInput,
  formatPhoneDisplay,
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
  submitLogin: (email: string, password: string) => Promise<boolean>;
  submitRegister: (input: RegisterFormInput) => Promise<boolean>;
}

interface AuthViewProps {
  initialMode?: AuthScreenMode;
  handlers: AuthHandlers;
  onReplayOnboarding: () => void;
}

export default function AuthView({
  initialMode = 'login',
  handlers,
  onReplayOnboarding,
}: AuthViewProps) {
  const [mode, setMode] = useState<AuthScreenMode>(initialMode);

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

  const switchMode = (nextMode: AuthScreenMode) => {
    handlers.clearMessages();
    setLoginErrors({});
    setRegErrors({});
    setMode(nextMode);
  };

  const handleLoginSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    handlers.clearMessages();
    const validation = validateLoginForm(loginEmail, loginPassword);
    setLoginErrors(validation.errors);
    if (!validation.valid) return;

    await handlers.submitLogin(loginEmail.trim(), loginPassword);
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

    await handlers.submitRegister(payload);
  };

  const phoneValid = isValidPhone(phone);

  const renderDesktopLeftRail = () => (
    <aside
      aria-label="Apresentação NextCut"
      className="hidden lg:flex lg:col-span-1 min-h-[100dvh] flex-col justify-between p-10 xl:p-14 text-white relative overflow-hidden"
    >
      {/* Background cinematic photograph covering the full left half */}
      <Image
        src="/assets/aistudio/iniciologin_6a8d4a97.jpg"
        alt="Corte de cabelo e barbearia profissional NextCut"
        fill
        priority
        sizes="50vw"
        referrerPolicy="no-referrer"
        className="object-cover object-center scale-[1.02]"
      />

      {/* Cinematic dark gradient overlay for optimal contrast and warmth */}
      <div
        className="absolute inset-0 z-[1]"
        style={{
          background:
            'linear-gradient(180deg, rgba(8, 12, 32, 0.76) 0%, rgba(8, 12, 32, 0.44) 38%, rgba(8, 12, 32, 0.90) 100%)',
        }}
      />

      <div className="relative z-10 flex items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="w-12 h-12 flex items-center justify-center shrink-0">
            <Image
              src="/assets/aistudio/logonextcut_3d470926.png"
              alt="NextCut"
              width={48}
              height={48}
              priority
              referrerPolicy="no-referrer"
              className="w-12 h-12 object-contain drop-shadow-md"
            />
          </div>
          <div>
            <span className="font-display text-2xl font-bold tracking-tight text-white block leading-none">
              Next<span className="text-[#3B95FF]">Cut</span>
            </span>
            <p className="text-xs text-white/80 font-medium tracking-wide mt-1">
              Agendamento Inteligente
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={onReplayOnboarding}
          className="inline-flex items-center gap-1.5 h-9 px-3 rounded-lg bg-black/35 hover:bg-black/55 border border-white/20 text-xs font-medium text-white transition-colors cursor-pointer backdrop-blur-xs"
        >
          <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
          <span>Ver introdução</span>
        </button>
      </div>

      <div className="relative z-10 my-auto py-10 max-w-lg space-y-6">
        <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-white/12 border border-white/20 text-xs font-semibold text-white/95 backdrop-blur-xs">
          <span className="w-2 h-2 rounded-full bg-[#3B95FF] animate-pulse" />
          <span>Experiência Premium de Barbearia</span>
        </div>

        <h2 className="font-display text-[34px] xl:text-[42px] font-bold leading-[1.12] tracking-tight text-white text-balance drop-shadow-sm">
          Sua barbearia favorita a um toque de distância.
        </h2>

        <p className="text-[15px] leading-relaxed text-white/90 max-w-md drop-shadow-xs">
          Acesse sua conta para agendar com os melhores profissionais, escolher serviços exclusivos e acompanhar atendimentos em tempo real.
        </p>

        <div className="grid grid-cols-2 gap-3 max-w-md pt-2">
          <div className="rounded-2xl bg-black/40 border border-white/15 px-4 py-3.5 backdrop-blur-sm">
            <p className="font-display text-2xl font-bold text-white tabular-nums">
              4.9 ★
            </p>
            <p className="text-xs text-white/80 mt-0.5">Avaliação dos clientes</p>
          </div>
          <div className="rounded-2xl bg-black/40 border border-white/15 px-4 py-3.5 backdrop-blur-sm">
            <p className="font-display text-2xl font-bold text-[#3B95FF]">
              100%
            </p>
            <p className="text-xs text-white/80 mt-0.5">Pontualidade &amp; Estilo</p>
          </div>
        </div>
      </div>

      <div className="relative z-10 pt-5 border-t border-white/15 flex items-center justify-between gap-4">
        <div className="flex items-center gap-2 text-xs text-white/85">
          <ShieldCheck className="w-4 h-4 text-[#3B95FF]" aria-hidden="true" />
          <span>Acesso direto, protegido e sem complicações</span>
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
    <main className="min-h-[100dvh] w-full bg-white lg:bg-[#F5F7FA] lg:grid lg:grid-cols-2">
      {renderDesktopLeftRail()}

      <section
        aria-label="Autenticação NextCut"
        className="lg:col-span-1 min-h-[100dvh] flex flex-col justify-between lg:justify-center lg:items-center lg:px-12 lg:py-10 bg-white lg:bg-[#F5F7FA]"
      >
        {/* LOGIN MODE */}
        {mode === 'login' && (
          <div className="w-full lg:max-w-[460px] lg:rounded-[26px] lg:bg-white lg:border lg:border-[#E5E7EB] lg:shadow-[0_14px_40px_rgba(15,23,42,0.06)] lg:overflow-hidden flex flex-col min-h-[100dvh] lg:min-h-0">
            <div className="relative lg:hidden h-[240px] sm:h-[270px] w-full bg-[#080C20] overflow-hidden shrink-0">
              <Image
                src="/assets/aistudio/iniciologin_6a8d4a97.jpg"
                alt="Barbearia NextCut"
                fill
                priority
                sizes="100vw"
                referrerPolicy="no-referrer"
                className="object-cover object-center"
              />
              <div
                className="absolute inset-0"
                style={{
                  background:
                    'linear-gradient(180deg, rgba(8,12,32,0.65) 0%, rgba(8,12,32,0.25) 45%, rgba(8,12,32,0.85) 100%)',
                }}
              />
              <div className="absolute top-4 left-4 z-10 flex items-center gap-2.5">
                <Image
                  src="/assets/aistudio/logonextcut_3d470926.png"
                  alt="NextCut"
                  width={36}
                  height={36}
                  priority
                  referrerPolicy="no-referrer"
                  className="w-9 h-9 object-contain drop-shadow-md"
                />
                <span className="font-display text-lg font-bold text-white drop-shadow-sm">
                  Next<span className="text-[#3B95FF]">Cut</span>
                </span>
              </div>
            </div>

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
                      onClick={() => switchMode('forgot-password')}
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
          <div className="w-full lg:max-w-[460px] lg:rounded-[26px] lg:bg-white lg:border lg:border-[#E5E7EB] lg:shadow-[0_14px_40px_rgba(15,23,42,0.06)] px-6 pt-7 pb-8 lg:p-8 flex flex-col justify-between min-h-[100dvh] lg:min-h-0">
            <div>
              <div className="lg:hidden flex items-center gap-2.5 mb-5">
                <Image
                  src="/assets/aistudio/logonextcut_3d470926.png"
                  alt="NextCut"
                  width={34}
                  height={34}
                  priority
                  referrerPolicy="no-referrer"
                  className="w-8.5 h-8.5 object-contain"
                />
                <span className="font-display text-lg font-bold text-[#10165C]">
                  Next<span className="text-[#1E5AF2]">Cut</span>
                </span>
              </div>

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

        {/* FORGOT PASSWORD HELP MODE (NO EMAIL CODE REQUIRED) */}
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
              Recuperar Acesso
            </h1>
            <p className="mt-2 text-[13px] leading-[1.55] text-[#7D8597]">
              Desativamos a verificação por código no email. Se esqueceu sua
              senha, você pode criar um novo cadastro ou falar diretamente com a
              recepção da Barbearia NextCut para atualizar seu acesso.
            </p>

            <div className="mt-6 space-y-3">
              <button
                type="button"
                onClick={() => switchMode('register')}
                className="w-full h-12 rounded-[10px] font-display font-semibold text-[15px] text-white shadow-[0_6px_18px_rgba(27,71,168,0.28)] hover:brightness-110 transition-all cursor-pointer"
                style={{
                  background:
                    'linear-gradient(180deg, #2D8AF8 0%, #1B47A8 100%)',
                }}
              >
                Criar nova conta
              </button>

              <button
                type="button"
                onClick={() => switchMode('login')}
                className="w-full h-12 rounded-[10px] border border-[#E2E8F0] font-display font-semibold text-[14px] text-[#232B6B] hover:bg-[#F8FAFC] transition-colors cursor-pointer"
              >
                Voltar para o Login
              </button>
            </div>
          </div>
        )}
      </section>
    </main>
  );
}
