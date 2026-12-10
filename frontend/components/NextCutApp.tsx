'use client';

import { useEffect, useState } from 'react';
import Image from 'next/image';
import { MotionConfig } from 'motion/react';
import {
  BarChart3,
  Calendar,
  CalendarCheck,
  Home,
  LayoutDashboard,
  LogOut,
  Map,
  MapPin,
  MessageSquare,
  Pin,
  Scissors,
  Smartphone,
  Store,
  Tag,
  User,
  Users,
  Wallet,
  X,
} from 'lucide-react';
import { AuthScreenMode, AuthSessionProfile } from '@/lib/auth';
import type { ProfileUpdateInput } from '@/lib/profile';
import { AppTab, AppointmentStatus } from '@/lib/booking';
import AuthView, { AuthHandlers } from '@/components/AuthView';
import HomeBookingView from '@/components/HomeBookingView';
import ServiceDetailsView from '@/components/ServiceDetailsView';
import BookingCheckoutView, {
  type CheckoutStep,
} from '@/components/BookingCheckoutView';
import ReservaFlowView from '@/components/ReservaFlowView';
import OnboardingFlow from '@/components/OnboardingFlow';
import ProfileView from '@/components/ProfileView';
import PWAInstallButton from '@/components/PWAInstallButton';
import SaasConsoleView from '@/components/SaasConsoleView';
import MessagesView from '@/components/MessagesView';
import {
  NextCutStoreProvider,
  useNextCutStore,
} from '@/components/NextCutStoreProvider';
import type { SaasSectionId, WorkspaceMode } from '@/types/domain';

interface NextCutAppProps {
  initialShowOnboarding?: boolean;
  isAuthenticated: boolean;
  initialAuthMode?: AuthScreenMode;
  initialTab?: AppTab;
  initialCheckoutStep?: CheckoutStep;
  initialWorkspaceMode?: WorkspaceMode;
  googleMapsApiKey?: string;
  userProfile: AuthSessionProfile;
  authHandlers: AuthHandlers;
  onUpdateProfile: (
    input: ProfileUpdateInput
  ) => Promise<{ ok: boolean; error?: string }>;
  onChangePassword: (input: {
    currentPassword: string;
    newPassword: string;
    confirmNewPassword: string;
  }) => Promise<{ ok: boolean; error?: string }>;
  onToggleNotifications: (enabled: boolean) => Promise<void>;
  onSignOut: () => Promise<void>;
}

function getInitials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return 'NC';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}

const CLIENT_NAV_ITEMS: readonly {
  id: AppTab;
  label: string;
  icon: typeof Home;
}[] = [
  { id: 'home', label: 'Início', icon: Home },
  { id: 'details', label: 'Detalhes e Corte', icon: Scissors },
  { id: 'appointments', label: 'Reserva & Preços', icon: CalendarCheck },
  { id: 'messages', label: 'Mensagens', icon: MessageSquare },
  { id: 'account', label: 'Conta', icon: User },
];

const SAAS_SIDEBAR_ITEMS: readonly {
  id: SaasSectionId;
  label: string;
  icon: typeof BarChart3;
}[] = [
  { id: 'overview', label: 'Visão Geral', icon: BarChart3 },
  { id: 'schedule', label: 'Agenda & Grade', icon: Calendar },
  { id: 'clients', label: 'Clientes CRM', icon: Users },
  { id: 'catalog', label: 'Catálogo & Cupons', icon: Tag },
  { id: 'team', label: 'Equipe', icon: Scissors },
  { id: 'finance', label: 'Financeiro', icon: Wallet },
  { id: 'shop', label: 'Barbearia & Backend', icon: Store },
];

function NextCutShell({
  initialShowOnboarding = false,
  isAuthenticated,
  initialAuthMode = 'login',
  initialTab = 'home',
  initialCheckoutStep = 'book',
  googleMapsApiKey = '',
  userProfile,
  authHandlers,
  onUpdateProfile,
  onChangePassword,
  onToggleNotifications,
  onSignOut,
}: Omit<NextCutAppProps, 'initialWorkspaceMode'>) {
  const {
    db,
    workspaceMode,
    setWorkspaceMode,
    saasSection,
    setSaasSection,
    bookingDraft,
    createBooking,
    toggleAppointmentReminder,
    updateAppointmentStatus,
    syncError,
    clearSyncError,
  } = useNextCutStore();

  const [showOnboarding, setShowOnboarding] = useState(initialShowOnboarding);
  const [activeTab, setActiveTab] = useState<AppTab>(initialTab);
  const [detailsMode, setDetailsMode] = useState<'checkout' | 'showcase'>(
    'checkout'
  );
  const [checkoutStep, setCheckoutStep] =
    useState<CheckoutStep>(initialCheckoutStep);
  const [signingOut, setSigningOut] = useState(false);
  const [isSidebarHovered, setIsSidebarHovered] = useState(false);
  const [isSidebarPinned, setIsSidebarPinned] = useState(false);
  const [quotaExceeded, setQuotaExceeded] = useState(false);

  const isSidebarExpanded = isSidebarHovered || isSidebarPinned;

  useEffect(() => {
    const win = window as Window & { gm_authFailure?: () => void };
    const handleQuotaEvent = () => setQuotaExceeded(true);

    win.gm_authFailure = () => {
      window.dispatchEvent(new CustomEvent('gmp-quota-exceeded'));
    };

    const origError = console.error;
    console.error = (...args: unknown[]) => {
      origError.apply(console, args);
      const msg = args.map((a) => String(a)).join(' ');
      if (
        msg.includes('OverQuotaMapError') ||
        msg.includes('QuotaExceededError')
      ) {
        window.dispatchEvent(new CustomEvent('gmp-quota-exceeded'));
      }
    };

    window.addEventListener('gmp-quota-exceeded', handleQuotaEvent);
    return () => {
      console.error = origError;
      window.removeEventListener('gmp-quota-exceeded', handleQuotaEvent);
    };
  }, []);

  if (showOnboarding) {
    return (
      <OnboardingFlow
        initialAutostart={false}
        onComplete={() => {
          setShowOnboarding(false);
          setActiveTab('home');
        }}
      />
    );
  }

  if (!isAuthenticated) {
    return (
      <MotionConfig reducedMotion="user">
        <AuthView
          initialMode={initialAuthMode}
          handlers={authHandlers}
          onReplayOnboarding={() => setShowOnboarding(true)}
        />
      </MotionConfig>
    );
  }

  const displayName =
    userProfile.fullName || userProfile.firstName || 'Novo Cliente';
  const displayLocation =
    userProfile.location || db.shop.cityState || 'Sua Cidade, UF';
  const unreadMessagesCount = db.chatThreads.reduce(
    (sum, thread) => sum + thread.unreadCount,
    0
  );

  const handleToggleReminder = (id: string) => {
    void toggleAppointmentReminder(id);
  };

  const handleUpdateStatus = (id: string, nextStatus: AppointmentStatus) => {
    void updateAppointmentStatus(id, nextStatus);
  };

  const handleSignOutClick = async () => {
    setSigningOut(true);
    try {
      await onSignOut();
      setActiveTab('home');
    } finally {
      setSigningOut(false);
    }
  };

  return (
    <MotionConfig reducedMotion="user">
      <div className="min-h-[100dvh] w-full bg-[#F5F7FA] text-[#111827] flex flex-col lg:flex-row">
        {/* Desktop Layout Spacer (keeps main layout stable when sidebar expands) */}
        <div
          className={`hidden lg:block lg:shrink-0 transition-all duration-300 ease-in-out ${
            isSidebarPinned ? 'lg:w-[268px]' : 'lg:w-[76px]'
          }`}
          aria-hidden="true"
        />

        {/* Desktop SaaS Navigation Sidebar (Compact icons rail that expands to the right on hover) */}
        <aside
          aria-label="Navegação principal NextCut"
          onMouseEnter={() => setIsSidebarHovered(true)}
          onMouseLeave={() => setIsSidebarHovered(false)}
          onFocus={() => setIsSidebarHovered(true)}
          onBlur={(e) => {
            if (!e.currentTarget.contains(e.relatedTarget)) {
              setIsSidebarHovered(false);
            }
          }}
          className={`hidden lg:flex lg:flex-col lg:justify-between fixed top-0 left-0 h-screen z-40 bg-white border-r border-[#E5E7EB] transition-all duration-300 ease-in-out overflow-hidden ${
            isSidebarExpanded
              ? 'w-[268px] shadow-[0_20px_50px_rgba(15,23,42,0.18)] px-4'
              : 'w-[76px] shadow-sm px-3'
          } py-6`}
        >
          <div>
            {/* Header / Brand with Pin toggle */}
            <div className="flex items-center justify-between min-h-[44px]">
              <div className="flex items-center min-w-0">
                <div className="w-10 h-10 flex items-center justify-center shrink-0">
                  <Image
                    src="/assets/aistudio/logonextcut_3d470926.png"
                    alt="NextCut"
                    width={40}
                    height={40}
                    priority
                    referrerPolicy="no-referrer"
                    className="w-10 h-10 object-contain drop-shadow-xs"
                  />
                </div>
                <div
                  className={`min-w-0 transition-all duration-200 ${
                    isSidebarExpanded
                      ? 'opacity-100 max-w-[150px] ml-3'
                      : 'opacity-0 max-w-0 ml-0 overflow-hidden pointer-events-none'
                  }`}
                >
                  <span className="font-display text-xl font-bold tracking-tight text-[#0F172A] block leading-none">
                    Next<span className="text-[#1E5AF2]">Cut</span>
                  </span>
                  <span className="text-[10px] text-[#64748B] tracking-tight block mt-0.5 whitespace-nowrap">
                    {workspaceMode === 'saas'
                      ? 'Painel SaaS Barbearia'
                      : 'Agendamento Inteligente'}
                  </span>
                </div>
              </div>

              {isSidebarExpanded && (
                <button
                  type="button"
                  onClick={() => setIsSidebarPinned((prev) => !prev)}
                  className={`p-1.5 rounded-lg text-xs transition-colors cursor-pointer shrink-0 ${
                    isSidebarPinned
                      ? 'text-[#1E5AF2] bg-[#EEF4FF] hover:bg-[#DBEAFE]'
                      : 'text-[#94A3B8] hover:text-[#334155] hover:bg-[#F1F5F9]'
                  }`}
                  title={
                    isSidebarPinned
                      ? 'Desafixar barra lateral'
                      : 'Fixar barra lateral aberta'
                  }
                  aria-label={
                    isSidebarPinned
                      ? 'Desafixar barra lateral'
                      : 'Fixar barra lateral aberta'
                  }
                >
                  <Pin
                    className={`w-3.5 h-3.5 ${
                      isSidebarPinned ? 'fill-current' : ''
                    }`}
                  />
                </button>
              )}
            </div>

            {/* Workspace Switcher (App Cliente vs Painel SaaS) */}
            <div className="mt-5">
              {isSidebarExpanded ? (
                <div className="grid grid-cols-2 gap-1 p-1 rounded-xl bg-[#F3F4F6] border border-[#E5E7EB]">
                  <button
                    type="button"
                    onClick={() => setWorkspaceMode('client')}
                    className={`h-8 rounded-lg text-[11px] font-semibold flex items-center justify-center gap-1.5 transition-all whitespace-nowrap cursor-pointer ${
                      workspaceMode === 'client'
                        ? 'bg-white text-[#1E5AF2] shadow-2xs'
                        : 'text-[#6B7280] hover:text-[#111827]'
                    }`}
                  >
                    <Smartphone className="w-3.5 h-3.5 shrink-0" />
                    <span>App Cliente</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setWorkspaceMode('saas')}
                    className={`h-8 rounded-lg text-[11px] font-semibold flex items-center justify-center gap-1.5 transition-all whitespace-nowrap cursor-pointer ${
                      workspaceMode === 'saas'
                        ? 'bg-[#0F172A] text-white shadow-2xs'
                        : 'text-[#6B7280] hover:text-[#111827]'
                    }`}
                  >
                    <LayoutDashboard className="w-3.5 h-3.5 shrink-0" />
                    <span>Painel SaaS</span>
                  </button>
                </div>
              ) : (
                <button
                  type="button"
                  onClick={() =>
                    setWorkspaceMode(
                      workspaceMode === 'client' ? 'saas' : 'client'
                    )
                  }
                  title={
                    workspaceMode === 'client'
                      ? 'Abrir Painel SaaS'
                      : 'Voltar ao App Cliente'
                  }
                  aria-label="Alternar App Cliente e Painel SaaS"
                  className={`w-full h-10 rounded-xl flex items-center justify-center transition-colors cursor-pointer ${
                    workspaceMode === 'saas'
                      ? 'bg-[#0F172A] text-white'
                      : 'bg-[#F3F4F6] text-[#4B5563] hover:text-[#1E5AF2]'
                  }`}
                >
                  {workspaceMode === 'saas' ? (
                    <Smartphone className="w-4 h-4" />
                  ) : (
                    <LayoutDashboard className="w-4 h-4" />
                  )}
                </button>
              )}
            </div>

            {/* Navigation Icons adapting cleanly between Client App and SaaS Admin */}
            <nav className="mt-5 space-y-1.5">
              {workspaceMode === 'client'
                ? CLIENT_NAV_ITEMS.map((item) => {
                    const Icon = item.icon;
                    const isActive = activeTab === item.id;
                    const showUnread =
                      item.id === 'messages' && unreadMessagesCount > 0;
                    return (
                      <button
                        key={item.id}
                        type="button"
                        onClick={() => setActiveTab(item.id)}
                        aria-current={isActive ? 'page' : undefined}
                        title={!isSidebarExpanded ? item.label : undefined}
                        className={`relative w-full h-11 rounded-xl flex items-center transition-all cursor-pointer ${
                          isSidebarExpanded
                            ? 'px-3.5 justify-start'
                            : 'justify-center px-0'
                        } ${
                          isActive
                            ? 'bg-[#EEF4FF] text-[#1E5AF2] font-semibold shadow-xs'
                            : 'text-[#4B5563] hover:bg-[#F3F4F6] hover:text-[#111827]'
                        }`}
                      >
                        {isActive && (
                          <span
                            className="absolute left-0 top-2 bottom-2 w-1 bg-[#1E5AF2] rounded-r-full"
                            aria-hidden="true"
                          />
                        )}
                        <div className="relative shrink-0">
                          <Icon className="w-5 h-5" aria-hidden="true" />
                          {showUnread && !isSidebarExpanded && (
                            <span className="absolute -top-1 -right-1 w-2.5 h-2.5 rounded-full bg-[#EF4444] ring-2 ring-white" />
                          )}
                        </div>
                        <span
                          className={`text-sm font-medium whitespace-nowrap transition-all duration-200 flex-1 ${
                            isSidebarExpanded
                              ? 'opacity-100 max-w-[160px] ml-3 text-left'
                              : 'opacity-0 max-w-0 ml-0 overflow-hidden pointer-events-none'
                          }`}
                        >
                          {item.label}
                        </span>
                        {showUnread && isSidebarExpanded && (
                          <span className="ml-auto px-1.5 py-0.5 rounded-full bg-[#EF4444] text-white text-[10px] font-bold tabular-nums">
                            {unreadMessagesCount}
                          </span>
                        )}
                      </button>
                    );
                  })
                : SAAS_SIDEBAR_ITEMS.map((item) => {
                    const Icon = item.icon;
                    const isActive = saasSection === item.id;
                    return (
                      <button
                        key={item.id}
                        type="button"
                        onClick={() => setSaasSection(item.id)}
                        aria-current={isActive ? 'page' : undefined}
                        title={!isSidebarExpanded ? item.label : undefined}
                        className={`relative w-full h-11 rounded-xl flex items-center transition-all cursor-pointer ${
                          isSidebarExpanded
                            ? 'px-3.5 justify-start'
                            : 'justify-center px-0'
                        } ${
                          isActive
                            ? 'bg-[#EEF4FF] text-[#1E5AF2] font-semibold shadow-xs'
                            : 'text-[#4B5563] hover:bg-[#F3F4F6] hover:text-[#111827]'
                        }`}
                      >
                        {isActive && (
                          <span
                            className="absolute left-0 top-2 bottom-2 w-1 bg-[#1E5AF2] rounded-r-full"
                            aria-hidden="true"
                          />
                        )}
                        <Icon className="w-5 h-5 shrink-0" aria-hidden="true" />
                        <span
                          className={`text-sm font-medium whitespace-nowrap transition-all duration-200 ${
                            isSidebarExpanded
                              ? 'opacity-100 max-w-[160px] ml-3 text-left'
                              : 'opacity-0 max-w-0 ml-0 overflow-hidden pointer-events-none'
                          }`}
                        >
                          {item.label}
                        </span>
                      </button>
                    );
                  })}
            </nav>

            {/* Primary Sidebar Action CTA */}
            <button
              type="button"
              onClick={() => {
                if (workspaceMode === 'saas') {
                  setWorkspaceMode('client');
                } else {
                  setDetailsMode('checkout');
                  setActiveTab('details');
                }
              }}
              title={
                !isSidebarExpanded
                  ? workspaceMode === 'saas'
                    ? 'Ver App do Cliente'
                    : 'Agendar Corte'
                  : undefined
              }
              className={`mt-6 w-full h-11 rounded-xl font-display font-semibold text-sm text-white flex items-center justify-center shadow-[0_6px_18px_rgba(22,77,168,0.25)] hover:brightness-110 active:scale-[0.98] transition-all cursor-pointer ${
                isSidebarExpanded ? 'px-4 gap-2.5' : 'px-0'
              }`}
              style={{
                background:
                  workspaceMode === 'saas'
                    ? 'linear-gradient(180deg, #1E293B 0%, #0F172A 100%)'
                    : 'linear-gradient(180deg, #2D8AF8 0%, #164DA8 100%)',
              }}
            >
              {workspaceMode === 'saas' ? (
                <Smartphone className="w-4 h-4 shrink-0" aria-hidden="true" />
              ) : (
                <Scissors className="w-4 h-4 shrink-0" aria-hidden="true" />
              )}
              <span
                className={`whitespace-nowrap transition-all duration-200 ${
                  isSidebarExpanded
                    ? 'opacity-100 max-w-[160px]'
                    : 'opacity-0 max-w-0 overflow-hidden pointer-events-none'
                }`}
              >
                {workspaceMode === 'saas'
                  ? 'Ver App do Cliente'
                  : 'Agendar Corte'}
              </span>
            </button>
          </div>

          {/* Bottom user profile, install, and logout */}
          <div className="pt-4 border-t border-[#E5E7EB] space-y-2.5">
            <button
              type="button"
              onClick={() => {
                setWorkspaceMode('client');
                setActiveTab('account');
              }}
              title={
                !isSidebarExpanded
                  ? `${displayName} • ${displayLocation}`
                  : undefined
              }
              className={`w-full flex items-center rounded-xl hover:bg-[#F8FAFC] text-left transition-all cursor-pointer ${
                isSidebarExpanded ? 'p-2 gap-2.5' : 'p-1.5 justify-center'
              }`}
            >
              <span className="w-9 h-9 rounded-full bg-[#EEF4FF] text-[#1E5AF2] font-display text-xs font-bold flex items-center justify-center overflow-hidden shrink-0 ring-2 ring-white shadow-xs">
                {userProfile.avatarUrl ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    src={userProfile.avatarUrl}
                    alt={displayName}
                    referrerPolicy="no-referrer"
                    className="w-full h-full object-cover"
                  />
                ) : (
                  getInitials(displayName)
                )}
              </span>
              <div
                className={`min-w-0 transition-all duration-200 ${
                  isSidebarExpanded
                    ? 'opacity-100 max-w-[150px]'
                    : 'opacity-0 max-w-0 overflow-hidden pointer-events-none'
                }`}
              >
                <p className="text-xs font-semibold text-[#111827] truncate">
                  {displayName}
                </p>
                <p className="text-[11px] text-[#6B7280] flex items-center gap-1 truncate">
                  <MapPin className="w-3 h-3 text-[#1E5AF2] shrink-0" />
                  <span className="truncate">{displayLocation}</span>
                </p>
              </div>
            </button>

            {isSidebarExpanded ? (
              <div className="w-full">
                <PWAInstallButton variant="light" compact />
              </div>
            ) : (
              <div className="flex justify-center">
                <PWAInstallButton variant="light" iconOnly />
              </div>
            )}

            <button
              type="button"
              onClick={handleSignOutClick}
              disabled={signingOut}
              title={!isSidebarExpanded ? 'Sair da conta' : undefined}
              className={`w-full h-10 rounded-xl border border-[#E5E7EB] text-xs font-semibold text-[#4B5563] hover:text-[#DC2626] hover:border-[#FECACA] hover:bg-[#FEF2F2] flex items-center justify-center transition-all cursor-pointer ${
                isSidebarExpanded ? 'gap-2 px-3' : 'px-0'
              }`}
            >
              <LogOut className="w-4 h-4 shrink-0" aria-hidden="true" />
              <span
                className={`whitespace-nowrap transition-all duration-200 ${
                  isSidebarExpanded
                    ? 'opacity-100 max-w-[120px]'
                    : 'opacity-0 max-w-0 overflow-hidden pointer-events-none'
                }`}
              >
                {signingOut ? 'Saindo...' : 'Sair da conta'}
              </span>
            </button>
          </div>
        </aside>

        {/* Mobile Compact Workspace Switcher Strip (stays under 48px) */}
        <div className="lg:hidden bg-white border-b border-[#E5E7EB] px-4 py-2 flex items-center justify-between gap-2">
          <div className="flex items-center gap-2 min-w-0">
            <div className="w-8 h-8 flex items-center justify-center shrink-0">
              <Image
                src="/assets/aistudio/logonextcut_3d470926.png"
                alt="NextCut"
                width={32}
                height={32}
                priority
                referrerPolicy="no-referrer"
                className="w-8 h-8 object-contain drop-shadow-xs"
              />
            </div>
            <span className="font-display text-sm font-bold text-[#0F172A] truncate">
              Next<span className="text-[#1E5AF2]">Cut</span>
            </span>
          </div>

          <div className="inline-flex rounded-xl bg-[#F3F4F6] p-0.5 border border-[#E5E7EB] shrink-0">
            <button
              type="button"
              onClick={() => setWorkspaceMode('client')}
              className={`px-2.5 py-1 rounded-lg text-[11px] font-semibold transition-all whitespace-nowrap cursor-pointer ${
                workspaceMode === 'client'
                  ? 'bg-white text-[#1E5AF2] shadow-2xs'
                  : 'text-[#6B7280]'
              }`}
            >
              App Cliente
            </button>
            <button
              type="button"
              onClick={() => setWorkspaceMode('saas')}
              className={`px-2.5 py-1 rounded-lg text-[11px] font-semibold transition-all whitespace-nowrap cursor-pointer ${
                workspaceMode === 'saas'
                  ? 'bg-[#0F172A] text-white shadow-2xs'
                  : 'text-[#6B7280]'
              }`}
            >
              Painel SaaS
            </button>
          </div>
        </div>

        {/* Main Scrollable Viewport */}
        <main className="flex-1 min-w-0 lg:px-8 lg:py-8">
          {quotaExceeded && (
            <div className="bg-amber-50 border-b border-amber-200 text-amber-900 px-4 py-2.5 text-xs md:text-sm text-center sticky top-0 z-50 shadow-sm mb-4 rounded-xl">
              <span>
                Google Maps Platform quota reached. If you are the app owner,
                visit{' '}
                <a
                  href="https://developers.google.com/maps/ai/ai-studio?utm_campaign=gmp_mcp_codeassist_v1_aistudio#quota_exceeded_errors"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="underline font-semibold text-amber-950 hover:text-amber-800"
                >
                  maps developer site
                </a>{' '}
                for instructions to update your account.
              </span>
            </div>
          )}

          {syncError && (
            <div className="max-w-6xl mx-auto mb-4 px-4 sm:px-5 lg:px-0">
              <div className="rounded-xl bg-red-50 border border-red-200 px-4 py-2.5 text-xs text-red-700 flex items-center justify-between gap-3">
                <span>{syncError}</span>
                <button
                  type="button"
                  onClick={clearSyncError}
                  aria-label="Fechar aviso"
                  className="p-1 rounded hover:bg-red-100 cursor-pointer"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          )}

          <div className="max-w-6xl mx-auto">
            {workspaceMode === 'saas' ? (
              <SaasConsoleView
                onSwitchToClient={() => {
                  setWorkspaceMode('client');
                }}
              />
            ) : (
              <>
                {activeTab === 'home' && (
                  <HomeBookingView
                    userName={displayName}
                    userLocation={displayLocation}
                    appointments={db.appointments}
                    onToggleReminder={handleToggleReminder}
                    onOpenDetails={() => {
                      setDetailsMode('checkout');
                      setActiveTab('details');
                    }}
                    onOpenAllAppointments={() => setActiveTab('appointments')}
                    onNavigateTab={(tab) => setActiveTab(tab)}
                    onOpenSaasSetup={() => setWorkspaceMode('saas')}
                  />
                )}

                {activeTab === 'details' && (
                  <div>
                    {/* Mode Switcher pill on top */}
                    <div className="flex items-center justify-between mb-4 px-4 sm:px-5 lg:px-0 pt-3 lg:pt-0">
                      <div className="inline-flex rounded-xl bg-white border border-[#E5E7EB] p-1 shadow-2xs">
                        <button
                          type="button"
                          onClick={() => setDetailsMode('checkout')}
                          className={`px-3.5 py-1.5 rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
                            detailsMode === 'checkout'
                              ? 'bg-[#1E5AF2] text-white shadow-xs'
                              : 'text-[#4B5563] hover:text-[#111827]'
                          }`}
                        >
                          Agendamento &amp; Fatura
                        </button>
                        <button
                          type="button"
                          onClick={() => setDetailsMode('showcase')}
                          className={`px-3.5 py-1.5 rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
                            detailsMode === 'showcase'
                              ? 'bg-[#1E5AF2] text-white shadow-xs'
                              : 'text-[#4B5563] hover:text-[#111827]'
                          }`}
                        >
                          Ver Barbearia
                        </button>
                      </div>
                    </div>

                    {detailsMode === 'checkout' ? (
                      <BookingCheckoutView
                        key={`checkout-${bookingDraft.serviceIds?.join(',') ?? 'def'}-${bookingDraft.specialistId ?? 'def'}`}
                        userName={displayName}
                        initialStep={checkoutStep}
                        onStepChange={setCheckoutStep}
                        onBack={() => setActiveTab('home')}
                        onViewAppointments={() => setActiveTab('appointments')}
                        onOpenSaasSetup={() => setWorkspaceMode('saas')}
                      />
                    ) : (
                      <ServiceDetailsView
                        onBack={() => setActiveTab('home')}
                        onConfirmBooking={async (input) => {
                          const matchedBarber =
                            db.barbers.find(
                              (b) =>
                                b.name
                                  .toLowerCase()
                                  .includes(input.specialistName.toLowerCase()) ||
                                b.shortName
                                  .toLowerCase()
                                  .includes(input.specialistName.toLowerCase())
                            ) ?? db.barbers[0];
                          const matchedService =
                            db.services.find(
                              (s) =>
                                s.name.toLowerCase() ===
                                  input.serviceName.toLowerCase() ||
                                s.shortName.toLowerCase() ===
                                  input.serviceName.toLowerCase()
                            ) ?? db.services[0];
                          if (!matchedBarber || !matchedService) {
                            setDetailsMode('checkout');
                            return;
                          }
                          await createBooking({
                            clientName: displayName,
                            clientEmail: userProfile.email,
                            serviceIds: [matchedService.id],
                            barberId: matchedBarber.id,
                            dateLabel: input.dateLabel,
                            shortDateTimeLabel: `${input.dateLabel} · ${input.timeLabel}`,
                            timeLabel: input.timeLabel,
                            couponCode: '',
                            paymentMethod: 'pix',
                            source: 'client_app',
                          });
                          setActiveTab('appointments');
                        }}
                        onGoToCheckout={() => setDetailsMode('checkout')}
                        onOpenMessages={() => setActiveTab('messages')}
                        onOpenSaasSetup={() => setWorkspaceMode('saas')}
                      />
                    )}
                  </div>
                )}

                {activeTab === 'appointments' && (
                  <ReservaFlowView
                    googleMapsApiKey={googleMapsApiKey}
                    appointments={db.appointments}
                    onUpdateAppointmentStatus={handleUpdateStatus}
                    onOpenDetails={() => {
                      setDetailsMode('checkout');
                      setActiveTab('details');
                    }}
                    onOpenMessages={() => setActiveTab('messages')}
                  />
                )}

                {activeTab === 'messages' && (
                  <MessagesView
                    onOpenDetails={() => {
                      setDetailsMode('checkout');
                      setActiveTab('details');
                    }}
                    onOpenReservation={() => setActiveTab('appointments')}
                  />
                )}

                {activeTab === 'account' && (
                  <ProfileView
                    userProfile={userProfile}
                    isClerkLive={authHandlers.isClerkLive}
                    onUpdateProfile={onUpdateProfile}
                    onChangePassword={onChangePassword}
                    onToggleNotifications={onToggleNotifications}
                    onReplayOnboarding={() => setShowOnboarding(true)}
                    onSignOut={handleSignOutClick}
                    signingOut={signingOut}
                  />
                )}
              </>
            )}
          </div>
        </main>

        {/* Mobile Bottom Tab Bar (Only in Client App mode and hidden on Checkout screen) */}
        {workspaceMode === 'client' && activeTab !== 'details' && (
          <nav
            aria-label="Navegação inferior"
            className="lg:hidden fixed bottom-0 left-0 right-0 z-40 bg-white border-t border-[#E5E7EB] shadow-[0_-6px_24px_rgba(15,23,42,0.06)] px-2 h-16 grid grid-cols-5 items-center"
          >
            <button
              type="button"
              onClick={() => setActiveTab('home')}
              aria-current={activeTab === 'home' ? 'page' : undefined}
              className={`flex flex-col items-center justify-center gap-0.5 min-h-[44px] cursor-pointer ${
                activeTab === 'home' ? 'text-[#1E5AF2]' : 'text-[#6B7280]'
              }`}
            >
              <Home className="w-5 h-5" aria-hidden="true" />
              <span className="text-[11px] font-medium">Início</span>
            </button>

            <button
              type="button"
              onClick={() => setActiveTab('appointments')}
              aria-current={activeTab === 'appointments' ? 'page' : undefined}
              className={`flex flex-col items-center justify-center gap-0.5 min-h-[44px] cursor-pointer ${
                activeTab === 'appointments'
                  ? 'text-[#1E5AF2]'
                  : 'text-[#6B7280]'
              }`}
            >
              <Map className="w-5 h-5" aria-hidden="true" />
              <span className="text-[11px] font-medium">
                {activeTab === 'appointments' ? 'Reserva' : 'Explorar'}
              </span>
            </button>

            <div className="flex items-center justify-center">
              <button
                type="button"
                onClick={() => {
                  setDetailsMode('checkout');
                  setActiveTab('details');
                }}
                aria-label="Agendar corte e ver detalhes"
                className="w-13 h-13 -mt-5 rounded-full bg-[#1E5AF2] text-white flex items-center justify-center shadow-[0_8px_20px_rgba(30,90,242,0.38)] active:scale-95 transition-transform cursor-pointer"
              >
                <Scissors className="w-5 h-5" aria-hidden="true" />
              </button>
            </div>

            <button
              type="button"
              onClick={() => setActiveTab('messages')}
              aria-current={activeTab === 'messages' ? 'page' : undefined}
              className={`relative flex flex-col items-center justify-center gap-0.5 min-h-[44px] cursor-pointer ${
                activeTab === 'messages' ? 'text-[#1E5AF2]' : 'text-[#6B7280]'
              }`}
            >
              <div className="relative">
                <MessageSquare className="w-5 h-5" aria-hidden="true" />
                {unreadMessagesCount > 0 && (
                  <span className="absolute -top-1 -right-1.5 min-w-[14px] h-[14px] px-0.5 rounded-full bg-[#EF4444] text-white text-[9px] font-bold flex items-center justify-center tabular-nums">
                    {unreadMessagesCount}
                  </span>
                )}
              </div>
              <span className="text-[11px] font-medium">Mensagens</span>
            </button>

            <button
              type="button"
              onClick={() => setActiveTab('account')}
              aria-current={activeTab === 'account' ? 'page' : undefined}
              className={`flex flex-col items-center justify-center gap-0.5 min-h-[44px] cursor-pointer ${
                activeTab === 'account' ? 'text-[#1E5AF2]' : 'text-[#6B7280]'
              }`}
            >
              <User className="w-5 h-5" aria-hidden="true" />
              <span className="text-[11px] font-medium">Conta</span>
            </button>
          </nav>
        )}
      </div>
    </MotionConfig>
  );
}

export default function NextCutApp({
  initialWorkspaceMode = 'client',
  ...shellProps
}: NextCutAppProps) {
  const storeKey = `${initialWorkspaceMode}:${shellProps.isAuthenticated ? 'auth' : 'guest'}`;

  return (
    <NextCutStoreProvider
      key={storeKey}
      initialWorkspaceMode={initialWorkspaceMode}
      isAuthenticated={shellProps.isAuthenticated}
    >
      <NextCutShell {...shellProps} />
    </NextCutStoreProvider>
  );
}
