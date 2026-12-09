'use client';

import { useState } from 'react';
import Image from 'next/image';
import {
  ArrowLeft,
  Calendar as CalendarIcon,
  Check,
  ChevronLeft,
  ChevronRight,
  CreditCard,
  Download,
  FileText,
  MapPin,
  Scissors,
  ShieldCheck,
  ShoppingBag,
  Star,
} from 'lucide-react';
import {
  DEFAULT_TIME_SLOTS,
  formatAppointmentDateLabel,
  generateCalendarDays,
} from '@/lib/checkout';
import { CreateAppointmentInput } from '@/lib/booking';
import { useNextCutStore } from '@/components/NextCutStoreProvider';
import { PAYMENT_METHOD_LABELS, calculateDynamicCheckout } from '@/lib/saas';
import type { PaymentMethodId } from '@/types/domain';

export type CheckoutStep = 'book' | 'detail' | 'invoice';

interface BookingCheckoutViewProps {
  userName?: string;
  initialStep?: CheckoutStep;
  onStepChange?: (step: CheckoutStep) => void;
  onBack: () => void;
  onBookingComplete?: (input: CreateAppointmentInput) => void;
  onViewAppointments: () => void;
  onOpenSaasSetup?: () => void;
}

const BANNER_PATTERN_SRC = '/assets/aistudio/foto-banner-nextcut_57bc93a7.jpg';

export default function BookingCheckoutView({
  userName = 'Novo Cliente',
  initialStep = 'book',
  onStepChange,
  onBack,
  onBookingComplete,
  onViewAppointments,
  onOpenSaasSetup,
}: BookingCheckoutViewProps) {
  const { db, bookingDraft, createBooking } = useNextCutStore();

  // Step state
  const [step, setStepState] = useState<CheckoutStep>(initialStep);

  const setStep = (nextStep: CheckoutStep) => {
    setStepState(nextStep);
    onStepChange?.(nextStep);
  };

  const activeServices = db.services.filter((s) => s.active);
  const availableServices =
    activeServices.length > 0 ? activeServices : db.services;

  // Calendar state (defaults to October 2026, day 15 selected as in prototype)
  const [currentYear, setCurrentYear] = useState(2026);
  const [currentMonthIndex, setCurrentMonthIndex] = useState(9); // October
  const [selectedDay, setSelectedDay] = useState(15);

  // Time slot state (defaults to 08:00 as in prototype)
  const [selectedTime, setSelectedTime] = useState('08:00');

  // Selected services & specialist (zeroed when no items exist yet)
  const [selectedServiceIds, setSelectedServiceIds] = useState<string[]>(() =>
    bookingDraft.serviceIds?.length
      ? bookingDraft.serviceIds
      : availableServices[0]
        ? [availableServices[0].id]
        : []
  );
  const [selectedBarberId, setSelectedBarberId] = useState<string>(
    bookingDraft.specialistId || db.barbers[0]?.id || ''
  );
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethodId>('pix');

  // Coupon state (starts clean without pre-filled coupon)
  const [couponInput, setCouponInput] = useState('');
  const [appliedCouponCode, setAppliedCouponCode] = useState('');
  const [couponError, setCouponError] = useState<string | null>(null);

  // Payment processing state
  const [isProcessingPayment, setIsProcessingPayment] = useState(false);
  const [downloadSuccess, setDownloadSuccess] = useState(false);

  const monthNames = [
    'Janeiro',
    'Fevereiro',
    'Março',
    'Abril',
    'Maio',
    'Junho',
    'Julho',
    'Agosto',
    'Setembro',
    'Outubro',
    'Novembro',
    'Dezembro',
  ];

  const currentMonthName = monthNames[currentMonthIndex] || 'Outubro';
  const calendarDays = generateCalendarDays(currentYear, currentMonthIndex);

  const selectedBarber =
    db.barbers.find((b) => b.id === selectedBarberId) ?? db.barbers[0];
  const sampleActiveCoupon = db.coupons.find((c) => c.active);
  const isReadyToBook = availableServices.length > 0 && db.barbers.length > 0;

  const summary = calculateDynamicCheckout(
    availableServices,
    selectedServiceIds,
    appliedCouponCode,
    db.coupons
  );

  const formattedDateTime = formatAppointmentDateLabel(
    selectedDay,
    selectedTime,
    currentMonthName,
    currentYear
  );

  const handlePrevMonth = () => {
    if (currentMonthIndex === 0) {
      setCurrentMonthIndex(11);
      setCurrentYear((y) => y - 1);
    } else {
      setCurrentMonthIndex((m) => m - 1);
    }
  };

  const handleNextMonth = () => {
    if (currentMonthIndex === 11) {
      setCurrentMonthIndex(0);
      setCurrentYear((y) => y + 1);
    } else {
      setCurrentMonthIndex((m) => m + 1);
    }
  };

  const toggleService = (id: string) => {
    setSelectedServiceIds((prev) => {
      if (prev.includes(id)) {
        if (prev.length <= 1) return prev; // keep at least 1 service
        return prev.filter((item) => item !== id);
      }
      return [...prev, id];
    });
  };

  const handleApplyCoupon = (e: React.FormEvent) => {
    e.preventDefault();
    setCouponError(null);
    const code = couponInput.trim().toUpperCase();
    if (!code) {
      setAppliedCouponCode('');
      return;
    }
    const testSummary = calculateDynamicCheckout(
      availableServices,
      selectedServiceIds,
      code,
      db.coupons
    );
    if (!testSummary.appliedCoupon) {
      setCouponError('Cupom inválido, inativo ou expirado.');
      return;
    }
    setAppliedCouponCode(code);
  };

  const handlePayNow = async () => {
    if (!selectedBarber || summary.items.length === 0) return;
    setIsProcessingPayment(true);
    await new Promise((resolve) => setTimeout(resolve, 450));

    const dateLabel = `${selectedDay} de ${currentMonthName}, ${currentYear}`;
    const shortDateTimeLabel = `${selectedDay} de ${currentMonthName.slice(0, 3)} - ${selectedTime}`;

    await createBooking({
      clientName: userName,
      serviceIds: selectedServiceIds,
      barberId: selectedBarber.id,
      dateLabel,
      shortDateTimeLabel,
      timeLabel: selectedTime,
      couponCode: appliedCouponCode,
      paymentMethod,
      source: 'client_app',
    });

    const primaryService = summary.items[0]?.name || 'Atendimento';
    onBookingComplete?.({
      serviceName: primaryService,
      specialistName: selectedBarber.shortName,
      dateLabel,
      timeLabel: selectedTime,
      category: summary.items[0]?.bookingCategory || 'cortes',
      imageSrc: summary.items[0]?.imageSrc || db.shop.heroImageSrc,
    });

    setIsProcessingPayment(false);
    setStep('invoice');
  };

  const handleDownloadInvoice = () => {
    setDownloadSuccess(true);
    const invoiceText = `
=============================================
FATURA NEXTCUT - COMPROVANTE DE AGENDAMENTO
=============================================
Estabelecimento: ${db.shop.name}
Profissional: ${selectedBarber?.name || 'Equipe da Barbearia'}
Endereço: ${db.shop.address}
Data: ${formattedDateTime}
Método: ${PAYMENT_METHOD_LABELS[paymentMethod]}

Serviços Contratados:
${summary.items.map((i) => ` - ${i.name}: $${i.standardPrice}.00`).join('\n')}

Subtotal: $${summary.subtotal}.00
${summary.discount > 0 ? `Desconto (${appliedCouponCode}): -$${summary.discount}.00\n` : ''}Total Pago: $${summary.total}.00
Status: Agendamento Concluído e Confirmado
=============================================
NextCut — Agendamento Inteligente para Barbearias
    `.trim();

    const blob = new Blob([invoiceText], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `Fatura-NextCut-${selectedDay}${currentMonthName}.txt`;
    a.click();
    URL.revokeObjectURL(url);

    setTimeout(() => setDownloadSuccess(false), 3000);
  };

  // Stepper Header for Desktop SaaS
  const renderDesktopStepper = () => (
    <div className="hidden lg:flex items-center justify-between mb-6 pb-4 border-b border-[#E5E7EB]">
      <div>
        <h1 className="font-display text-2xl font-bold text-[#111827]">
          Agendamento &amp; Pagamento
        </h1>
        <p className="text-xs text-[#6B7280]">
          Selecione data, horário, serviços e confira os detalhes do pedido
        </p>
      </div>

      <div className="flex items-center gap-2">
        <button
          type="button"
          onClick={() => setStep('book')}
          className={`flex items-center gap-2 px-3 py-1.5 rounded-xl text-xs font-semibold transition-colors cursor-pointer ${
            step === 'book'
              ? 'bg-[#1E5AF2] text-white shadow-xs'
              : 'bg-white text-[#4B5563] border border-[#E5E7EB] hover:bg-[#F9FAFB]'
          }`}
        >
          <span>1. Data e Serviços</span>
        </button>
        <span className="text-[#CBD5E1]">→</span>
        <button
          type="button"
          onClick={() => {
            if (isReadyToBook && summary.items.length > 0 && selectedBarber) {
              setStep('detail');
            }
          }}
          disabled={!isReadyToBook || summary.items.length === 0}
          className={`flex items-center gap-2 px-3 py-1.5 rounded-xl text-xs font-semibold transition-colors cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed ${
            step === 'detail'
              ? 'bg-[#1E5AF2] text-white shadow-xs'
              : 'bg-white text-[#4B5563] border border-[#E5E7EB] hover:bg-[#F9FAFB]'
          }`}
        >
          <span>2. Detalhes &amp; Cupom</span>
        </button>
        <span className="text-[#CBD5E1]">→</span>
        <button
          type="button"
          onClick={() => {
            if (isReadyToBook && summary.items.length > 0 && selectedBarber) {
              setStep('invoice');
            }
          }}
          disabled={!isReadyToBook || summary.items.length === 0}
          className={`flex items-center gap-2 px-3 py-1.5 rounded-xl text-xs font-semibold transition-colors cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed ${
            step === 'invoice'
              ? 'bg-[#10B981] text-white shadow-xs'
              : 'bg-white text-[#4B5563] border border-[#E5E7EB] hover:bg-[#F9FAFB]'
          }`}
        >
          <span>3. Fatura</span>
        </button>
      </div>
    </div>
  );

  // SCREEN 1: BOOK APPOINTMENT
  const renderBookScreen = () => (
    <div className="bg-white lg:rounded-[26px] lg:border lg:border-[#E5E7EB] lg:shadow-sm overflow-hidden max-w-[430px] mx-auto lg:max-w-none">
      {/* Mobile Top Header Bar */}
      <div className="flex items-center justify-between px-4 pt-5 pb-3 border-b border-[#F1F5F9] lg:hidden">
        <button
          type="button"
          onClick={onBack}
          aria-label="Voltar"
          className="w-10 h-10 -ml-1 rounded-xl flex items-center justify-center text-[#1F2937] hover:bg-[#F3F4F6] transition-colors cursor-pointer"
        >
          <ArrowLeft className="w-5 h-5" aria-hidden="true" />
        </button>
        <h1 className="font-display text-[17px] font-bold text-[#1F2937]">
          Agendar Horário
        </h1>
        <div className="w-10" aria-hidden="true" />
      </div>

      {!isReadyToBook ? (
        <div className="p-8 sm:p-10 text-center space-y-4">
          <div className="w-14 h-14 mx-auto rounded-2xl bg-[#EEF4FF] text-[#1E5AF2] flex items-center justify-center">
            <Scissors className="w-7 h-7" />
          </div>
          <div className="max-w-md mx-auto space-y-1.5">
            <h2 className="font-display text-lg font-bold text-[#111827]">
              Configure sua Barbearia do Zero antes de Agendar
            </h2>
            <p className="text-xs text-[#64748B] leading-relaxed">
              O sistema iniciou completamente zerado. Falta cadastrar{' '}
              <strong>
                {[
                  db.barbers.length === 0 ? 'pelo menos 1 barbeiro' : null,
                  availableServices.length === 0
                    ? 'pelo menos 1 serviço ativo'
                    : null,
                ]
                  .filter(Boolean)
                  .join(' e ')}
              </strong>{' '}
              no Painel SaaS para liberar o agendamento.
            </p>
          </div>
          <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
            {onOpenSaasSetup && (
              <button
                type="button"
                onClick={onOpenSaasSetup}
                className="h-11 px-5 rounded-xl bg-[#1E5AF2] text-white text-xs font-semibold hover:bg-[#194ED6] cursor-pointer"
              >
                Ir para Painel SaaS e Configurar
              </button>
            )}
            <button
              type="button"
              onClick={onBack}
              className="h-11 px-5 rounded-xl border border-[#CBD5E1] text-xs font-semibold text-[#374151] hover:bg-[#F8FAFC] cursor-pointer"
            >
              Voltar
            </button>
          </div>
        </div>
      ) : (
        <div className="p-5 lg:p-7 lg:grid lg:grid-cols-12 lg:gap-8 items-start">
        {/* Left Column: Calendar & Time Slots */}
        <div className="lg:col-span-7 space-y-6">
          {/* Escolha uma data */}
          <div>
            <h2 className="font-display text-[15px] font-bold text-[#1F2937] mb-3">
              Escolha uma data
            </h2>

            {/* Month Navigator pill */}
            <div className="h-11 rounded-2xl bg-[#DCEBFF] px-3.5 flex items-center justify-between">
              <button
                type="button"
                onClick={handlePrevMonth}
                aria-label="Mês anterior"
                className="w-8 h-8 rounded-lg flex items-center justify-center text-[#1E5AF2] hover:bg-white/40 transition-colors cursor-pointer"
              >
                <ChevronLeft className="w-4 h-4" />
              </button>
              <span className="font-display text-sm font-bold text-[#1E5AF2]">
                {currentMonthName} {currentYear}
              </span>
              <button
                type="button"
                onClick={handleNextMonth}
                aria-label="Próximo mês"
                className="w-8 h-8 rounded-lg flex items-center justify-center text-[#1E5AF2] hover:bg-white/40 transition-colors cursor-pointer"
              >
                <ChevronRight className="w-4 h-4" />
              </button>
            </div>

            {/* Days of week header */}
            <div className="grid grid-cols-7 text-center mt-3 text-[11.5px] font-semibold text-[#94A3B8]">
              <span>Dom</span>
              <span>Seg</span>
              <span>Ter</span>
              <span>Qua</span>
              <span>Qui</span>
              <span>Sex</span>
              <span>Sáb</span>
            </div>

            {/* Calendar grid */}
            <div className="grid grid-cols-7 gap-y-1.5 gap-x-1 text-center mt-2">
              {calendarDays.map((d, index) => {
                const isSelected = d.isCurrentMonth && d.day === selectedDay;
                return (
                  <button
                    key={`${d.dateKey}-${index}`}
                    type="button"
                    onClick={() => {
                      if (d.isCurrentMonth) setSelectedDay(d.day);
                    }}
                    disabled={!d.isCurrentMonth}
                    className={`h-9 w-9 mx-auto rounded-full flex items-center justify-center text-xs font-semibold transition-all cursor-pointer ${
                      isSelected
                        ? 'bg-[#3898FF] text-white shadow-sm font-bold scale-105'
                        : d.isCurrentMonth
                          ? 'text-[#1F2937] hover:bg-[#F1F5F9]'
                          : 'text-[#CBD5E1] cursor-default'
                    }`}
                  >
                    {d.formatted}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Selecione um Horario */}
          <div>
            <h2 className="font-display text-[15px] font-bold text-[#1F2937] mb-3">
              Selecione um Horario
            </h2>
            <div className="grid grid-cols-4 gap-2">
              {DEFAULT_TIME_SLOTS.map((slot) => {
                const isBlocked =
                  !slot.available || db.blockedTimeSlots.includes(slot.time);
                const isSelected = selectedTime === slot.time && !isBlocked;
                return (
                  <button
                    key={slot.time}
                    type="button"
                    disabled={isBlocked}
                    onClick={() => setSelectedTime(slot.time)}
                    className={`h-9 rounded-xl border text-xs font-semibold tabular-nums transition-all cursor-pointer ${
                      isSelected
                        ? 'border-[#3898FF] bg-[#3898FF] text-white shadow-xs'
                        : !isBlocked
                          ? 'border-[#93C5FD] text-[#2563EB] bg-[#EFF6FF] hover:bg-[#DBEAFE]'
                          : 'border-[#E2E8F0] text-[#CBD5E1] bg-[#F8FAFC] cursor-not-allowed line-through opacity-70'
                    }`}
                  >
                    {slot.time}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Escolha o Profissional */}
          <div>
            <h2 className="font-display text-[15px] font-bold text-[#1F2937] mb-3">
              Escolha o Profissional
            </h2>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
              {db.barbers.map((barber) => {
                const active = barber.id === selectedBarber?.id;
                return (
                  <button
                    key={barber.id}
                    type="button"
                    onClick={() => setSelectedBarberId(barber.id)}
                    className={`rounded-xl border p-2.5 flex items-center gap-2 text-left transition-colors cursor-pointer ${
                      active
                        ? 'border-[#1E5AF2] bg-[#EEF4FF]'
                        : 'border-[#E5E7EB] hover:bg-[#F8FAFC]'
                    }`}
                  >
                    <div className="w-8 h-8 rounded-full overflow-hidden shrink-0">
                      <Image
                        src={barber.avatarSrc}
                        alt={barber.name}
                        width={32}
                        height={32}
                        referrerPolicy="no-referrer"
                        className="w-full h-full object-cover object-top"
                      />
                    </div>
                    <div className="min-w-0">
                      <p className="text-xs font-bold text-[#111827] truncate">
                        {barber.shortName}
                      </p>
                      <p className="text-[10px] text-[#64748B] truncate">
                        {barber.rating.toFixed(1)} ★
                      </p>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        {/* Right Column: Escolha um Serviço & Extrato de Pagamento */}
        <div className="lg:col-span-5 space-y-6 mt-6 lg:mt-0">
          {/* Escolha um Serviço */}
          <div>
            <h2 className="font-display text-[15px] font-bold text-[#1F2937] mb-3">
              Escolha um Serviço
            </h2>
            <div className="grid grid-cols-4 gap-2">
              {availableServices.slice(0, 8).map((srv) => {
                const isSelected = selectedServiceIds.includes(srv.id);
                return (
                  <button
                    key={srv.id}
                    type="button"
                    onClick={() => toggleService(srv.id)}
                    className="flex flex-col items-center text-center group cursor-pointer"
                  >
                    <div className="relative">
                      <div
                        className={`w-14 h-14 rounded-full overflow-hidden border-2 transition-all ${
                          isSelected
                            ? 'border-[#1E5AF2] ring-2 ring-[#BFDBFE]'
                            : 'border-transparent group-hover:border-[#94A3B8]'
                        }`}
                      >
                        <Image
                          src={srv.imageSrc}
                          alt={srv.name}
                          width={56}
                          height={56}
                          referrerPolicy="no-referrer"
                          className="w-full h-full object-cover"
                        />
                      </div>
                      {isSelected && (
                        <span className="absolute inset-0 bg-[#0F172A]/45 rounded-full flex items-center justify-center text-white">
                          <Check className="w-5 h-5 stroke-[3]" />
                        </span>
                      )}
                    </div>
                    <span className="mt-1.5 text-[11px] font-semibold text-[#1F2937] leading-tight line-clamp-2">
                      {srv.shortName}
                    </span>
                    <span className="text-[11px] font-bold text-[#64748B] tabular-nums">
                      ${srv.standardPrice}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Extrato de pagamento */}
          <div className="rounded-2xl bg-[#F8FAFC] border border-[#E2E8F0] p-4">
            <h3 className="font-display text-[14px] font-bold text-[#1F2937] mb-3">
              Extrato de pagamento
            </h3>
            <div className="space-y-2">
              {summary.items.map((item) => (
                <div
                  key={item.id}
                  className="flex items-center justify-between text-xs text-[#475569]"
                >
                  <span>{item.name}</span>
                  <span className="font-semibold text-[#1F2937] tabular-nums">
                    ${item.standardPrice}
                  </span>
                </div>
              ))}
            </div>

            <div className="my-3 border-b border-dashed border-[#CBD5E1]" />

            <div className="flex items-center justify-between font-display">
              <span className="text-xs font-semibold text-[#1F2937]">
                Valor total
              </span>
              <span className="text-base font-bold text-[#1F2937] tabular-nums">
                ${summary.subtotal}
              </span>
            </div>
          </div>

          {/* Detalhes do Serviço Button */}
          <button
            type="button"
            onClick={() => {
              if (summary.items.length > 0 && selectedBarber) {
                setStep('detail');
              }
            }}
            disabled={summary.items.length === 0 || !selectedBarber}
            className="w-full h-12 rounded-[12px] font-display font-semibold text-[15px] text-white flex items-center justify-center gap-2 shadow-[0_8px_20px_rgba(22,77,168,0.28)] hover:brightness-110 active:scale-[0.985] transition-all cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
            style={{
              background: 'linear-gradient(180deg, #2D8AF8 0%, #164DA8 100%)',
            }}
          >
            <span>Detalhes do Serviço</span>
            <FileText className="w-4 h-4" aria-hidden="true" />
          </button>
        </div>
      </div>
      )}
    </div>
  );

  // SCREEN 2: DETAIL APPOINTMENT
  const renderDetailScreen = () => (
    <div className="bg-white lg:rounded-[26px] lg:border lg:border-[#E5E7EB] lg:shadow-sm overflow-hidden max-w-[430px] mx-auto lg:max-w-none">
      {/* Navy Barbershop Hero with Blue Pattern */}
      <div className="relative bg-[#141E6B] text-white overflow-hidden">
        {/* Barber pattern texture overlay */}
        <div className="absolute inset-0 opacity-20 pointer-events-none mix-blend-screen">
          <Image
            src={BANNER_PATTERN_SRC}
            alt=""
            fill
            priority
            sizes="100vw"
            referrerPolicy="no-referrer"
            className="object-cover"
          />
        </div>

        {/* Top Header */}
        <div className="relative z-10 flex items-center gap-3 px-4 pt-5 pb-3 border-b border-white/10">
          <button
            type="button"
            onClick={() => setStep('book')}
            aria-label="Voltar para seleção de horário"
            className="w-10 h-10 -ml-1 rounded-xl flex items-center justify-center text-white hover:bg-white/12 transition-colors cursor-pointer"
          >
            <ArrowLeft className="w-5 h-5" aria-hidden="true" />
          </button>
          <h1 className="font-display text-[17px] font-bold text-white">
            Detalhes do Agendamento
          </h1>
        </div>

        {/* Barbershop Identity Card inside Hero */}
        <div className="relative z-10 px-5 pt-4 pb-10 flex items-center gap-3.5">
          <div className="w-14 h-14 rounded-xl overflow-hidden border border-white/20 shrink-0 shadow-md">
            <Image
              src={db.shop.heroImageSrc}
              alt={db.shop.name}
              width={56}
              height={56}
              referrerPolicy="no-referrer"
              className="w-full h-full object-cover"
            />
          </div>
          <div className="min-w-0">
            <h2 className="font-display text-base font-bold text-white truncate">
              {db.shop.name}
            </h2>
            <p className="text-xs text-white/80 flex items-center gap-1 mt-0.5 truncate">
              <MapPin className="w-3.5 h-3.5 text-[#3898FF] shrink-0" />
              <span className="truncate">{db.shop.address}</span>
            </p>
            <p className="text-xs text-white/90 flex items-center gap-1 mt-0.5 font-semibold">
              <Star className="w-3.5 h-3.5 fill-[#F59E0B] text-[#F59E0B]" />
              <span>
                {db.shop.rating > 0
                  ? `${db.shop.rating.toFixed(1)} (${db.shop.reviewCount})`
                  : `Novo · ${db.shop.openHoursLabel}`}
              </span>
            </p>
          </div>
        </div>
      </div>

      {/* Floating White Content Sheet */}
      <div className="relative z-20 -mt-5 bg-white rounded-t-[28px] lg:rounded-t-none px-5 pt-6 pb-8 space-y-6">
        {/* Data e Hora */}
        <div>
          <div className="flex items-center gap-2 text-xs font-semibold text-[#1F2937] mb-1">
            <CalendarIcon className="w-4 h-4 text-[#1E5AF2]" />
            <span>Data e Hora</span>
          </div>
          <p className="text-sm font-semibold text-[#111827] pl-6">
            {formattedDateTime}
          </p>
        </div>

        {/* Serviços selecionados */}
        <div>
          <div className="flex items-center gap-2 text-xs font-semibold text-[#1F2937] mb-2.5">
            <Scissors className="w-4 h-4 text-[#1E5AF2]" />
            <span>Serviços selecionados</span>
          </div>

          <div className="space-y-3 pl-1">
            {summary.items.map((item) => (
              <div
                key={item.id}
                className="flex items-center justify-between gap-3"
              >
                <div className="flex items-center gap-3 min-w-0">
                  <div className="w-11 h-11 rounded-full overflow-hidden shrink-0 border border-[#E5E7EB]">
                    <Image
                      src={item.imageSrc}
                      alt={item.name}
                      width={44}
                      height={44}
                      referrerPolicy="no-referrer"
                      className="w-full h-full object-cover"
                    />
                  </div>
                  <div className="min-w-0">
                    <p className="text-sm font-bold text-[#111827] truncate">
                      {item.name}
                    </p>
                    <p className="text-xs text-[#64748B] truncate">
                      {item.description}
                    </p>
                  </div>
                </div>
                <span className="font-display text-sm font-bold text-[#111827] tabular-nums shrink-0">
                  ${item.standardPrice}
                </span>
              </div>
            ))}
          </div>
        </div>

        {/* Forma de Pagamento */}
        <div>
          <span className="flex items-center gap-2 text-xs font-semibold text-[#1F2937] mb-2">
            <CreditCard className="w-4 h-4 text-[#1E5AF2]" />
            <span>Forma de Pagamento</span>
          </span>
          <div className="grid grid-cols-2 gap-2">
            {(Object.keys(PAYMENT_METHOD_LABELS) as PaymentMethodId[]).map(
              (methodId) => {
                const active = paymentMethod === methodId;
                return (
                  <button
                    key={methodId}
                    type="button"
                    onClick={() => setPaymentMethod(methodId)}
                    className={`h-10 px-3 rounded-xl border text-xs font-semibold text-left truncate cursor-pointer ${
                      active
                        ? 'border-[#1E5AF2] bg-[#EEF4FF] text-[#141E6B]'
                        : 'border-[#E5E7EB] text-[#475569] hover:bg-[#F8FAFC]'
                    }`}
                  >
                    {PAYMENT_METHOD_LABELS[methodId]}
                  </button>
                );
              }
            )}
          </div>
        </div>

        {/* Use um Cupom (Opcional) */}
        <div>
          <label
            htmlFor="coupon-code-input"
            className="block text-xs font-semibold text-[#1F2937] mb-2"
          >
            Use um Cupom (Opcional)
          </label>
          <form onSubmit={handleApplyCoupon} className="flex gap-2">
            <div className="relative flex-1">
              <div className="absolute left-3 top-1/2 -translate-y-1/2 text-[#3898FF]">
                <ShieldCheck className="w-4 h-4" />
              </div>
              <input
                id="coupon-code-input"
                type="text"
                value={couponInput}
                onChange={(e) => setCouponInput(e.target.value)}
                placeholder={
                  sampleActiveCoupon?.code || 'Digite um cupom ativo'
                }
                className="w-full h-11 pl-9 pr-3 rounded-xl border border-[#CBD5E1] text-xs font-semibold uppercase tracking-wider text-[#1F2937] placeholder:text-[#94A3B8] outline-none focus:border-[#1E5AF2]"
              />
            </div>
            <button
              type="submit"
              className="h-11 px-5 rounded-xl bg-[#3898FF] hover:bg-[#2563EB] text-white text-xs font-semibold transition-colors cursor-pointer shrink-0"
            >
              Aplicar
            </button>
          </form>

          {summary.appliedCoupon ? (
            <p className="mt-1.5 text-xs text-[#15803D] flex items-center gap-1 font-medium">
              <Check className="w-3.5 h-3.5 stroke-[2.5]" />
              <span>O cupom está ativo (-${summary.discount})</span>
            </p>
          ) : couponError ? (
            <p className="mt-1.5 text-xs text-[#DC2626]">{couponError}</p>
          ) : sampleActiveCoupon ? (
            <p className="mt-1.5 text-[11px] text-[#94A3B8]">
              Dica: use{' '}
              <strong className="text-[#3898FF]">
                {sampleActiveCoupon.code}
              </strong>{' '}
              ({sampleActiveCoupon.label})
            </p>
          ) : (
            <p className="mt-1.5 text-[11px] text-[#94A3B8]">
              Nenhum cupom ativo cadastrado — crie cupons promocionais no Painel SaaS.
            </p>
          )}
        </div>

        {/* Receita de Pagamento */}
        <div className="pt-2">
          <h3 className="font-display text-sm font-bold text-[#1F2937] mb-3">
            Receita de Pagamento
          </h3>

          <div className="space-y-2 text-xs">
            {summary.items.map((item) => (
              <div
                key={item.id}
                className="flex items-center justify-between text-[#475569]"
              >
                <span>{item.name}</span>
                <span className="font-semibold text-[#1F2937] tabular-nums">
                  ${item.standardPrice}
                </span>
              </div>
            ))}

            {summary.discount > 0 && (
              <div className="flex items-center justify-between text-[#15803D] font-medium">
                <span>Cupom de Desconto</span>
                <span className="tabular-nums">-${summary.discount}</span>
              </div>
            )}
          </div>

          <div className="my-3 border-b border-dashed border-[#CBD5E1]" />

          <div className="flex items-center justify-between font-display">
            <span className="text-sm font-semibold text-[#1F2937]">
              Valor Total
            </span>
            <span className="text-lg font-bold text-[#1F2937] tabular-nums">
              ${summary.total}
            </span>
          </div>
        </div>

        {/* Pagar Agora Button */}
        <button
          type="button"
          onClick={handlePayNow}
          disabled={isProcessingPayment}
          className="w-full h-12 rounded-[12px] font-display font-semibold text-[15px] text-white flex items-center justify-center gap-2 shadow-[0_8px_20px_rgba(22,77,168,0.28)] hover:brightness-110 active:scale-[0.985] transition-all cursor-pointer disabled:opacity-60"
          style={{
            background: 'linear-gradient(180deg, #2D8AF8 0%, #164DA8 100%)',
          }}
        >
          <span>{isProcessingPayment ? 'Processando...' : 'Pagar Agora'}</span>
          <ShoppingBag className="w-4 h-4" aria-hidden="true" />
        </button>
      </div>
    </div>
  );

  // SCREEN 3: INVOICE / FATURA
  const renderInvoiceScreen = () => (
    <div className="bg-white lg:rounded-[26px] lg:border lg:border-[#E5E7EB] lg:shadow-sm overflow-hidden max-w-[430px] mx-auto lg:max-w-none">
      {/* Navy Pattern Hero */}
      <div className="relative bg-[#141E6B] text-white overflow-hidden pb-12">
        <div className="absolute inset-0 opacity-20 pointer-events-none mix-blend-screen">
          <Image
            src={BANNER_PATTERN_SRC}
            alt=""
            fill
            priority
            sizes="100vw"
            referrerPolicy="no-referrer"
            className="object-cover"
          />
        </div>

        {/* Top Header */}
        <div className="relative z-10 flex items-center gap-3 px-4 pt-5 pb-3 border-b border-white/10">
          <button
            type="button"
            onClick={() => setStep('detail')}
            aria-label="Voltar para detalhes"
            className="w-10 h-10 -ml-1 rounded-xl flex items-center justify-center text-white hover:bg-white/12 transition-colors cursor-pointer"
          >
            <ArrowLeft className="w-5 h-5" aria-hidden="true" />
          </button>
          <h1 className="font-display text-[17px] font-bold text-white">
            Fatura
          </h1>
        </div>

        {/* Giant White Scalloped Medallion with Checkmark */}
        <div className="relative z-10 pt-6 pb-4 flex flex-col items-center text-center px-6">
          <div className="relative flex items-center justify-center">
            {/* Scalloped badge background */}
            <div className="w-20 h-20 rounded-full bg-white shadow-xl flex items-center justify-center relative">
              <span className="w-12 h-12 rounded-full bg-[#1E5AF2] text-white flex items-center justify-center shadow-inner">
                <Check className="w-7 h-7 stroke-[3.5]" />
              </span>
            </div>
          </div>

          <h2 className="mt-4 font-display text-[22px] font-bold text-white">
            Agendamento Concluído
          </h2>
          <p className="mt-1 text-xs text-white/80 max-w-[280px] leading-relaxed">
            Verifique imediatamente o menu de reservas para obter informações
            detalhadas.
          </p>
        </div>
      </div>

      {/* Floating White Receipt Card */}
      <div className="relative z-20 -mt-6 bg-white rounded-t-[28px] lg:rounded-t-none px-5 pt-6 pb-8 space-y-6">
        {/* Shop & Service Header */}
        <div className="flex items-start justify-between gap-4">
          <div>
            <h3 className="font-display text-base font-bold text-[#111827]">
              {db.shop.name}
            </h3>
            <p className="text-xs text-[#64748B]">
              {db.shop.cityState} · {selectedBarber?.name || 'Barbearia'}
            </p>
          </div>
          <span className="text-xs font-semibold text-[#1F2937] shrink-0 text-right">
            {selectedDay} de {currentMonthName}
          </span>
        </div>

        <div className="border-t border-[#F1F5F9]" />

        {/* Informações de Pagamento */}
        <div>
          <h4 className="font-display text-sm font-bold text-[#1F2937] mb-3">
            Informações de Pagamento
          </h4>

          <div className="space-y-2 text-xs">
            {summary.items.map((item) => (
              <div
                key={item.id}
                className="flex items-center justify-between text-[#475569]"
              >
                <span>{item.name}</span>
                <span className="font-semibold text-[#1F2937] tabular-nums">
                  ${item.standardPrice}
                </span>
              </div>
            ))}

            {summary.discount > 0 && (
              <div className="flex items-center justify-between text-[#15803D] font-medium">
                <span>Cupom de Desconto</span>
                <span className="tabular-nums">-${summary.discount}</span>
              </div>
            )}
          </div>

          <div className="my-3 border-b border-dashed border-[#CBD5E1]" />

          <div className="flex items-center justify-between font-display">
            <span className="text-sm font-semibold text-[#1F2937]">Preço</span>
            <span className="text-lg font-bold text-[#1F2937] tabular-nums">
              ${summary.total}
            </span>
          </div>
        </div>

        {downloadSuccess && (
          <div
            role="status"
            className="rounded-xl bg-[#F0FDF4] border border-[#BBF7D0] p-3 text-xs font-semibold text-[#15803D] flex items-center gap-2"
          >
            <Check className="w-4 h-4 shrink-0" />
            <span>Comprovante baixado com sucesso!</span>
          </div>
        )}

        {/* Bottom Actions: Voltar & Download */}
        <div className="grid grid-cols-2 gap-3 pt-2">
          <button
            type="button"
            onClick={onViewAppointments}
            className="w-full h-12 rounded-[12px] font-display font-semibold text-[15px] text-white flex items-center justify-center shadow-[0_8px_20px_rgba(22,77,168,0.28)] hover:brightness-110 active:scale-[0.985] transition-all cursor-pointer"
            style={{
              background: 'linear-gradient(180deg, #2D8AF8 0%, #164DA8 100%)',
            }}
          >
            Voltar
          </button>

          <button
            type="button"
            onClick={handleDownloadInvoice}
            className="w-full h-12 rounded-[12px] font-display font-semibold text-[15px] text-[#1E5AF2] border-2 border-[#1E5AF2] bg-white hover:bg-[#EEF4FF] active:scale-[0.985] flex items-center justify-center gap-2 transition-all cursor-pointer"
          >
            <span>Download</span>
            <Download className="w-4 h-4" />
          </button>
        </div>
      </div>
    </div>
  );

  return (
    <div className="w-full min-h-[100dvh] lg:min-h-0 bg-[#F5F7FA] lg:bg-transparent pb-24 lg:pb-10">
      {renderDesktopStepper()}
      {step === 'book' && renderBookScreen()}
      {step === 'detail' && renderDetailScreen()}
      {step === 'invoice' && renderInvoiceScreen()}
    </div>
  );
}
