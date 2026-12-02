'use client';

import { useRef, useState } from 'react';
import Image from 'next/image';
import { AnimatePresence, motion } from 'motion/react';
import {
  ArrowLeft,
  Calendar,
  Check,
  ChevronLeft,
  ChevronRight,
  Clock,
  MapPin,
  MessageSquare,
  MoreVertical,
  Phone,
  Share2,
  Star,
  X,
} from 'lucide-react';
import {
  AVAILABLE_TIME_SLOTS,
  BARBER_BANNER_SLIDES,
  CreateAppointmentInput,
  SERVICE_OPTIONS,
  SPECIALISTS,
  cycleCarouselIndex,
} from '@/lib/booking';
import { resolveSwipeDirection } from '@/lib/onboarding';

interface ServiceDetailsViewProps {
  onBack: () => void;
  onConfirmBooking: (input: CreateAppointmentInput) => void;
  onOpenMessages: () => void;
}

export default function ServiceDetailsView({
  onBack,
  onConfirmBooking,
  onOpenMessages,
}: ServiceDetailsViewProps) {
  const [bannerIndex, setBannerIndex] = useState(0);
  const [selectedSpecialistId, setSelectedSpecialistId] = useState(
    SPECIALISTS[0].id
  );
  const [selectedServiceId, setSelectedServiceId] = useState(
    SERVICE_OPTIONS[0].id
  );
  const [selectedDate, setSelectedDate] = useState('24 de Outubro, 2026');
  const [selectedTime, setSelectedTime] = useState('10:00');
  const [showAllSpecialists, setShowAllSpecialists] = useState(false);
  const [showBookingSheet, setShowBookingSheet] = useState(false);
  const [actionFeedback, setActionFeedback] = useState<string | null>(null);
  const pointerStartX = useRef<number | null>(null);

  const activeBanner = BARBER_BANNER_SLIDES[bannerIndex];
  const selectedSpecialist =
    SPECIALISTS.find((s) => s.id === selectedSpecialistId) ?? SPECIALISTS[0];
  const selectedService =
    SERVICE_OPTIONS.find((s) => s.id === selectedServiceId) ??
    SERVICE_OPTIONS[0];

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    pointerStartX.current = e.clientX;
  };

  const handlePointerUp = (e: React.PointerEvent<HTMLDivElement>) => {
    if (pointerStartX.current === null) return;
    const delta = e.clientX - pointerStartX.current;
    pointerStartX.current = null;
    const swipe = resolveSwipeDirection(delta, 40);
    if (swipe === 'next') {
      setBannerIndex((c) =>
        cycleCarouselIndex(c, BARBER_BANNER_SLIDES.length, 1)
      );
    } else if (swipe === 'prev') {
      setBannerIndex((c) =>
        cycleCarouselIndex(c, BARBER_BANNER_SLIDES.length, -1)
      );
    }
  };

  const handleSubmitBooking = () => {
    onConfirmBooking({
      serviceName: selectedService.name,
      specialistName: selectedSpecialist.shortName,
      dateLabel: selectedDate,
      timeLabel: selectedTime,
      category: selectedService.category,
      imageSrc: activeBanner.imageSrc,
    });
    setShowBookingSheet(false);
  };

  const dateChoices = [
    '24 de Outubro, 2026',
    '25 de Outubro, 2026',
    '26 de Outubro, 2026',
  ];

  return (
    <div className="w-full min-h-[100dvh] lg:min-h-0 bg-white lg:bg-transparent pb-28 lg:pb-10">
      <div className="grid grid-cols-1 lg:grid-cols-12 lg:gap-8 items-start">
        {/* Left/Main Column: Photo Banner Carousel + White Overlapping Details Sheet */}
        <div className="lg:col-span-7 bg-white lg:rounded-[24px] lg:border lg:border-[#E5E7EB] lg:overflow-hidden">
          {/* Top Barber Photo Banner Carousel */}
          <div
            onPointerDown={handlePointerDown}
            onPointerUp={handlePointerUp}
            className="relative h-[300px] sm:h-[360px] lg:h-[380px] w-full overflow-hidden bg-[#111827] select-none touch-pan-y"
          >
            <AnimatePresence mode="wait" initial={false}>
              <motion.div
                key={activeBanner.id}
                initial={{ opacity: 0.35, scale: 1.02 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0.35 }}
                transition={{ duration: 0.22, ease: [0.16, 1, 0.3, 1] }}
                className="absolute inset-0"
              >
                <Image
                  src={activeBanner.imageSrc}
                  alt={activeBanner.imageAlt}
                  fill
                  priority
                  sizes="(max-width: 1024px) 100vw, 58vw"
                  referrerPolicy="no-referrer"
                  className="object-cover"
                />
              </motion.div>
            </AnimatePresence>

            <div
              className="absolute inset-0 bg-gradient-to-b from-black/60 via-black/15 to-black/35 pointer-events-none"
              aria-hidden="true"
            />

            {/* Top Floating Bar */}
            <div className="relative z-10 flex items-center justify-between px-4 pt-5">
              <button
                type="button"
                onClick={onBack}
                aria-label="Voltar para tela inicial"
                className="w-10 h-10 rounded-full bg-black/45 backdrop-blur-sm text-white flex items-center justify-center hover:bg-black/65 transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white"
              >
                <ArrowLeft className="w-5 h-5" aria-hidden="true" />
              </button>

              <span className="font-display text-base font-semibold text-white drop-shadow-sm">
                Detalhes
              </span>

              <button
                type="button"
                onClick={() =>
                  setActionFeedback(
                    'Barbearia NextCut Aldeota · Horário de atendimento: 08h às 20h.'
                  )
                }
                aria-label="Mais informações da barbearia"
                className="w-10 h-10 rounded-full bg-black/35 backdrop-blur-sm text-white flex items-center justify-center hover:bg-black/55 transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white"
              >
                <MoreVertical className="w-5 h-5" aria-hidden="true" />
              </button>
            </div>

            {/* Carousel Left / Right Buttons */}
            <button
              type="button"
              onClick={() =>
                setBannerIndex((c) =>
                  cycleCarouselIndex(c, BARBER_BANNER_SLIDES.length, -1)
                )
              }
              aria-label="Foto anterior do banner"
              className="absolute left-3 top-1/2 -translate-y-1/2 z-10 w-9 h-9 rounded-full bg-black/40 text-white flex items-center justify-center hover:bg-black/65 transition-colors cursor-pointer"
            >
              <ChevronLeft className="w-5 h-5" aria-hidden="true" />
            </button>
            <button
              type="button"
              onClick={() =>
                setBannerIndex((c) =>
                  cycleCarouselIndex(c, BARBER_BANNER_SLIDES.length, 1)
                )
              }
              aria-label="Próxima foto do banner"
              className="absolute right-3 top-1/2 -translate-y-1/2 z-10 w-9 h-9 rounded-full bg-black/40 text-white flex items-center justify-center hover:bg-black/65 transition-colors cursor-pointer"
            >
              <ChevronRight className="w-5 h-5" aria-hidden="true" />
            </button>

            <div className="absolute bottom-9 left-4 right-4 z-10 flex items-center justify-between text-xs text-white/95 pointer-events-none">
              <span className="font-medium drop-shadow-sm">
                {activeBanner.caption}
              </span>
              <span className="tabular-nums font-medium drop-shadow-sm">
                0{bannerIndex + 1} / 0{BARBER_BANNER_SLIDES.length}
              </span>
            </div>
          </div>

          {/* Overlapping White Details Sheet */}
          <div className="relative z-10 -mt-6 rounded-t-[26px] bg-white px-5 sm:px-7 pt-3 pb-7">
            {/* Carousel Pagination Dots */}
            <div
              className="flex items-center justify-center gap-1.5"
              role="tablist"
              aria-label="Selecionar foto do banner"
            >
              {BARBER_BANNER_SLIDES.map((slide, idx) => {
                const isActive = idx === bannerIndex;
                return (
                  <button
                    key={slide.id}
                    type="button"
                    role="tab"
                    aria-selected={isActive}
                    aria-label={`Foto ${idx + 1}: ${slide.caption}`}
                    onClick={() => setBannerIndex(idx)}
                    className="py-2 px-1 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1E5AF2] rounded"
                  >
                    <span
                      className={`block h-1.5 rounded-full transition-all duration-200 ${
                        isActive ? 'w-6 bg-[#1E5AF2]' : 'w-1.5 bg-[#CBD5E1]'
                      }`}
                    />
                  </button>
                );
              })}
            </div>

            {/* Title & Status */}
            <div className="mt-2 flex items-start justify-between gap-3">
              <h1 className="font-display text-[21px] sm:text-[24px] font-bold text-[#111827] leading-tight text-balance">
                {selectedService.name}
              </h1>
              <span className="rounded-md bg-[#E7F8F0] px-2.5 py-1 text-xs font-semibold text-[#057A55] whitespace-nowrap shrink-0">
                Aberto
              </span>
            </div>

            {/* Address & Rating */}
            <div className="mt-2.5 space-y-1.5">
              <div className="flex items-center gap-2 text-[13px] text-[#6B7280]">
                <MapPin
                  className="w-4 h-4 text-[#1E5AF2] shrink-0"
                  aria-hidden="true"
                />
                <span>Fortaleza - CE, Aldeota Av Santos Dummont</span>
              </div>
              <div className="flex items-center gap-1.5 text-[13px] tabular-nums">
                <Star
                  className="w-4 h-4 text-[#1E5AF2] fill-[#1E5AF2] shrink-0"
                  aria-hidden="true"
                />
                <span className="font-bold text-[#1E5AF2]">4.8</span>
                <span className="text-[#6B7280]">(3.279 avaliações)</span>
              </div>
            </div>

            {/* 4 Quick Action Buttons */}
            <div className="mt-5 grid grid-cols-4 gap-3">
              <button
                type="button"
                onClick={onOpenMessages}
                className="flex flex-col items-center gap-1.5 group cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1E5AF2] rounded-xl"
              >
                <span className="w-full h-14 rounded-2xl bg-[#EEF4FF] text-[#1E5AF2] flex items-center justify-center group-hover:bg-[#E0ECFF] transition-colors">
                  <MessageSquare className="w-5 h-5" aria-hidden="true" />
                </span>
                <span className="text-xs font-medium text-[#374151] whitespace-nowrap">
                  Mensagens
                </span>
              </button>

              <button
                type="button"
                onClick={() =>
                  setActionFeedback('Telefone da unidade: (85) 99942-1040')
                }
                className="flex flex-col items-center gap-1.5 group cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1E5AF2] rounded-xl"
              >
                <span className="w-full h-14 rounded-2xl bg-[#EEF4FF] text-[#1E5AF2] flex items-center justify-center group-hover:bg-[#E0ECFF] transition-colors">
                  <Phone className="w-5 h-5" aria-hidden="true" />
                </span>
                <span className="text-xs font-medium text-[#374151] whitespace-nowrap">
                  Ligações
                </span>
              </button>

              <button
                type="button"
                onClick={() =>
                  setActionFeedback(
                    'Av. Santos Dumont, 345 — Aldeota, Fortaleza - CE'
                  )
                }
                className="flex flex-col items-center gap-1.5 group cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1E5AF2] rounded-xl"
              >
                <span className="w-full h-14 rounded-2xl bg-[#EEF4FF] text-[#1E5AF2] flex items-center justify-center group-hover:bg-[#E0ECFF] transition-colors">
                  <MapPin className="w-5 h-5" aria-hidden="true" />
                </span>
                <span className="text-xs font-medium text-[#374151] whitespace-nowrap">
                  Localização
                </span>
              </button>

              <button
                type="button"
                onClick={() =>
                  setActionFeedback(
                    'Link da barbearia copiado para compartilhamento.'
                  )
                }
                className="flex flex-col items-center gap-1.5 group cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1E5AF2] rounded-xl"
              >
                <span className="w-full h-14 rounded-2xl bg-[#EEF4FF] text-[#1E5AF2] flex items-center justify-center group-hover:bg-[#E0ECFF] transition-colors">
                  <Share2 className="w-5 h-5" aria-hidden="true" />
                </span>
                <span className="text-xs font-medium text-[#374151] whitespace-nowrap">
                  Opções
                </span>
              </button>
            </div>

            {actionFeedback && (
              <div
                role="status"
                className="mt-4 flex items-center justify-between gap-3 rounded-xl bg-[#F3F6FC] border border-[#DCE6FA] px-3.5 py-2.5 text-xs text-[#1E3A8A]"
              >
                <span>{actionFeedback}</span>
                <button
                  type="button"
                  onClick={() => setActionFeedback(null)}
                  aria-label="Fechar aviso"
                  className="p-1 text-[#1E5AF2] hover:text-[#111827] cursor-pointer"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              </div>
            )}

            <div className="border-t border-[#E5E7EB] my-5" />

            {/* Nossos Especialistas */}
            <div>
              <div className="flex items-center justify-between gap-4">
                <h2 className="font-display text-[17px] font-bold text-[#111827]">
                  Nossos Especialistas
                </h2>
                <button
                  type="button"
                  onClick={() => setShowAllSpecialists((prev) => !prev)}
                  className="text-sm font-semibold text-[#1E5AF2] hover:underline whitespace-nowrap shrink-0 cursor-pointer"
                >
                  {showAllSpecialists ? 'Recolher' : 'Ver todos'}
                </button>
              </div>

              <div className="mt-3 grid grid-cols-4 gap-2.5 sm:gap-3">
                {SPECIALISTS.map((spec) => {
                  const isSelected = spec.id === selectedSpecialistId;
                  return (
                    <button
                      key={spec.id}
                      type="button"
                      onClick={() => setSelectedSpecialistId(spec.id)}
                      aria-pressed={isSelected}
                      className={`rounded-2xl border p-2.5 flex flex-col items-center text-center transition-all cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1E5AF2] ${
                        isSelected
                          ? 'border-[#1E5AF2] bg-[#F4F8FF] ring-1 ring-[#1E5AF2]'
                          : 'border-[#E5E7EB] bg-[#F9FAFB] hover:border-[#CBD5E1]'
                      }`}
                    >
                      <div
                        className="w-13 h-13 sm:w-14 sm:h-14 rounded-full overflow-hidden flex items-end justify-center shrink-0"
                        style={{ backgroundColor: spec.avatarBg }}
                      >
                        <Image
                          src={spec.avatarSrc}
                          alt={spec.fullName}
                          width={64}
                          height={64}
                          referrerPolicy="no-referrer"
                          className="w-full h-full object-cover object-top grayscale contrast-105"
                        />
                      </div>
                      <span className="mt-2 text-xs font-bold text-[#111827] truncate w-full">
                        {spec.shortName}
                      </span>
                      {showAllSpecialists && (
                        <span className="mt-0.5 text-[11px] text-[#6B7280] leading-tight line-clamp-2">
                          {spec.role} · {spec.rating}
                        </span>
                      )}
                    </button>
                  );
                })}
              </div>
            </div>
          </div>
        </div>

        {/* Desktop Right Column: Interactive Slot & Service Configurator */}
        <aside
          aria-label="Configurar agendamento"
          className="hidden lg:block lg:col-span-5 sticky top-8 rounded-[24px] bg-white border border-[#E5E7EB] p-6 shadow-[0_6px_24px_rgba(15,23,42,0.04)]"
        >
          <h2 className="font-display text-lg font-bold text-[#111827]">
            Agendar Horário
          </h2>
          <p className="mt-1 text-xs text-[#6B7280]">
            Escolha o serviço, especialista e horário para confirmar seu corte.
          </p>

          <div className="mt-5 space-y-5">
            <div>
              <span className="text-xs font-semibold text-[#374151] block mb-2">
                Serviço
              </span>
              <div className="space-y-2">
                {SERVICE_OPTIONS.map((service) => {
                  const active = service.id === selectedServiceId;
                  return (
                    <button
                      key={service.id}
                      type="button"
                      onClick={() => setSelectedServiceId(service.id)}
                      className={`w-full flex items-center justify-between gap-3 rounded-xl border px-3.5 py-2.5 text-left transition-colors cursor-pointer ${
                        active
                          ? 'border-[#1E5AF2] bg-[#F4F8FF]'
                          : 'border-[#E5E7EB] hover:bg-[#F9FAFB]'
                      }`}
                    >
                      <div className="min-w-0">
                        <span className="text-sm font-semibold text-[#111827] block truncate">
                          {service.name}
                        </span>
                        <span className="text-xs text-[#6B7280] tabular-nums">
                          {service.duration}
                        </span>
                      </div>
                      <span className="text-sm font-bold text-[#1E5AF2] tabular-nums shrink-0">
                        {service.price}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>

            <div>
              <span className="text-xs font-semibold text-[#374151] block mb-2">
                Data
              </span>
              <div className="grid grid-cols-3 gap-2">
                {dateChoices.map((date) => (
                  <button
                    key={date}
                    type="button"
                    onClick={() => setSelectedDate(date)}
                    className={`rounded-xl border px-2.5 py-2 text-xs font-medium transition-colors cursor-pointer tabular-nums ${
                      selectedDate === date
                        ? 'border-[#1E5AF2] bg-[#1E5AF2] text-white'
                        : 'border-[#E5E7EB] text-[#374151] hover:bg-[#F9FAFB]'
                    }`}
                  >
                    {date.replace(', 2026', '')}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <span className="text-xs font-semibold text-[#374151] block mb-2">
                Horário disponível
              </span>
              <div className="flex flex-wrap gap-2">
                {AVAILABLE_TIME_SLOTS.map((slot) => (
                  <button
                    key={slot}
                    type="button"
                    onClick={() => setSelectedTime(slot)}
                    className={`h-9 px-3 rounded-xl border text-xs font-semibold tabular-nums transition-colors cursor-pointer ${
                      selectedTime === slot
                        ? 'border-[#1E5AF2] bg-[#1E5AF2] text-white'
                        : 'border-[#E5E7EB] text-[#374151] hover:bg-[#F9FAFB]'
                    }`}
                  >
                    {slot}
                  </button>
                ))}
              </div>
            </div>

            <div className="border-t border-[#E5E7EB] pt-4 flex items-center justify-between text-xs text-[#4B5563]">
              <span>Especialista selecionado</span>
              <span className="font-bold text-[#111827]">
                {selectedSpecialist.fullName}
              </span>
            </div>

            <button
              type="button"
              onClick={handleSubmitBooking}
              className="w-full h-12 rounded-[12px] font-display font-semibold text-[15px] text-white shadow-[0_8px_20px_rgba(22,77,168,0.28)] hover:brightness-110 active:scale-[0.985] transition-all cursor-pointer"
              style={{
                background: 'linear-gradient(180deg, #2D8AF8 0%, #164DA8 100%)',
              }}
            >
              Agendar
            </button>
          </div>
        </aside>
      </div>

      {/* Mobile Sticky Bottom CTA Bar (Matching Screen 2 Prototype) */}
      <div className="lg:hidden fixed bottom-0 left-0 right-0 z-30 bg-white/95 backdrop-blur-md border-t border-[#E5E7EB] px-5 pt-3 pb-4">
        <button
          type="button"
          onClick={() => setShowBookingSheet(true)}
          className="w-full h-12 rounded-[12px] font-display font-semibold text-[15px] text-white shadow-[0_8px_20px_rgba(22,77,168,0.3)] active:scale-[0.985] transition-transform cursor-pointer"
          style={{
            background: 'linear-gradient(180deg, #2D8AF8 0%, #164DA8 100%)',
          }}
        >
          Agendar
        </button>
      </div>

      {/* Mobile Booking Confirmation Bottom Sheet */}
      {showBookingSheet && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="mobile-booking-title"
          className="lg:hidden fixed inset-0 z-50 flex items-end bg-black/55 backdrop-blur-xs"
        >
          <div className="w-full rounded-t-[26px] bg-white px-5 pt-3 pb-6 max-h-[88dvh] overflow-y-auto">
            <div
              className="w-10 h-1 rounded-full bg-[#CBD5E1] mx-auto mb-3"
              aria-hidden="true"
            />
            <div className="flex items-center justify-between">
              <h2
                id="mobile-booking-title"
                className="font-display text-lg font-bold text-[#111827]"
              >
                Confirmar Agendamento
              </h2>
              <button
                type="button"
                onClick={() => setShowBookingSheet(false)}
                aria-label="Fechar seleção de horário"
                className="min-w-[44px] min-h-[44px] -mr-2 flex items-center justify-center text-[#6B7280]"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="mt-4 space-y-4">
              <div>
                <span className="text-xs font-semibold text-[#374151] block mb-2">
                  Serviço
                </span>
                <div className="space-y-2">
                  {SERVICE_OPTIONS.slice(0, 3).map((service) => (
                    <button
                      key={service.id}
                      type="button"
                      onClick={() => setSelectedServiceId(service.id)}
                      className={`w-full flex items-center justify-between rounded-xl border px-3.5 py-2.5 text-left ${
                        service.id === selectedServiceId
                          ? 'border-[#1E5AF2] bg-[#F4F8FF]'
                          : 'border-[#E5E7EB]'
                      }`}
                    >
                      <span className="text-sm font-semibold text-[#111827]">
                        {service.name}
                      </span>
                      <span className="text-sm font-bold text-[#1E5AF2] tabular-nums">
                        {service.price}
                      </span>
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <span className="text-xs font-semibold text-[#374151] flex items-center gap-1.5 mb-2">
                  <Calendar className="w-3.5 h-3.5 text-[#1E5AF2]" />
                  Data
                </span>
                <div className="grid grid-cols-3 gap-2">
                  {dateChoices.map((date) => (
                    <button
                      key={date}
                      type="button"
                      onClick={() => setSelectedDate(date)}
                      className={`rounded-xl border py-2 px-2 text-xs font-medium tabular-nums ${
                        selectedDate === date
                          ? 'border-[#1E5AF2] bg-[#1E5AF2] text-white'
                          : 'border-[#E5E7EB] text-[#374151]'
                      }`}
                    >
                      {date.replace(', 2026', '')}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <span className="text-xs font-semibold text-[#374151] flex items-center gap-1.5 mb-2">
                  <Clock className="w-3.5 h-3.5 text-[#1E5AF2]" />
                  Horário
                </span>
                <div className="flex flex-wrap gap-2">
                  {AVAILABLE_TIME_SLOTS.map((slot) => (
                    <button
                      key={slot}
                      type="button"
                      onClick={() => setSelectedTime(slot)}
                      className={`h-9 px-3 rounded-xl border text-xs font-semibold tabular-nums ${
                        selectedTime === slot
                          ? 'border-[#1E5AF2] bg-[#1E5AF2] text-white'
                          : 'border-[#E5E7EB] text-[#374151]'
                      }`}
                    >
                      {slot}
                    </button>
                  ))}
                </div>
              </div>

              <button
                type="button"
                onClick={handleSubmitBooking}
                className="w-full h-12 rounded-[12px] font-display font-semibold text-[15px] text-white flex items-center justify-center gap-2 shadow-[0_8px_20px_rgba(22,77,168,0.3)]"
                style={{
                  background:
                    'linear-gradient(180deg, #2D8AF8 0%, #164DA8 100%)',
                }}
              >
                <Check className="w-4 h-4" aria-hidden="true" />
                <span>Confirmar com {selectedSpecialist.shortName}</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
