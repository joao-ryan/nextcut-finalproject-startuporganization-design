'use client';

import { useState } from 'react';
import Image from 'next/image';
import {
  Bell,
  ChevronLeft,
  ChevronRight,
  Droplets,
  LayoutGrid,
  MapPin,
  Paintbrush,
  Scissors,
  Search,
  SlidersHorizontal,
} from 'lucide-react';
import {
  AppointmentItem,
  PROMO_BANNERS,
  ServiceCategoryId,
  cycleCarouselIndex,
  filterHomeAppointments,
} from '@/lib/booking';
import { useNextCutStore } from '@/components/NextCutStoreProvider';
import type { NotificationRecord } from '@/types/domain';

interface HomeBookingViewProps {
  userName?: string;
  userLocation?: string;
  appointments: readonly AppointmentItem[];
  onToggleReminder: (id: string) => void;
  onOpenDetails: () => void;
  onOpenAllAppointments: () => void;
  onNavigateTab?: (tab: NotificationRecord['targetTab']) => void;
  onOpenSaasSetup?: () => void;
}

const CATEGORIES: readonly {
  id: Exclude<ServiceCategoryId, 'all'>;
  label: string;
  icon: typeof Scissors;
}[] = [
  { id: 'cortes', label: 'Cortes', icon: Scissors },
  { id: 'tinturas', label: 'Tinturas', icon: Paintbrush },
  { id: 'lavagem', label: 'Lavagem', icon: Droplets },
  { id: 'mais', label: 'Mais', icon: LayoutGrid },
];

export default function HomeBookingView({
  userName = 'Novo Cliente',
  userLocation = 'Sua Cidade, UF',
  appointments,
  onToggleReminder,
  onOpenDetails,
  onOpenAllAppointments,
  onNavigateTab,
  onOpenSaasSetup,
}: HomeBookingViewProps) {
  const { db, markAllNotificationsRead, clearNotifications } =
    useNextCutStore();
  const [searchQuery, setSearchQuery] = useState('');
  const [activeCategory, setActiveCategory] =
    useState<ServiceCategoryId>('all');
  const [promoIndex, setPromoIndex] = useState(0);
  const [showNotifications, setShowNotifications] = useState(false);
  const [showFilterBar, setShowFilterBar] = useState(false);

  const visibleAppointments = filterHomeAppointments(
    appointments,
    activeCategory,
    searchQuery
  );

  const unreadCount = db.notifications.filter((n) => !n.read).length;

  const handleSelectCategory = (id: Exclude<ServiceCategoryId, 'all'>) => {
    setActiveCategory((prev) => (prev === id ? 'all' : id));
  };

  const handleToggleNotifications = () => {
    const nextOpen = !showNotifications;
    setShowNotifications(nextOpen);
    if (nextOpen && unreadCount > 0) {
      void markAllNotificationsRead();
    }
  };

  return (
    <div className="w-full pb-24 lg:pb-10">
      {/* Top Blue Gradient Header */}
      <header
        className="relative px-5 pt-6 pb-6 text-white rounded-b-[26px] lg:rounded-[24px] shadow-[0_12px_32px_rgba(29,63,216,0.22)]"
        style={{
          background:
            'linear-gradient(135deg, #428DFF 0%, #2664EC 55%, #1A3CD8 100%)',
        }}
      >
        <div className="flex items-start justify-between gap-4">
          <div>
            <h1 className="font-display text-[21px] sm:text-[25px] font-bold tracking-[-0.01em] text-white">
              Olá, {userName}
            </h1>
            <div className="mt-1 flex flex-wrap items-center gap-1.5 text-[13px] text-white/90">
              <MapPin className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
              <span>{userLocation}</span>
              <span className="opacity-60" aria-hidden="true">
                ·
              </span>
              <span className="font-medium text-white/95">{db.shop.name}</span>
            </div>
          </div>

          <div className="relative">
            <button
              type="button"
              onClick={handleToggleNotifications}
              aria-label="Notificações de agendamento"
              aria-expanded={showNotifications}
              className="w-11 h-11 rounded-full bg-[#191D26] text-white flex items-center justify-center hover:bg-[#232836] transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white"
            >
              <Bell className="w-5 h-5" aria-hidden="true" />
              {unreadCount > 0 && (
                <span
                  aria-label={`${unreadCount} notificações não lidas`}
                  className="absolute -top-0.5 -right-0.5 min-w-[18px] h-[18px] px-1 rounded-full bg-[#EF4444] text-[10px] font-bold text-white flex items-center justify-center ring-2 ring-[#191D26] tabular-nums"
                >
                  {unreadCount}
                </span>
              )}
            </button>

            {showNotifications && (
              <div
                role="region"
                aria-label="Notificações recentes"
                className="absolute right-0 mt-2 w-80 rounded-2xl bg-white text-[#111827] shadow-xl border border-[#E5E7EB] p-4 z-30 space-y-3"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-bold text-[#111827]">
                    Lembretes &amp; Alertas NextCut
                  </span>
                  <div className="flex items-center gap-2.5">
                    {db.notifications.length > 0 && (
                      <button
                        type="button"
                        onClick={() => void clearNotifications()}
                        className="text-xs font-medium text-[#DC2626] hover:underline cursor-pointer"
                      >
                        Limpar tudo
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => setShowNotifications(false)}
                      className="text-xs font-medium text-[#1E5AF2] hover:underline cursor-pointer"
                    >
                      Fechar
                    </button>
                  </div>
                </div>
                {db.notifications.length === 0 ? (
                  <div className="rounded-xl bg-[#F8FAFC] border border-[#E5E7EB] p-4 text-center">
                    <p className="text-xs font-semibold text-[#111827]">
                      Nenhum lembrete ainda
                    </p>
                    <p className="mt-1 text-[11px] text-[#64748B]">
                      Confirmações de cortes, check-ins e atualizações aparecerão aqui.
                    </p>
                  </div>
                ) : (
                  <div className="space-y-2 max-h-60 overflow-y-auto">
                    {db.notifications.map((notif) => (
                      <button
                        key={notif.id}
                        type="button"
                        onClick={() => {
                          setShowNotifications(false);
                          onNavigateTab?.(notif.targetTab);
                        }}
                        className="w-full text-left rounded-xl bg-[#F8FAFC] hover:bg-[#EEF4FF] border border-[#E5E7EB] p-2.5 transition-colors cursor-pointer"
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-xs font-bold text-[#141E6B] truncate">
                            {notif.title}
                          </span>
                          <span className="text-[10px] text-[#64748B] shrink-0 tabular-nums">
                            {notif.timeLabel}
                          </span>
                        </div>
                        <p className="mt-1 text-xs text-[#4B5563] leading-snug">
                          {notif.message}
                        </p>
                      </button>
                    ))}
                  </div>
                )}
              </div>
            )}
          </div>
        </div>

        {/* Dark Search Bar */}
        <div className="mt-5 flex items-center gap-3 bg-[#161922] rounded-[14px] h-12 px-4 border border-white/10">
          <Search
            className="w-4 h-4 text-white/65 shrink-0"
            aria-hidden="true"
          />
          <input
            type="search"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Buscar"
            aria-label="Buscar cortes, serviços ou barbearias"
            className="w-full bg-transparent text-sm text-white placeholder:text-white/55 outline-none"
          />
          <span className="w-px h-5 bg-white/15 shrink-0" aria-hidden="true" />
          <button
            type="button"
            onClick={() => setShowFilterBar((prev) => !prev)}
            aria-label="Alternar filtros rápidos"
            aria-expanded={showFilterBar}
            className="min-w-[36px] min-h-[36px] -mr-1.5 flex items-center justify-center rounded-lg text-white/80 hover:text-white hover:bg-white/10 transition-colors cursor-pointer"
          >
            <SlidersHorizontal className="w-4 h-4" aria-hidden="true" />
          </button>
        </div>

        {showFilterBar && (
          <div className="mt-3 flex items-center gap-2 overflow-x-auto pb-1">
            <button
              type="button"
              onClick={() => setActiveCategory('all')}
              className={`px-3 py-1.5 rounded-lg text-xs font-medium whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                activeCategory === 'all'
                  ? 'bg-white text-[#1E5AF2]'
                  : 'bg-white/15 text-white hover:bg-white/25'
              }`}
            >
              Todos os serviços
            </button>
            {CATEGORIES.map((cat) => (
              <button
                key={cat.id}
                type="button"
                onClick={() => handleSelectCategory(cat.id)}
                className={`px-3 py-1.5 rounded-lg text-xs font-medium whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                  activeCategory === cat.id
                    ? 'bg-white text-[#1E5AF2]'
                    : 'bg-white/15 text-white hover:bg-white/25'
                }`}
              >
                {cat.label}
              </button>
            ))}
          </div>
        )}
      </header>

      {/* Main Responsive Content */}
      <div className="px-4 sm:px-5 lg:px-0 mt-5 grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left/Top: Promo Carousel + 4 Circular Categories */}
        <div className="lg:col-span-7 space-y-6">
          {/* Horizontal Promo Banner Carousel */}
          <section aria-label="Promoções em destaque">
            <div className="relative">
              <div className="flex items-stretch gap-3 overflow-x-auto snap-x snap-mandatory pb-1 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden lg:overflow-visible">
                {PROMO_BANNERS.map((banner, idx) => {
                  const isActive = idx === promoIndex;
                  const gradientStyle =
                    banner.theme === 'amber'
                      ? 'linear-gradient(135deg, #F8B04A 0%, #EA8B22 100%)'
                      : banner.theme === 'navy'
                        ? 'linear-gradient(135deg, #1E2C8A 0%, #0D124B 100%)'
                        : 'linear-gradient(135deg, #438FFF 0%, #2463EB 100%)';

                  return (
                    <div
                      key={banner.id}
                      onClick={() => setPromoIndex(idx)}
                      className={`relative shrink-0 snap-center w-[84%] sm:w-[78%] lg:w-full rounded-[20px] p-5 text-white overflow-hidden transition-transform duration-200 cursor-pointer ${
                        isActive ? 'lg:block scale-100' : 'lg:hidden opacity-95'
                      }`}
                      style={{ background: gradientStyle }}
                    >
                      <Image
                        src={banner.imageSrc}
                        alt=""
                        width={260}
                        height={180}
                        referrerPolicy="no-referrer"
                        style={{
                          WebkitMaskImage:
                            'linear-gradient(to left, rgba(0,0,0,0.9) 25%, transparent 100%)',
                          maskImage:
                            'linear-gradient(to left, rgba(0,0,0,0.9) 25%, transparent 100%)',
                        }}
                        className="absolute right-0 top-0 h-full w-52 object-cover opacity-20 mix-blend-luminosity pointer-events-none select-none"
                      />
                      <div
                        className="absolute inset-0 pointer-events-none opacity-15"
                        style={{
                          backgroundImage:
                            'repeating-linear-gradient(135deg, rgba(255,255,255,0.22) 0px, rgba(255,255,255,0.22) 2px, transparent 2px, transparent 14px)',
                        }}
                      />

                      <div className="relative z-10 flex flex-col justify-between min-h-[132px]">
                        <div>
                          <span className="text-xs font-medium text-white/95 tracking-wide tabular-nums">
                            {banner.badge}
                          </span>
                          <div className="mt-1 flex items-baseline gap-2 flex-wrap">
                            <h2 className="font-display text-[19px] sm:text-[21px] font-bold text-white leading-tight">
                              {banner.title}
                            </h2>
                            <span className="font-display text-[30px] sm:text-[34px] font-extrabold text-white leading-none tabular-nums">
                              {banner.highlight}
                            </span>
                          </div>
                          <p className="mt-2 text-xs sm:text-[13px] text-white/95 leading-snug max-w-[260px]">
                            {banner.description}
                          </p>
                        </div>

                        <div className="mt-4 flex items-center justify-between gap-3">
                          <div
                            className="flex items-center gap-1.5 mx-auto"
                            role="tablist"
                            aria-label="Selecionar promoção"
                          >
                            {PROMO_BANNERS.map((dot, dotIdx) => (
                              <button
                                key={dot.id}
                                type="button"
                                role="tab"
                                aria-selected={dotIdx === promoIndex}
                                aria-label={`Promoção ${dotIdx + 1}: ${dot.title}`}
                                onClick={(e) => {
                                  e.stopPropagation();
                                  setPromoIndex(dotIdx);
                                }}
                                className="py-1 px-0.5 cursor-pointer"
                              >
                                <span
                                  className={`block h-1.5 rounded-full transition-all ${
                                    dotIdx === promoIndex
                                      ? 'w-5 bg-[#111827]'
                                      : 'w-1.5 bg-white/75'
                                  }`}
                                />
                              </button>
                            ))}
                          </div>

                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              onOpenDetails();
                            }}
                            className="text-xs font-semibold text-white underline-offset-2 hover:underline whitespace-nowrap shrink-0 cursor-pointer"
                          >
                            Agendar agora
                          </button>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>

              {/* Desktop quick prev/next controls */}
              <div className="hidden lg:flex items-center justify-end gap-2 mt-2">
                <button
                  type="button"
                  onClick={() =>
                    setPromoIndex((c) =>
                      cycleCarouselIndex(c, PROMO_BANNERS.length, -1)
                    )
                  }
                  aria-label="Promoção anterior"
                  className="w-9 h-9 rounded-full bg-white border border-[#E5E7EB] text-[#374151] flex items-center justify-center hover:bg-[#F3F4F6] transition-colors cursor-pointer"
                >
                  <ChevronLeft className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onClick={() =>
                    setPromoIndex((c) =>
                      cycleCarouselIndex(c, PROMO_BANNERS.length, 1)
                    )
                  }
                  aria-label="Próxima promoção"
                  className="w-9 h-9 rounded-full bg-white border border-[#E5E7EB] text-[#374151] flex items-center justify-center hover:bg-[#F3F4F6] transition-colors cursor-pointer"
                >
                  <ChevronRight className="w-4 h-4" />
                </button>
              </div>
            </div>
          </section>

          {/* 4 Circular Category Buttons */}
          <section aria-label="Categorias de serviços">
            <div className="grid grid-cols-4 gap-3">
              {CATEGORIES.map((category, idx) => {
                const Icon = category.icon;
                const isSelected =
                  activeCategory === category.id ||
                  (activeCategory === 'all' && idx === 0);

                return (
                  <button
                    key={category.id}
                    type="button"
                    onClick={() => {
                      if (category.id === 'mais') {
                        onOpenDetails();
                      } else {
                        handleSelectCategory(category.id);
                      }
                    }}
                    aria-pressed={activeCategory === category.id}
                    className="flex flex-col items-center gap-2 min-h-[44px] group cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1E5AF2] rounded-xl py-1"
                  >
                    <span
                      className={`w-14 h-14 rounded-full flex items-center justify-center transition-all duration-150 ${
                        isSelected
                          ? 'bg-[#1E5AF2] text-white shadow-[0_8px_18px_rgba(30,90,242,0.28)]'
                          : 'bg-[#EBF1FA] text-[#1E5AF2] group-hover:bg-[#DCE7FA]'
                      }`}
                    >
                      <Icon className="w-5 h-5" aria-hidden="true" />
                    </span>
                    <span className="text-xs font-medium text-[#1F2937] whitespace-nowrap">
                      {category.label}
                    </span>
                  </button>
                );
              })}
            </div>
          </section>
        </div>

        {/* Right/Bottom: Agendamentos Marcados */}
        <section
          aria-label="Agendamentos Marcados"
          className="lg:col-span-5 space-y-3"
        >
          <div className="flex items-center justify-between gap-4">
            <h2 className="font-display text-[17px] sm:text-[18px] font-bold text-[#111827]">
              Agendamentos Marcados
            </h2>
            <button
              type="button"
              onClick={onOpenAllAppointments}
              className="min-h-[40px] px-2 text-sm font-semibold text-[#1E5AF2] hover:underline whitespace-nowrap shrink-0 cursor-pointer"
            >
              Todos
            </button>
          </div>

          {appointments.length === 0 ? (
            <div className="rounded-[18px] bg-white border border-dashed border-[#CBD5E1] p-6 text-center">
              <p className="text-sm font-bold text-[#111827]">
                Sua agenda está zerada
              </p>
              <p className="mt-1.5 text-xs text-[#6B7280] leading-relaxed">
                {db.barbers.length === 0 || db.services.length === 0
                  ? 'Cadastre a barbearia, os barbeiros e os serviços no Painel SaaS para começar a receber agendamentos do zero.'
                  : 'Escolha um profissional e horário para criar seu primeiro agendamento.'}
              </p>
              <div className="mt-4 flex flex-wrap items-center justify-center gap-2.5">
                <button
                  type="button"
                  onClick={onOpenDetails}
                  className="h-10 px-4 rounded-xl bg-[#1E5AF2] text-xs font-semibold text-white hover:bg-[#194ED6] cursor-pointer"
                >
                  Agendar Corte
                </button>
                {(db.barbers.length === 0 || db.services.length === 0) &&
                  onOpenSaasSetup && (
                    <button
                      type="button"
                      onClick={onOpenSaasSetup}
                      className="h-10 px-4 rounded-xl border border-[#CBD5E1] bg-[#F8FAFC] text-xs font-semibold text-[#141E6B] hover:bg-[#EEF4FF] cursor-pointer"
                    >
                      Configurar Barbearia
                    </button>
                  )}
              </div>
            </div>
          ) : visibleAppointments.length === 0 ? (
            <div className="rounded-[18px] bg-white border border-[#E5E7EB] p-6 text-center">
              <p className="text-sm font-semibold text-[#111827]">
                Nenhum agendamento encontrado
              </p>
              <p className="mt-1 text-xs text-[#6B7280]">
                Tente limpar a busca ou agendar um novo horário agora.
              </p>
              <div className="mt-4 flex items-center justify-center gap-3">
                <button
                  type="button"
                  onClick={() => {
                    setSearchQuery('');
                    setActiveCategory('all');
                  }}
                  className="h-10 px-4 rounded-xl border border-[#E5E7EB] text-xs font-semibold text-[#374151] hover:bg-[#F9FAFB] cursor-pointer"
                >
                  Limpar filtros
                </button>
                <button
                  type="button"
                  onClick={onOpenDetails}
                  className="h-10 px-4 rounded-xl bg-[#1E5AF2] text-xs font-semibold text-white hover:bg-[#194ED6] cursor-pointer"
                >
                  Agendar Corte
                </button>
              </div>
            </div>
          ) : (
            <div className="space-y-3">
              {visibleAppointments.map((item) => (
                <article
                  key={item.id}
                  className="rounded-[18px] bg-white border border-[#E5E7EB] p-4 shadow-[0_2px_10px_rgba(15,23,42,0.03)]"
                >
                  <div className="flex items-center justify-between gap-3">
                    <div className="flex items-center gap-1.5 text-xs tabular-nums">
                      <span className="font-medium text-[#374151]">
                        {item.dateLabel}
                      </span>
                      <span className="text-[#9CA3AF]" aria-hidden="true">
                        ·
                      </span>
                      <span className="text-[#9CA3AF]">{item.timeLabel}</span>
                    </div>

                    <button
                      type="button"
                      role="switch"
                      aria-checked={item.reminderEnabled}
                      aria-label={`Ativar lembrete para ${item.title}`}
                      onClick={() => onToggleReminder(item.id)}
                      className={`relative inline-flex h-6 w-11 shrink-0 items-center rounded-full transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1E5AF2] ${
                        item.reminderEnabled ? 'bg-[#1E5AF2]' : 'bg-[#CBD5E1]'
                      }`}
                    >
                      <span
                        className={`inline-block h-4 w-4 transform rounded-full bg-white transition-transform ${
                          item.reminderEnabled
                            ? 'translate-x-6'
                            : 'translate-x-1'
                        }`}
                      />
                    </button>
                  </div>

                  <div className="border-t border-[#F1F5F9] my-3" />

                  <button
                    type="button"
                    onClick={onOpenDetails}
                    className="w-full flex items-start gap-3.5 text-left group cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1E5AF2] rounded-xl"
                  >
                    <div className="w-20 h-20 rounded-[14px] overflow-hidden shrink-0 bg-[#E5E7EB]">
                      <Image
                        src={item.imageSrc}
                        alt={item.title}
                        width={96}
                        height={96}
                        referrerPolicy="no-referrer"
                        className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-200"
                      />
                    </div>
                    <div className="min-w-0 flex-1">
                      <h3 className="font-display text-[15px] font-bold text-[#111827] group-hover:text-[#1E5AF2] transition-colors truncate">
                        {item.title}
                      </h3>
                      <p className="mt-0.5 text-xs text-[#6B7280] leading-snug line-clamp-2">
                        {item.address}
                      </p>
                      <span className="mt-1.5 block text-xs font-semibold text-[#1E5AF2]">
                        Services:
                      </span>
                      <p className="text-xs text-[#4B5563] line-clamp-1">
                        {item.servicesLabel}
                      </p>
                    </div>
                  </button>
                </article>
              ))}
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
