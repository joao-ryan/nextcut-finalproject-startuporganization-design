'use client';

import { useState } from 'react';
import Image from 'next/image';
import { MotionConfig } from 'motion/react';
import {
  CalendarCheck,
  Home,
  LogOut,
  Map,
  MapPin,
  MessageSquare,
  RotateCcw,
  Scissors,
  Send,
  User,
} from 'lucide-react';
import { AuthScreenMode, AuthSessionProfile } from '@/lib/auth';
import {
  AppTab,
  AppointmentItem,
  AppointmentStatus,
  CreateAppointmentInput,
  INITIAL_APPOINTMENTS,
  createAppointment,
  toggleAppointmentReminder,
  updateAppointmentStatus,
} from '@/lib/booking';
import AuthView, { AuthHandlers } from '@/components/AuthView';
import HomeBookingView from '@/components/HomeBookingView';
import ServiceDetailsView from '@/components/ServiceDetailsView';
import AppointmentsView from '@/components/AppointmentsView';
import OnboardingFlow from '@/components/OnboardingFlow';
import PWAInstallButton from '@/components/PWAInstallButton';

interface NextCutAppProps {
  initialShowOnboarding?: boolean;
  isAuthenticated: boolean;
  initialAuthMode?: AuthScreenMode;
  initialTab?: AppTab;
  userProfile: AuthSessionProfile;
  authHandlers: AuthHandlers;
  onSignOut: () => Promise<void>;
}

interface ChatMessage {
  id: string;
  sender: 'shop' | 'user';
  text: string;
  time: string;
}

function getInitials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return 'NC';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}

export default function NextCutApp({
  initialShowOnboarding = false,
  isAuthenticated,
  initialAuthMode = 'login',
  initialTab = 'home',
  userProfile,
  authHandlers,
  onSignOut,
}: NextCutAppProps) {
  const [showOnboarding, setShowOnboarding] = useState(initialShowOnboarding);
  const [activeTab, setActiveTab] = useState<AppTab>(initialTab);
  const [appointments, setAppointments] = useState<AppointmentItem[]>(
    INITIAL_APPOINTMENTS
  );
  const [chatMessages, setChatMessages] = useState<ChatMessage[]>([
    {
      id: 'm-1',
      sender: 'shop',
      text: `Olá ${userProfile.firstName || 'João Ryan'}! Seu horário de 23 de Outubro às 10:00 está confirmado com André Walker.`,
      time: '09:15',
    },
  ]);
  const [chatDraft, setChatDraft] = useState('');
  const [signingOut, setSigningOut] = useState(false);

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

  const handleToggleReminder = (id: string) => {
    setAppointments((prev) => toggleAppointmentReminder(prev, id));
  };

  const handleConfirmBooking = (input: CreateAppointmentInput) => {
    setAppointments((prev) => createAppointment(prev, input));
    setActiveTab('appointments');
  };

  const handleUpdateStatus = (id: string, nextStatus: AppointmentStatus) => {
    setAppointments((prev) => updateAppointmentStatus(prev, id, nextStatus));
  };

  const handleSendChat = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = chatDraft.trim();
    if (!trimmed) return;
    setChatMessages((prev) => [
      ...prev,
      {
        id: `m-${Date.now()}`,
        sender: 'user',
        text: trimmed,
        time: 'Agora',
      },
    ]);
    setChatDraft('');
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

  const desktopNavItems: readonly {
    id: AppTab;
    label: string;
    icon: typeof Home;
  }[] = [
    { id: 'home', label: 'Início', icon: Home },
    { id: 'details', label: 'Detalhes e Corte', icon: Scissors },
    { id: 'appointments', label: 'Agendados', icon: CalendarCheck },
    { id: 'messages', label: 'Mensagens', icon: MessageSquare },
    { id: 'account', label: 'Conta', icon: User },
  ];

  const displayName = userProfile.fullName || userProfile.firstName || 'João Ryan';

  return (
    <MotionConfig reducedMotion="user">
      <div className="min-h-[100dvh] w-full bg-[#F5F7FA] text-[#111827] flex">
        {/* Desktop SaaS Navigation Sidebar */}
        <aside
          aria-label="Navegação principal NextCut"
          className="hidden lg:flex lg:flex-col lg:justify-between lg:w-[260px] lg:shrink-0 lg:sticky lg:top-0 lg:h-screen bg-white border-r border-[#E5E7EB] px-5 py-6"
        >
          <div>
            <div className="flex items-center gap-3 px-2">
              <div
                className="w-10 h-10 rounded-xl flex items-center justify-center shrink-0"
                style={{
                  background:
                    'radial-gradient(circle at 40% 35%, #1D2B8F 0%, #0B0F47 100%)',
                }}
              >
                <Image
                  src="/pwa-192x192.png"
                  alt="NextCut"
                  width={32}
                  height={32}
                  referrerPolicy="no-referrer"
                  className="w-8 h-8 object-contain rounded-lg"
                />
              </div>
              <span className="font-display text-xl font-bold tracking-tight text-[#0F172A]">
                Next<span className="text-[#1E5AF2]">Cut</span>
              </span>
            </div>

            <nav className="mt-8 space-y-1.5">
              {desktopNavItems.map((item) => {
                const Icon = item.icon;
                const isActive = activeTab === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => setActiveTab(item.id)}
                    aria-current={isActive ? 'page' : undefined}
                    className={`w-full flex items-center gap-3 px-3.5 h-11 rounded-xl text-sm font-medium transition-colors whitespace-nowrap cursor-pointer ${
                      isActive
                        ? 'bg-[#EEF4FF] text-[#1E5AF2] font-semibold'
                        : 'text-[#4B5563] hover:bg-[#F3F4F6] hover:text-[#111827]'
                    }`}
                  >
                    <Icon className="w-4 h-4 shrink-0" aria-hidden="true" />
                    <span>{item.label}</span>
                  </button>
                );
              })}
            </nav>

            <button
              type="button"
              onClick={() => setActiveTab('details')}
              className="mt-6 w-full h-11 rounded-xl font-display font-semibold text-sm text-white flex items-center justify-center gap-2 shadow-[0_6px_18px_rgba(22,77,168,0.25)] hover:brightness-110 transition-all cursor-pointer"
              style={{
                background:
                  'linear-gradient(180deg, #2D8AF8 0%, #164DA8 100%)',
              }}
            >
              <Scissors className="w-4 h-4" aria-hidden="true" />
              <span>Agendar Corte</span>
            </button>
          </div>

          <div className="pt-5 border-t border-[#E5E7EB] space-y-3">
            <div className="flex items-center gap-2 text-xs text-[#6B7280] px-1">
              <MapPin className="w-3.5 h-3.5 text-[#1E5AF2]" />
              <span>Maracanaú, CE</span>
            </div>
            <PWAInstallButton variant="light" compact />
            <button
              type="button"
              onClick={handleSignOutClick}
              disabled={signingOut}
              className="w-full h-10 rounded-xl border border-[#E5E7EB] text-xs font-semibold text-[#4B5563] hover:text-[#DC2626] hover:border-[#FECACA] hover:bg-[#FEF2F2] flex items-center justify-center gap-2 transition-colors cursor-pointer"
            >
              <LogOut className="w-3.5 h-3.5" aria-hidden="true" />
              <span>{signingOut ? 'Saindo...' : 'Sair da conta'}</span>
            </button>
          </div>
        </aside>

        {/* Main Scrollable Viewport */}
        <main className="flex-1 min-w-0 lg:px-8 lg:py-8">
          <div className="max-w-6xl mx-auto">
            {activeTab === 'home' && (
              <HomeBookingView
                userName={displayName}
                appointments={appointments}
                onToggleReminder={handleToggleReminder}
                onOpenDetails={() => setActiveTab('details')}
                onOpenAllAppointments={() => setActiveTab('appointments')}
              />
            )}

            {activeTab === 'details' && (
              <ServiceDetailsView
                onBack={() => setActiveTab('home')}
                onConfirmBooking={handleConfirmBooking}
                onOpenMessages={() => setActiveTab('messages')}
              />
            )}

            {activeTab === 'appointments' && (
              <AppointmentsView
                appointments={appointments}
                onUpdateStatus={handleUpdateStatus}
                onOpenDetails={() => setActiveTab('details')}
              />
            )}

            {activeTab === 'messages' && (
              <section
                aria-label="Mensagens com a barbearia"
                className="px-4 sm:px-5 lg:px-0 pt-6 pb-24 lg:pb-10"
              >
                <div className="rounded-[22px] bg-white border border-[#E5E7EB] overflow-hidden max-w-2xl">
                  <div className="px-5 py-4 border-b border-[#E5E7EB] flex items-center justify-between">
                    <div>
                      <h1 className="font-display text-lg font-bold text-[#111827]">
                        Mensagens
                      </h1>
                      <p className="text-xs text-[#6B7280]">
                        Barbearia NextCut · Aldeota Fortaleza
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => setActiveTab('details')}
                      className="text-xs font-semibold text-[#1E5AF2] hover:underline cursor-pointer"
                    >
                      Ver Barbearia
                    </button>
                  </div>

                  <div className="p-5 space-y-3 min-h-[260px] bg-[#F9FAFB]">
                    {chatMessages.map((msg) => (
                      <div
                        key={msg.id}
                        className={`flex flex-col ${
                          msg.sender === 'user' ? 'items-end' : 'items-start'
                        }`}
                      >
                        <div
                          className={`max-w-[82%] rounded-2xl px-4 py-2.5 text-sm ${
                            msg.sender === 'user'
                              ? 'bg-[#1E5AF2] text-white'
                              : 'bg-white border border-[#E5E7EB] text-[#111827]'
                          }`}
                        >
                          {msg.text}
                        </div>
                        <span className="mt-1 text-[11px] text-[#9CA3AF] tabular-nums">
                          {msg.time}
                        </span>
                      </div>
                    ))}
                  </div>

                  <form
                    onSubmit={handleSendChat}
                    className="p-3 bg-white border-t border-[#E5E7EB] flex items-center gap-2"
                  >
                    <input
                      type="text"
                      value={chatDraft}
                      onChange={(e) => setChatDraft(e.target.value)}
                      placeholder="Escreva uma mensagem para o barbeiro..."
                      aria-label="Escreva uma mensagem"
                      className="flex-1 h-11 rounded-xl border border-[#E5E7EB] px-3.5 text-sm text-[#111827] outline-none focus:border-[#1E5AF2]"
                    />
                    <button
                      type="submit"
                      aria-label="Enviar mensagem"
                      className="w-11 h-11 rounded-xl bg-[#1E5AF2] text-white flex items-center justify-center hover:bg-[#194ED6] cursor-pointer"
                    >
                      <Send className="w-4 h-4" />
                    </button>
                  </form>
                </div>
              </section>
            )}

            {activeTab === 'account' && (
              <section
                aria-label="Conta do usuário"
                className="px-4 sm:px-5 lg:px-0 pt-6 pb-24 lg:pb-10"
              >
                <div className="rounded-[22px] bg-white border border-[#E5E7EB] p-6 max-w-2xl space-y-5">
                  <div className="flex items-center gap-4">
                    <div className="w-14 h-14 rounded-full bg-[#EEF4FF] text-[#1E5AF2] flex items-center justify-center font-display text-lg font-bold">
                      {getInitials(displayName)}
                    </div>
                    <div className="min-w-0">
                      <h1 className="font-display text-lg font-bold text-[#111827] truncate">
                        {displayName}
                      </h1>
                      {userProfile.email && (
                        <p className="text-xs text-[#4B5563] truncate">
                          {userProfile.email}
                        </p>
                      )}
                      <p className="text-xs text-[#6B7280]">
                        Maracanaú, CE · Cliente NextCut
                      </p>
                    </div>
                  </div>

                  <div className="border-t border-[#E5E7EB] pt-4 flex flex-wrap items-center gap-3">
                    <button
                      type="button"
                      onClick={() => setShowOnboarding(true)}
                      className="inline-flex items-center gap-2 h-11 px-4 rounded-xl border border-[#E5E7EB] text-sm font-medium text-[#111827] hover:bg-[#F3F4F6] cursor-pointer"
                    >
                      <RotateCcw className="w-4 h-4" />
                      <span>Rever Telas de Introdução</span>
                    </button>

                    <PWAInstallButton variant="light" />

                    <button
                      type="button"
                      onClick={handleSignOutClick}
                      disabled={signingOut}
                      className="inline-flex items-center gap-2 h-11 px-4 rounded-xl border border-[#FECACA] bg-[#FEF2F2] text-sm font-semibold text-[#B91C1C] hover:bg-[#FEE2E2] transition-colors cursor-pointer"
                    >
                      <LogOut className="w-4 h-4" />
                      <span>{signingOut ? 'Saindo...' : 'Sair da conta'}</span>
                    </button>
                  </div>
                </div>
              </section>
            )}
          </div>
        </main>

        {/* Mobile Bottom Tab Bar (Hidden on Details screen so sticky Agendar bar owns the bottom, matching prototype) */}
        {activeTab !== 'details' && (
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
                {activeTab === 'appointments' ? 'Serviços' : 'Explorar'}
              </span>
            </button>

            <div className="flex items-center justify-center">
              <button
                type="button"
                onClick={() => setActiveTab('details')}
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
              className={`flex flex-col items-center justify-center gap-0.5 min-h-[44px] cursor-pointer ${
                activeTab === 'messages' ? 'text-[#1E5AF2]' : 'text-[#6B7280]'
              }`}
            >
              <MessageSquare className="w-5 h-5" aria-hidden="true" />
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
