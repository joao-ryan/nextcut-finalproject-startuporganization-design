'use client';

import { useState } from 'react';
import Image from 'next/image';
import {
  ArrowLeft,
  BadgeCheck,
  Calendar,
  Check,
  CheckCircle2,
  Clock,
  CreditCard,
  MapPin,
  MessageSquare,
  MoreVertical,
  Navigation,
  Scissors,
  Search,
  Share2,
  Sparkles,
  Star,
  TableProperties,
  UserCheck,
  Users,
  X,
} from 'lucide-react';
import {
  BarberProfile,
  FEEDBACK_TAGS,
  PRICING_TABLE_CATEGORIES,
  PricingServiceRow,
  ReservationItem,
  ReservationStage,
  STAGE_METADATA,
  STAGE_ORDER,
  calculateAttendanceSummary,
  filterBarberProfiles,
  filterPricingServices,
  getStageStatusSummary,
  toggleFeedbackTag,
} from '@/lib/reservations';
import type { BarberMemberRecord } from '@/types/domain';
import {
  AppointmentItem,
  AppointmentStatus,
  filterAppointmentsByStatus,
} from '@/lib/booking';
import GoogleMapsRouteModal, {
  RouteModalDestination,
} from '@/components/GoogleMapsRouteModal';
import { useNextCutStore } from '@/components/NextCutStoreProvider';

export type ReservaSubSection =
  | 'ativa'
  | 'historico'
  | 'precos'
  | 'perfis'
  | 'fila';

interface ReservaFlowViewProps {
  googleMapsApiKey: string;
  appointments: readonly AppointmentItem[];
  onUpdateAppointmentStatus: (id: string, nextStatus: AppointmentStatus) => void;
  onOpenDetails: () => void;
  onOpenMessages: () => void;
}

const PATTERN_BG_SRC = '/assets/aistudio/foto-banner-nextcut_57bc93a7.jpg';

const CATEGORY_LABEL_MAP: Record<PricingServiceRow['category'], string> = {
  cortes: 'Cortes & Estilo',
  barba: 'Barba & Navalha',
  colorimetria: 'Colorimetria & Luzes',
  tratamentos: 'Tratamentos & Combos',
};

export default function ReservaFlowView({
  googleMapsApiKey,
  appointments,
  onUpdateAppointmentStatus,
  onOpenDetails,
  onOpenMessages,
}: ReservaFlowViewProps) {
  const {
    db,
    setBookingDraft,
    updateReservationStage,
    cancelActiveReservation,
    submitReview,
    startBarberThread,
  } = useNextCutStore();

  const [section, setSection] = useState<ReservaSubSection>('ativa');
  const activeReservation = db.activeReservation;
  const historyItems = db.reservationsHistory;
  const [selectedHistoryItem, setSelectedHistoryItem] =
    useState<ReservationItem | null>(null);
  const [selectedBarberProfile, setSelectedBarberProfile] =
    useState<BarberMemberRecord | null>(null);
  const [ratingTarget, setRatingTarget] = useState<ReservationItem | null>(
    null
  );

  // Rating Screen State
  const [ratingStars, setRatingStars] = useState<number>(4);
  const [selectedTags, setSelectedTags] = useState<string[]>([
    'Maravilhoso',
    'Ótimo Serviço',
  ]);
  const [reviewComment, setReviewComment] = useState('');
  const [ratingToast, setRatingToast] = useState<string | null>(null);
  const [cancelNotice, setCancelNotice] = useState<string | null>(null);

  // Google Maps Route Modal
  const [mapDestination, setMapDestination] =
    useState<RouteModalDestination | null>(null);

  // Pricing Table State
  const [pricingCategory, setPricingCategory] = useState<
    PricingServiceRow['category'] | 'all'
  >('all');
  const [pricingQuery, setPricingQuery] = useState('');

  // Barber Profile Finder State
  const [profileQuery, setProfileQuery] = useState('');
  const [profileCategory, setProfileCategory] = useState<
    BarberProfile['category'] | 'all'
  >('all');

  // Fila / Todos Agendados State
  const [queueTab, setQueueTab] = useState<AppointmentStatus>('scheduled');

  const stageSummary = activeReservation
    ? getStageStatusSummary(activeReservation.stage)
    : null;
  const attendanceStats = calculateAttendanceSummary(historyItems);
  const activeCatalogServices = db.services.filter((s) => s.active);
  const filteredPricing = filterPricingServices(
    activeCatalogServices,
    pricingCategory,
    pricingQuery
  );
  const filteredProfiles = filterBarberProfiles(
    db.barbers,
    profileQuery,
    profileCategory
  );
  const filteredQueue = filterAppointmentsByStatus(appointments, queueTab, '');

  const handleStageSelect = (nextStage: ReservationStage) => {
    setCancelNotice(null);
    void updateReservationStage(nextStage);
  };

  const handleAdvanceStage = () => {
    void updateReservationStage();
  };

  const handleCancelActiveReservation = () => {
    void cancelActiveReservation();
    setCancelNotice(
      'Reserva marcada como cancelada. Você pode reativar ou agendar outro horário a qualquer momento.'
    );
  };

  const openRatingScreen = (target: ReservationItem) => {
    setRatingTarget(target);
    setRatingStars(target.userReview?.rating ?? 4);
    setSelectedTags(
      target.userReview?.tags.length
        ? target.userReview.tags
        : ['Maravilhoso', 'Ótimo Serviço']
    );
    setReviewComment(target.userReview?.comment ?? '');
    setRatingToast(null);
  };

  const handleSubmitReview = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!ratingTarget) return;

    await submitReview(
      ratingTarget.id,
      ratingStars,
      selectedTags,
      reviewComment
    );

    if (selectedHistoryItem?.id === ratingTarget.id) {
      setSelectedHistoryItem((prev) =>
        prev
          ? {
              ...prev,
              rating: ratingStars,
              userReview: {
                rating: ratingStars,
                tags: [...selectedTags],
                comment: reviewComment.trim(),
                submittedAt: 'Avaliado agora',
              },
            }
          : null
      );
    }

    setRatingTarget(null);
    setSelectedHistoryItem(null);
    setSection('historico');
    setRatingToast(
      `Avaliação de ${ratingStars.toFixed(1)} estrelas enviada com sucesso!`
    );
  };

  const openGoogleMapsForReservation = (res: ReservationItem) => {
    setMapDestination({
      name: res.shopName,
      address: res.address,
      rating: res.rating,
      reviewCount: res.reviewCount,
      coordinates: res.coordinates,
    });
  };

  // ============================================================================
  // SCREEN 5: BOOKING - RATING ("Classificação e revisão")
  // ============================================================================
  if (ratingTarget) {
    return (
      <div className="w-full pb-24 lg:pb-10">
        <div className="max-w-[430px] lg:max-w-2xl mx-auto bg-white rounded-[26px] border border-[#E5E7EB] overflow-hidden shadow-sm">
          {/* Navy Barber Pattern Hero */}
          <div className="relative bg-[#141E6B] text-white overflow-hidden">
            <div className="absolute inset-0 opacity-22 pointer-events-none mix-blend-screen">
              <Image
                src={PATTERN_BG_SRC}
                alt=""
                fill
                sizes="(max-width: 1024px) 100vw, 672px"
                referrerPolicy="no-referrer"
                className="object-cover"
              />
            </div>

            <div className="relative z-10 flex items-center justify-between px-4 pt-5 pb-3">
              <button
                type="button"
                onClick={() => setRatingTarget(null)}
                aria-label="Voltar para reserva"
                className="w-10 h-10 -ml-1 rounded-xl flex items-center justify-center text-white hover:bg-white/15 transition-colors cursor-pointer"
              >
                <ArrowLeft className="w-5 h-5" />
              </button>
              <h1 className="font-display text-base font-bold text-white">
                Classificação e revisão
              </h1>
              <div className="flex items-center gap-1">
                <button
                  type="button"
                  onClick={() =>
                    setRatingToast(
                      'Link de avaliação da Barbearia o Chefão pronto para compartilhar.'
                    )
                  }
                  aria-label="Compartilhar avaliação"
                  className="w-9 h-9 rounded-xl flex items-center justify-center text-white/90 hover:bg-white/15 cursor-pointer"
                >
                  <Share2 className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onClick={() =>
                    openGoogleMapsForReservation(ratingTarget)
                  }
                  aria-label="Ver localização no mapa"
                  className="w-9 h-9 rounded-xl flex items-center justify-center text-white/90 hover:bg-white/15 cursor-pointer"
                >
                  <MoreVertical className="w-4 h-4" />
                </button>
              </div>
            </div>

            {/* Shop Info Card */}
            <div className="relative z-10 px-5 pt-2 pb-10 flex items-center gap-3.5">
              <div className="w-14 h-14 rounded-xl overflow-hidden border border-white/25 shrink-0 shadow-md">
                <Image
                  src={ratingTarget.imageSrc}
                  alt={ratingTarget.shopName}
                  width={56}
                  height={56}
                  referrerPolicy="no-referrer"
                  className="w-full h-full object-cover"
                />
              </div>
              <div className="min-w-0">
                <h2 className="font-display text-base font-bold text-white truncate">
                  {ratingTarget.shopName}
                </h2>
                <p className="text-xs text-white/80 flex items-center gap-1 mt-0.5 truncate">
                  <MapPin className="w-3.5 h-3.5 text-[#3898FF] shrink-0" />
                  <span className="truncate">{ratingTarget.address}</span>
                </p>
                <p className="text-xs text-white/95 flex items-center gap-1 mt-0.5 font-semibold tabular-nums">
                  <Star className="w-3.5 h-3.5 fill-[#F59E0B] text-[#F59E0B]" />
                  <span>
                    {ratingTarget.rating.toFixed(1)} ({ratingTarget.reviewCount}
                    )
                  </span>
                </p>
              </div>
            </div>
          </div>

          {/* White Overlapping Review Form Sheet */}
          <form
            onSubmit={handleSubmitReview}
            className="relative z-20 -mt-5 rounded-t-[26px] bg-white px-5 sm:px-7 pt-6 pb-8 space-y-5"
          >
            {/* Avaliação Stars */}
            <div>
              <label className="block text-sm font-bold text-[#141E6B] mb-2.5">
                Avaliação
              </label>
              <div className="flex items-center gap-3">
                <div
                  className="flex items-center gap-1.5"
                  role="radiogroup"
                  aria-label="Selecionar nota de 1 a 5 estrelas"
                >
                  {[1, 2, 3, 4, 5].map((starValue) => {
                    const filled = starValue <= ratingStars;
                    return (
                      <button
                        key={starValue}
                        type="button"
                        role="radio"
                        aria-checked={ratingStars === starValue}
                        aria-label={`${starValue} ${starValue === 1 ? 'estrela' : 'estrelas'}`}
                        onClick={() => setRatingStars(starValue)}
                        className="p-1 rounded-lg hover:scale-110 transition-transform cursor-pointer"
                      >
                        <Star
                          className={`w-7 h-7 transition-colors ${
                            filled
                              ? 'fill-[#F59E0B] text-[#F59E0B]'
                              : 'fill-[#E2E8F0] text-[#E2E8F0]'
                          }`}
                        />
                      </button>
                    );
                  })}
                </div>
                <span className="text-sm font-semibold text-[#64748B] tabular-nums">
                  ({ratingStars.toFixed(1)})
                </span>
              </div>
            </div>

            {/* Descrição & Chip Input Box */}
            <div>
              <label
                htmlFor="review-description"
                className="block text-sm font-bold text-[#141E6B] mb-2"
              >
                Descrição
              </label>
              <div className="rounded-2xl border border-[#CBD5E1] bg-white p-3 focus-within:border-[#1E5AF2] transition-colors">
                {selectedTags.length > 0 && (
                  <div className="flex flex-wrap gap-1.5 mb-2.5">
                    {selectedTags.map((tag) => (
                      <span
                        key={tag}
                        className="inline-flex items-center gap-1.5 rounded-lg border border-[#CBD5E1] bg-[#F8FAFC] px-2.5 py-1 text-xs font-medium text-[#1E293B]"
                      >
                        <span>{tag}</span>
                        <button
                          type="button"
                          onClick={() =>
                            setSelectedTags((prev) =>
                              toggleFeedbackTag(prev, tag)
                            )
                          }
                          aria-label={`Remover tag ${tag}`}
                          className="text-[#64748B] hover:text-[#111827] cursor-pointer"
                        >
                          <X className="w-3 h-3" />
                        </button>
                      </span>
                    ))}
                  </div>
                )}

                <textarea
                  id="review-description"
                  rows={3}
                  value={reviewComment}
                  onChange={(e) => setReviewComment(e.target.value)}
                  placeholder="Conte como foi o corte, o atendimento do barbeiro e o ambiente..."
                  className="w-full resize-none text-sm text-[#111827] placeholder:text-[#94A3B8] outline-none bg-transparent"
                />
              </div>
            </div>

            {/* Feedback Quick Tags */}
            <div>
              <span className="sr-only">Sugestões rápidas de avaliação</span>
              <div className="flex flex-wrap gap-2">
                {FEEDBACK_TAGS.map((tag) => {
                  const isActive = selectedTags.includes(tag);
                  return (
                    <button
                      key={tag}
                      type="button"
                      onClick={() =>
                        setSelectedTags((prev) => toggleFeedbackTag(prev, tag))
                      }
                      aria-pressed={isActive}
                      className={`rounded-lg border px-3 py-1.5 text-xs font-semibold transition-all cursor-pointer ${
                        isActive
                          ? 'border-[#141E6B] bg-[#EEF4FF] text-[#141E6B]'
                          : 'border-[#E2E8F0] bg-[#F8FAFC] text-[#64748B] hover:border-[#CBD5E1] hover:text-[#1E293B]'
                      }`}
                    >
                      {tag}
                    </button>
                  );
                })}
              </div>
            </div>

            <button
              type="submit"
              className="w-full h-12 rounded-[12px] font-display font-semibold text-[15px] text-white shadow-[0_8px_20px_rgba(22,77,168,0.28)] hover:brightness-110 active:scale-[0.985] transition-all cursor-pointer"
              style={{
                background: 'linear-gradient(180deg, #2D8AF8 0%, #164DA8 100%)',
              }}
            >
              Enviar
            </button>
          </form>
        </div>

        <GoogleMapsRouteModal
          isOpen={Boolean(mapDestination)}
          onClose={() => setMapDestination(null)}
          googleMapsApiKey={googleMapsApiKey}
          destination={
            mapDestination ?? {
              name: ratingTarget.shopName,
              address: ratingTarget.address,
              rating: ratingTarget.rating,
              reviewCount: ratingTarget.reviewCount,
              coordinates: ratingTarget.coordinates,
            }
          }
        />
      </div>
    );
  }

  // ============================================================================
  // SCREEN 7: BOOKING - HISTORY DETAIL ("Detalhes do Agendamento")
  // ============================================================================
  if (selectedHistoryItem) {
    const subtotal = selectedHistoryItem.services.reduce(
      (sum, item) => sum + item.price,
      0
    );
    return (
      <div className="w-full pb-24 lg:pb-10">
        <div className="max-w-[430px] lg:max-w-2xl mx-auto bg-white rounded-[26px] border border-[#E5E7EB] overflow-hidden shadow-sm">
          {/* Header */}
          <div className="flex items-center justify-between px-4 pt-5 pb-3 border-b border-[#F1F5F9]">
            <button
              type="button"
              onClick={() => setSelectedHistoryItem(null)}
              aria-label="Voltar para histórico"
              className="w-10 h-10 -ml-1 rounded-xl flex items-center justify-center text-[#111827] hover:bg-[#F3F4F6] transition-colors cursor-pointer"
            >
              <ArrowLeft className="w-5 h-5" />
            </button>
            <h1 className="font-display text-[17px] font-bold text-[#141E6B]">
              Detalhes do Agendamento
            </h1>
            <button
              type="button"
              onClick={() => openGoogleMapsForReservation(selectedHistoryItem)}
              aria-label="Ver rota no Google Maps"
              className="w-10 h-10 -mr-1 rounded-xl flex items-center justify-center text-[#1E5AF2] hover:bg-[#EEF4FF] transition-colors cursor-pointer"
            >
              <Navigation className="w-4 h-4" />
            </button>
          </div>

          <div className="px-5 sm:px-7 py-6 space-y-6">
            {/* Centered Square Shop Thumbnail + Title + Attendance Badge */}
            <div className="flex flex-col items-center text-center">
              <div className="w-24 h-24 rounded-2xl overflow-hidden border border-[#E5E7EB] shadow-sm">
                <Image
                  src={selectedHistoryItem.imageSrc}
                  alt={selectedHistoryItem.title}
                  width={96}
                  height={96}
                  referrerPolicy="no-referrer"
                  className="w-full h-full object-cover"
                />
              </div>
              <h2 className="mt-3.5 font-display text-base sm:text-lg font-bold text-[#141E6B]">
                {selectedHistoryItem.title}
              </h2>
              <div className="mt-1 flex flex-wrap items-center justify-center gap-2 text-xs text-[#64748B]">
                <span className="inline-flex items-center gap-1">
                  <MapPin className="w-3.5 h-3.5 text-[#1E5AF2]" />
                  {selectedHistoryItem.address}
                </span>
                <span className="inline-flex items-center gap-1 font-semibold text-[#111827] tabular-nums">
                  <Star className="w-3.5 h-3.5 fill-[#F59E0B] text-[#F59E0B]" />
                  {selectedHistoryItem.rating.toFixed(1)}
                </span>
              </div>

              <span className="mt-2.5 inline-flex items-center gap-1.5 rounded-lg bg-[#E7F8F0] px-3 py-1 text-xs font-semibold text-[#057A55]">
                <UserCheck className="w-3.5 h-3.5" />
                <span>
                  {selectedHistoryItem.attendance === 'presente'
                    ? 'Presença Confirmada · Corte Concluído'
                    : 'Registro Encerrado'}
                </span>
              </span>
            </div>

            {/* Data e Hora */}
            <div>
              <div className="flex items-center gap-2 text-xs font-bold text-[#141E6B] mb-1">
                <Calendar className="w-4 h-4 text-[#1E5AF2]" />
                <span>Data e Hora</span>
              </div>
              <p className="text-sm font-medium text-[#111827] pl-6 tabular-nums">
                {selectedHistoryItem.dateTimeLabel}
              </p>
            </div>

            {/* Serviços Selecionados */}
            <div>
              <div className="flex items-center gap-2 text-xs font-bold text-[#141E6B] mb-2.5">
                <Scissors className="w-4 h-4 text-[#1E5AF2]" />
                <span>Serviços Selecionados</span>
              </div>
              <div className="space-y-3 pl-1">
                {selectedHistoryItem.services.map((srv) => (
                  <div
                    key={srv.id}
                    className="flex items-center justify-between gap-3"
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <div className="w-11 h-11 rounded-full overflow-hidden border border-[#E5E7EB] shrink-0">
                        <Image
                          src={srv.imageSrc}
                          alt={srv.name}
                          width={44}
                          height={44}
                          referrerPolicy="no-referrer"
                          className="w-full h-full object-cover"
                        />
                      </div>
                      <div className="min-w-0">
                        <p className="text-sm font-bold text-[#111827] truncate">
                          {srv.name}
                        </p>
                        <p className="text-xs text-[#64748B] truncate">
                          {srv.description}
                        </p>
                      </div>
                    </div>
                    <span className="font-display text-sm font-bold text-[#141E6B] tabular-nums shrink-0">
                      ${srv.price}
                    </span>
                  </div>
                ))}
              </div>
            </div>

            {/* Profissional */}
            <div>
              <div className="flex items-center gap-2 text-xs font-bold text-[#141E6B] mb-2.5">
                <Users className="w-4 h-4 text-[#1E5AF2]" />
                <span>Profissional</span>
              </div>
              <div className="flex items-center gap-3 pl-1">
                <div className="w-11 h-11 rounded-full overflow-hidden border border-[#E5E7EB] shrink-0 bg-[#EEF4FF]">
                  <Image
                    src={selectedHistoryItem.specialistAvatarSrc}
                    alt={selectedHistoryItem.specialistName}
                    width={44}
                    height={44}
                    referrerPolicy="no-referrer"
                    className="w-full h-full object-cover object-top"
                  />
                </div>
                <div>
                  <p className="text-sm font-bold text-[#111827]">
                    {selectedHistoryItem.specialistName}
                  </p>
                  <p className="text-xs text-[#64748B]">
                    {selectedHistoryItem.specialistRole}
                  </p>
                </div>
              </div>
            </div>

            {/* Informações de Pagamento (Extrato) */}
            <div className="rounded-2xl bg-[#F8FAFC] border border-[#E2E8F0] p-4 space-y-2.5">
              <div className="flex items-center justify-between">
                <h3 className="font-display text-sm font-bold text-[#141E6B] flex items-center gap-1.5">
                  <CreditCard className="w-4 h-4 text-[#1E5AF2]" />
                  <span>Informações de Pagamento</span>
                </h3>
                <span className="text-[11px] font-medium text-[#64748B]">
                  {selectedHistoryItem.paymentMethod}
                </span>
              </div>

              <div className="space-y-1.5 text-xs pt-1">
                {selectedHistoryItem.services.map((srv) => (
                  <div
                    key={srv.id}
                    className="flex items-center justify-between text-[#475569]"
                  >
                    <span>{srv.name}</span>
                    <span className="font-semibold text-[#111827] tabular-nums">
                      ${srv.price}
                    </span>
                  </div>
                ))}

                <div className="flex items-center justify-between text-[#475569]">
                  <span>Subtotal</span>
                  <span className="font-semibold text-[#111827] tabular-nums">
                    ${subtotal}
                  </span>
                </div>

                {selectedHistoryItem.discount > 0 && (
                  <div className="flex items-center justify-between text-[#057A55] font-medium">
                    <span>Cupom de Desconto</span>
                    <span className="tabular-nums">
                      - ${selectedHistoryItem.discount}
                    </span>
                  </div>
                )}
              </div>

              <div className="border-b border-dashed border-[#CBD5E1] my-2" />

              <div className="flex items-center justify-between font-display">
                <span className="text-sm font-bold text-[#141E6B]">
                  Valor Total
                </span>
                <span className="text-lg font-bold text-[#141E6B] tabular-nums">
                  ${selectedHistoryItem.total}
                </span>
              </div>
            </div>

            {selectedHistoryItem.userReview && (
              <div className="rounded-2xl border border-[#DBEAFE] bg-[#EFF6FF] p-3.5 text-xs space-y-1.5">
                <div className="flex items-center justify-between font-bold text-[#141E6B]">
                  <span>Sua avaliação registrada</span>
                  <span className="inline-flex items-center gap-1 text-[#1E5AF2] tabular-nums">
                    <Star className="w-3.5 h-3.5 fill-[#F59E0B] text-[#F59E0B]" />
                    {selectedHistoryItem.userReview.rating.toFixed(1)}
                  </span>
                </div>
                {selectedHistoryItem.userReview.comment && (
                  <p className="text-[#334155]">
                    {selectedHistoryItem.userReview.comment}
                  </p>
                )}
                <div className="flex flex-wrap gap-1.5 pt-1">
                  {selectedHistoryItem.userReview.tags.map((t) => (
                    <span
                      key={t}
                      className="rounded-md bg-white px-2 py-0.5 text-[11px] font-semibold text-[#1E5AF2] border border-[#BFDBFE]"
                    >
                      {t}
                    </span>
                  ))}
                </div>
              </div>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <button
                type="button"
                onClick={() => openRatingScreen(selectedHistoryItem)}
                className="w-full h-12 rounded-[12px] font-display font-semibold text-[15px] text-white flex items-center justify-center gap-2 shadow-[0_8px_20px_rgba(22,77,168,0.28)] hover:brightness-110 transition-all cursor-pointer"
                style={{
                  background:
                    'linear-gradient(180deg, #2D8AF8 0%, #164DA8 100%)',
                }}
              >
                <span>Classificação e Revisão</span>
                <Sparkles className="w-4 h-4" />
              </button>

              <button
                type="button"
                onClick={() =>
                  openGoogleMapsForReservation(selectedHistoryItem)
                }
                className="w-full h-12 rounded-[12px] font-display font-semibold text-sm text-[#1E5AF2] border-2 border-[#1E5AF2] bg-white hover:bg-[#EEF4FF] flex items-center justify-center gap-2 transition-colors cursor-pointer"
              >
                <Navigation className="w-4 h-4" />
                <span>Ver Rota no Google Maps</span>
              </button>
            </div>
          </div>
        </div>

        <GoogleMapsRouteModal
          isOpen={Boolean(mapDestination)}
          onClose={() => setMapDestination(null)}
          googleMapsApiKey={googleMapsApiKey}
          destination={
            mapDestination ?? {
              name: selectedHistoryItem.shopName,
              address: selectedHistoryItem.address,
              rating: selectedHistoryItem.rating,
              reviewCount: selectedHistoryItem.reviewCount,
              coordinates: selectedHistoryItem.coordinates,
            }
          }
        />
      </div>
    );
  }

  // ============================================================================
  // MAIN WORKSPACE: NAVY HEADER ("Reserva") + SEGMENTED SWITCHER + SUB-SECTIONS
  // ============================================================================
  const activeStageIndex = activeReservation
    ? STAGE_ORDER.indexOf(activeReservation.stage)
    : -1;

  const stageItems: readonly {
    id: ReservationStage;
    label: string;
    icon: typeof Calendar;
  }[] = [
    { id: 'reservado', label: 'Reservado', icon: Calendar },
    { id: 'aguardo', label: 'Aguardo', icon: Clock },
    { id: 'processo', label: 'Processo', icon: Scissors },
    { id: 'finalizado', label: 'Finalizado', icon: BadgeCheck },
  ];

  const subSectionButtons: readonly {
    id: ReservaSubSection;
    label: string;
    icon: typeof Calendar;
  }[] = [
    { id: 'ativa', label: 'Minhas Reservas', icon: Calendar },
    { id: 'precos', label: 'Tabela de Preços', icon: TableProperties },
    { id: 'perfis', label: 'Encontrar Perfis', icon: Users },
    { id: 'fila', label: 'Fila', icon: Scissors },
  ];

  return (
    <div className="w-full pb-24 lg:pb-10">
      <div className="bg-white lg:rounded-[26px] lg:border lg:border-[#E5E7EB] overflow-hidden shadow-xs">
        {/* Navy Header matching Prototype ("Reserva" + NextCut mark) */}
        <div className="bg-[#141E6B] text-white px-4 sm:px-5 pt-5 pb-9 relative overflow-hidden">
          <div className="flex items-center justify-between gap-3">
            <div>
              <h1 className="font-display text-xl sm:text-2xl font-bold tracking-tight">
                Reserva
              </h1>
              <p className="text-xs text-white/75 mt-0.5 hidden sm:block">
                Acompanhe seu corte em tempo real, extrato, rotas no Google Maps,
                tabela de preços e barbeiros
              </p>
            </div>

            <div className="flex items-center gap-2">
              <div className="w-7 h-7 rounded-lg bg-white/15 flex items-center justify-center">
                <Scissors className="w-4 h-4 text-white" />
              </div>
              <span className="font-display text-sm font-bold tracking-tight">
                NextCut
              </span>
            </div>
          </div>

          {/* SaaS Quick Switcher Strip */}
          <div className="mt-4 flex flex-wrap items-center gap-1.5 pb-1">
            {subSectionButtons.map((btn) => {
              const Icon = btn.icon;
              const isSelected =
                btn.id === 'ativa'
                  ? section === 'ativa' || section === 'historico'
                  : section === btn.id;
              return (
                <button
                  key={btn.id}
                  type="button"
                  onClick={() => setSection(btn.id)}
                  className={`h-8 sm:h-9 px-2.5 sm:px-3 rounded-xl text-[11px] sm:text-xs font-semibold flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer ${
                    isSelected
                      ? 'bg-white text-[#141E6B] shadow-sm'
                      : 'bg-white/12 text-white/85 hover:bg-white/20'
                  }`}
                >
                  <Icon className="w-3.5 h-3.5 shrink-0" />
                  <span>{btn.label}</span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Overlapping White Main Sheet */}
        <div className="relative z-10 -mt-5 rounded-t-[26px] bg-white px-4 sm:px-6 pt-5 pb-7">
          {/* Prototype Top 2-Pill Segmented Switcher (Reserva Ativa | Histórico) */}
          {(section === 'ativa' || section === 'historico') && (
            <div className="max-w-md mx-auto mb-6 rounded-full bg-[#E8F1FF] p-1 grid grid-cols-2">
              <button
                type="button"
                onClick={() => setSection('ativa')}
                className={`h-9 rounded-full text-xs sm:text-sm font-bold transition-all cursor-pointer ${
                  section === 'ativa'
                    ? 'bg-white text-[#141E6B] shadow-xs'
                    : 'text-[#4B5563] hover:text-[#141E6B]'
                }`}
              >
                Reserva Ativa
              </button>
              <button
                type="button"
                onClick={() => setSection('historico')}
                className={`h-9 rounded-full text-xs sm:text-sm font-bold transition-all cursor-pointer ${
                  section === 'historico'
                    ? 'bg-white text-[#141E6B] shadow-xs'
                    : 'text-[#4B5563] hover:text-[#141E6B]'
                }`}
              >
                Histórico
              </button>
            </div>
          )}

          {ratingToast && (
            <div
              role="status"
              className="mb-5 flex items-center justify-between gap-3 rounded-xl border border-[#BBF7D0] bg-[#F0FDF4] px-4 py-3 text-xs font-semibold text-[#15803D]"
            >
              <span>{ratingToast}</span>
              <button
                type="button"
                onClick={() => setRatingToast(null)}
                aria-label="Fechar aviso"
                className="p-1 hover:text-[#111827] cursor-pointer"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </div>
          )}

          {/* ================================================================
              SECTION 1: RESERVA ATIVA (PROTOTYPE SCREENS 1 - 4 OR ZEROED STATE)
             ================================================================ */}
          {section === 'ativa' && !activeReservation && (
            <div className="rounded-[24px] border border-dashed border-[#CBD5E1] bg-[#F8FAFC] px-6 py-10 text-center max-w-2xl mx-auto space-y-4">
              <div className="mx-auto w-14 h-14 rounded-2xl bg-[#EEF4FF] text-[#1E5AF2] flex items-center justify-center">
                <Calendar className="w-7 h-7" />
              </div>
              <div className="space-y-1.5">
                <h2 className="font-display text-lg font-bold text-[#141E6B]">
                  Nenhuma reserva ativa no momento
                </h2>
                <p className="text-xs sm:text-sm text-[#64748B] max-w-md mx-auto leading-relaxed">
                  Quando você finalizar um agendamento ou a barbearia enviar um
                  atendimento para a cadeira ao vivo, o acompanhamento por etapas,
                  extrato e rota no Google Maps aparecerão aqui.
                </p>
              </div>
              <div className="flex flex-wrap items-center justify-center gap-2.5 pt-2">
                <button
                  type="button"
                  onClick={onOpenDetails}
                  className="h-10 px-5 rounded-xl bg-[#1E5AF2] hover:bg-[#194ED6] text-white text-xs font-semibold cursor-pointer"
                >
                  Agendar Meu Primeiro Corte
                </button>
                <button
                  type="button"
                  onClick={() => setSection('precos')}
                  className="h-10 px-4 rounded-xl border border-[#CBD5E1] bg-white hover:bg-[#F1F5F9] text-xs font-semibold text-[#141E6B] cursor-pointer"
                >
                  Ver Tabela de Preços
                </button>
                <button
                  type="button"
                  onClick={() => setSection('perfis')}
                  className="h-10 px-4 rounded-xl border border-[#CBD5E1] bg-white hover:bg-[#F1F5F9] text-xs font-semibold text-[#141E6B] cursor-pointer"
                >
                  Conhecer Barbeiros
                </button>
              </div>
            </div>
          )}

          {section === 'ativa' && activeReservation && stageSummary && (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
              {/* Left / Main Progress Column */}
              <div className="lg:col-span-7 space-y-5">
                {/* 4-Step Progress Bar: Reservado -> Aguardo -> Processo -> Finalizado */}
                <div className="rounded-2xl border border-[#E5E7EB] bg-white p-4 sm:p-5">
                  {/* Icons Row */}
                  <div className="grid grid-cols-4 text-center mb-2">
                    {stageItems.map((st, idx) => {
                      const Icon = st.icon;
                      const reached = idx <= activeStageIndex;
                      return (
                        <div
                          key={st.id}
                          className="flex flex-col items-center justify-center"
                        >
                          <Icon
                            className={`w-5 h-5 transition-colors ${
                              reached ? 'text-[#141E6B]' : 'text-[#94A3B8]'
                            }`}
                          />
                        </div>
                      );
                    })}
                  </div>

                  {/* Line + Node Dots */}
                  <div className="relative flex items-center justify-between px-[11%] my-2">
                    <div
                      className="absolute left-[12.5%] right-[12.5%] h-[2px] bg-[#E2E8F0]"
                      aria-hidden="true"
                    />
                    <div
                      className="absolute left-[12.5%] h-[2px] bg-[#1E5AF2] transition-all duration-300"
                      style={{
                        width: `${(activeStageIndex / 3) * 75}%`,
                      }}
                      aria-hidden="true"
                    />
                    {stageItems.map((st, idx) => {
                      const reached = idx <= activeStageIndex;
                      const isCurrent = idx === activeStageIndex;
                      return (
                        <button
                          key={st.id}
                          type="button"
                          onClick={() => handleStageSelect(st.id)}
                          aria-label={`Etapa ${st.label}`}
                          className={`relative z-10 w-4 h-4 rounded-full border-2 transition-all cursor-pointer ${
                            isCurrent
                              ? 'bg-[#1E5AF2] border-[#BFDBFE] scale-125'
                              : reached
                                ? 'bg-[#1E5AF2] border-[#1E5AF2]'
                                : 'bg-[#CBD5E1] border-white'
                          }`}
                        />
                      );
                    })}
                  </div>

                  {/* Stage Pill Buttons Row */}
                  <div className="grid grid-cols-4 gap-1.5 mt-3">
                    {stageItems.map((st, idx) => {
                      const isCurrent = idx === activeStageIndex;
                      const reached = idx <= activeStageIndex;
                      return (
                        <button
                          key={st.id}
                          type="button"
                          onClick={() => handleStageSelect(st.id)}
                          aria-pressed={isCurrent}
                          className={`h-7 rounded-lg text-[11px] font-bold transition-all truncate px-1 cursor-pointer ${
                            isCurrent
                              ? 'bg-[#141E6B] text-white shadow-xs'
                              : reached
                                ? 'bg-[#1E5AF2] text-white'
                                : 'bg-[#EEF4FF] text-[#475569] hover:bg-[#DBEAFE]'
                          }`}
                        >
                          {st.label}
                        </button>
                      );
                    })}
                  </div>

                  {/* Live Cut Status Clarity Indicator ("diga se o corte ta feito em andamento") */}
                  <div className="mt-4 pt-3 border-t border-[#F1F5F9] flex flex-wrap items-center justify-between gap-2">
                    <div className="flex flex-wrap items-center gap-2 min-w-0">
                      <span
                        className={`inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1 text-xs font-bold whitespace-nowrap shrink-0 ${
                          stageSummary.isCutDone
                            ? 'bg-[#E7F8F0] text-[#057A55]'
                            : stageSummary.isCutInProgress
                              ? 'bg-[#DBEAFE] text-[#1E5AF2]'
                              : 'bg-[#F1F5F9] text-[#141E6B]'
                        }`}
                      >
                        {stageSummary.isCutInProgress && (
                          <span className="w-2 h-2 rounded-full bg-[#1E5AF2] animate-pulse shrink-0" />
                        )}
                        <span>{stageSummary.badgeLabel}</span>
                      </span>
                      <span className="text-xs text-[#64748B]">
                        {STAGE_METADATA[activeReservation.stage].headline}
                      </span>
                    </div>

                    {activeReservation.stage !== 'finalizado' && (
                      <button
                        type="button"
                        onClick={handleAdvanceStage}
                        className="h-8 px-3 rounded-lg bg-[#EEF4FF] hover:bg-[#DBEAFE] text-xs font-bold text-[#1E5AF2] whitespace-nowrap shrink-0 cursor-pointer"
                      >
                        Avançar Etapa →
                      </button>
                    )}
                  </div>
                </div>

                {/* Screen 4: Finalizado Celebration Card */}
                {activeReservation.stage === 'finalizado' ? (
                  <div className="rounded-[24px] border border-[#E5E7EB] bg-white px-6 py-10 text-center shadow-xs space-y-5">
                    {/* Scalloped Blue Checkmark Badge */}
                    <div className="mx-auto w-24 h-24 rounded-full bg-[#1E5AF2]/12 flex items-center justify-center">
                      <div className="w-18 h-18 rounded-full bg-[#1E5AF2] text-white flex items-center justify-center shadow-[0_10px_28px_rgba(30,90,242,0.35)]">
                        <Check className="w-9 h-9 stroke-[3.5]" />
                      </div>
                    </div>

                    <div className="space-y-1.5 max-w-sm mx-auto">
                      <h2 className="font-display text-xl font-bold text-[#141E6B]">
                        Serviço Finalizado
                      </h2>
                      <p className="text-xs sm:text-sm text-[#64748B] leading-relaxed">
                        {STAGE_METADATA.finalizado.sublabel}
                      </p>
                    </div>

                    <div className="max-w-sm mx-auto space-y-2.5 pt-2">
                      <button
                        type="button"
                        onClick={() => openRatingScreen(activeReservation)}
                        className="w-full h-12 rounded-[12px] font-display font-semibold text-[15px] text-white flex items-center justify-center gap-2 shadow-[0_8px_20px_rgba(22,77,168,0.28)] hover:brightness-110 transition-all cursor-pointer"
                        style={{
                          background:
                            'linear-gradient(180deg, #2D8AF8 0%, #164DA8 100%)',
                        }}
                      >
                        <span>Avaliação e Feedback</span>
                        <Sparkles className="w-4 h-4" />
                      </button>

                      <button
                        type="button"
                        onClick={() =>
                          openGoogleMapsForReservation(activeReservation)
                        }
                        className="w-full h-10 rounded-xl border border-[#E2E8F0] text-xs font-semibold text-[#475569] hover:bg-[#F8FAFC] flex items-center justify-center gap-1.5 cursor-pointer"
                      >
                        <Navigation className="w-3.5 h-3.5 text-[#1E5AF2]" />
                        <span>Ver Endereço e Rota no Google Maps</span>
                      </button>
                    </div>
                  </div>
                ) : (
                  <>
                    {/* Shop Card with Google Maps | Mensagens | Cancelar (Screens 1-3) */}
                    <div className="rounded-2xl border border-[#E5E7EB] bg-white p-4 shadow-[0_2px_12px_rgba(15,23,42,0.04)]">
                      <div className="flex items-center gap-3.5">
                        <div className="w-15 h-15 rounded-xl overflow-hidden border border-[#E5E7EB] shrink-0">
                          <Image
                            src={activeReservation.imageSrc}
                            alt={activeReservation.shopName}
                            width={60}
                            height={60}
                            referrerPolicy="no-referrer"
                            className="w-full h-full object-cover"
                          />
                        </div>
                        <div className="min-w-0 flex-1">
                          <h2 className="font-display text-base font-bold text-[#141E6B] truncate">
                            {activeReservation.shopName}
                          </h2>
                          <p className="text-xs text-[#64748B] flex items-center gap-1 mt-0.5 truncate">
                            <MapPin className="w-3.5 h-3.5 text-[#1E5AF2] shrink-0" />
                            <span className="truncate">
                              {activeReservation.address}
                            </span>
                          </p>
                          <p className="text-xs font-bold text-[#141E6B] flex items-center gap-1 mt-0.5 tabular-nums">
                            <Star className="w-3.5 h-3.5 fill-[#F59E0B] text-[#F59E0B]" />
                            <span>
                              {activeReservation.rating.toFixed(1)} (
                              {activeReservation.reviewCount})
                            </span>
                          </p>
                        </div>
                      </div>

                      <div className="border-t border-[#F1F5F9] my-3.5" />

                      {/* 3 Prototype Action Buttons: Google Maps | Mensagens | Cancelar */}
                      <div className="grid grid-cols-3 gap-2 items-center">
                        <button
                          type="button"
                          onClick={() =>
                            openGoogleMapsForReservation(activeReservation)
                          }
                          className="h-11 rounded-xl hover:bg-[#EEF4FF] flex flex-col items-center justify-center gap-0.5 text-[#141E6B] transition-colors cursor-pointer"
                        >
                          <MapPin className="w-4 h-4 text-[#1E5AF2]" />
                          <span className="text-[11px] font-semibold">
                            Google Maps
                          </span>
                        </button>

                        <button
                          type="button"
                          onClick={onOpenMessages}
                          className="h-11 rounded-xl hover:bg-[#EEF4FF] flex flex-col items-center justify-center gap-0.5 text-[#141E6B] transition-colors cursor-pointer"
                        >
                          <MessageSquare className="w-4 h-4 text-[#1E5AF2]" />
                          <span className="text-[11px] font-semibold">
                            Mensagens
                          </span>
                        </button>

                        <button
                          type="button"
                          onClick={handleCancelActiveReservation}
                          className="h-10 rounded-xl bg-[#141E6B] hover:bg-[#1E2B8F] text-white text-xs font-semibold flex items-center justify-center transition-colors cursor-pointer"
                        >
                          Cancelar
                        </button>
                      </div>
                    </div>

                    {cancelNotice && (
                      <div
                        role="status"
                        className="rounded-xl border border-[#FECACA] bg-[#FEF2F2] px-4 py-3 text-xs font-medium text-[#B91C1C] flex items-center justify-between gap-2"
                      >
                        <span>{cancelNotice}</span>
                        <button
                          type="button"
                          onClick={() => handleStageSelect('reservado')}
                          className="text-xs font-bold underline shrink-0 cursor-pointer"
                        >
                          Reativar
                        </button>
                      </div>
                    )}

                    {/* Screen 2 & 3 Dynamic Status Banner: Duração / No processo */}
                    {activeReservation.stage === 'aguardo' && (
                      <div className="rounded-xl bg-[#DCEBFF] px-4 py-3 flex items-center justify-between text-[#141E6B]">
                        <span className="flex items-center gap-2 text-xs font-bold">
                          <Clock className="w-4 h-4 text-[#1E5AF2]" />
                          <span>Duração</span>
                        </span>
                        <span className="text-xs font-bold tabular-nums">
                          {activeReservation.durationMinutes} Minutos
                        </span>
                      </div>
                    )}

                    {activeReservation.stage === 'processo' && (
                      <div className="rounded-xl bg-[#DCEBFF] px-4 py-3 flex items-center justify-between text-[#141E6B]">
                        <span className="flex items-center gap-2 text-xs font-bold">
                          <Scissors className="w-4 h-4 text-[#1E5AF2]" />
                          <span>No processo · Corte em andamento</span>
                        </span>
                        <span className="text-xs font-bold tabular-nums">
                          {activeReservation.durationMinutes} Minutos
                        </span>
                      </div>
                    )}

                    {/* Booking Details: Data & Hora, Serviços Selecionados, Profissional */}
                    <div className="rounded-2xl border border-[#E5E7EB] bg-white p-4 sm:p-5 space-y-5">
                      <div>
                        <div className="flex items-center gap-2 text-xs font-bold text-[#141E6B] mb-1">
                          <Calendar className="w-4 h-4 text-[#1E5AF2]" />
                          <span>Data &amp; Hora</span>
                        </div>
                        <p className="text-sm font-medium text-[#111827] pl-6 tabular-nums">
                          {activeReservation.dateTimeLabel}
                        </p>
                      </div>

                      <div>
                        <div className="flex items-center gap-2 text-xs font-bold text-[#141E6B] mb-2.5">
                          <Scissors className="w-4 h-4 text-[#1E5AF2]" />
                          <span>Serviços Selecionados</span>
                        </div>
                        <div className="space-y-3 pl-1">
                          {activeReservation.services.map((srv) => (
                            <div
                              key={srv.id}
                              className="flex items-center justify-between gap-3"
                            >
                              <div className="flex items-center gap-3 min-w-0">
                                <div className="w-10 h-10 rounded-full overflow-hidden border border-[#E5E7EB] shrink-0">
                                  <Image
                                    src={srv.imageSrc}
                                    alt={srv.name}
                                    width={40}
                                    height={40}
                                    referrerPolicy="no-referrer"
                                    className="w-full h-full object-cover"
                                  />
                                </div>
                                <div className="min-w-0">
                                  <p className="text-sm font-bold text-[#111827] truncate">
                                    {srv.name}
                                  </p>
                                  <p className="text-xs text-[#64748B] truncate">
                                    {srv.description}
                                  </p>
                                </div>
                              </div>
                              <span className="font-display text-sm font-bold text-[#141E6B] tabular-nums shrink-0">
                                ${srv.price}
                              </span>
                            </div>
                          ))}
                        </div>
                      </div>

                      <div>
                        <div className="flex items-center gap-2 text-xs font-bold text-[#141E6B] mb-2.5">
                          <Users className="w-4 h-4 text-[#1E5AF2]" />
                          <span>Profissional</span>
                        </div>
                        <div className="flex items-center gap-3 pl-1">
                          <div className="w-10 h-10 rounded-full overflow-hidden border border-[#E5E7EB] shrink-0 bg-[#EEF4FF]">
                            <Image
                              src={activeReservation.specialistAvatarSrc}
                              alt={activeReservation.specialistName}
                              width={40}
                              height={40}
                              referrerPolicy="no-referrer"
                              className="w-full h-full object-cover object-top"
                            />
                          </div>
                          <div>
                            <p className="text-sm font-bold text-[#111827]">
                              {activeReservation.specialistName}
                            </p>
                            <p className="text-xs text-[#64748B]">
                              {activeReservation.specialistRole}
                            </p>
                          </div>
                        </div>
                      </div>
                    </div>
                  </>
                )}
              </div>

              {/* Desktop Right Summary Column (Extrato & Route Shortcut) */}
              <aside className="lg:col-span-5 space-y-4">
                <div className="rounded-2xl border border-[#E5E7EB] bg-[#F8FAFC] p-5 space-y-4">
                  <div className="flex items-center justify-between">
                    <h3 className="font-display text-sm font-bold text-[#141E6B]">
                      Extrato &amp; Pagamento
                    </h3>
                    <span className="rounded-md bg-[#E7F8F0] px-2.5 py-0.5 text-[11px] font-bold text-[#057A55]">
                      Pago
                    </span>
                  </div>

                  <div className="space-y-2 text-xs">
                    {activeReservation.services.map((srv) => (
                      <div
                        key={srv.id}
                        className="flex items-center justify-between text-[#475569]"
                      >
                        <span>{srv.name}</span>
                        <span className="font-semibold text-[#111827] tabular-nums">
                          ${srv.price}
                        </span>
                      </div>
                    ))}
                    <div className="flex items-center justify-between text-[#057A55] font-medium">
                      <span>Cupom de Desconto</span>
                      <span className="tabular-nums">
                        - ${activeReservation.discount}
                      </span>
                    </div>
                  </div>

                  <div className="border-b border-dashed border-[#CBD5E1]" />

                  <div className="flex items-center justify-between font-display">
                    <span className="text-sm font-bold text-[#141E6B]">
                      Valor Total
                    </span>
                    <span className="text-lg font-bold text-[#141E6B] tabular-nums">
                      ${activeReservation.total}
                    </span>
                  </div>

                  <p className="text-[11px] text-[#64748B]">
                    Método: {activeReservation.paymentMethod}
                  </p>
                </div>

                {/* Quick Google Maps Route Preview CTA */}
                <div className="rounded-2xl border border-[#DBEAFE] bg-[#F4F8FF] p-5 space-y-3">
                  <div className="flex items-center gap-2.5">
                    <div className="w-9 h-9 rounded-xl bg-[#1E5AF2] text-white flex items-center justify-center shrink-0">
                      <Navigation className="w-4 h-4" />
                    </div>
                    <div>
                      <h3 className="font-display text-sm font-bold text-[#141E6B]">
                        Detalhes do Percurso
                      </h3>
                      <p className="text-xs text-[#475569]">
                        Veja distância, tempo estimado e rota até a barbearia
                      </p>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() =>
                      openGoogleMapsForReservation(activeReservation)
                    }
                    className="w-full h-11 rounded-xl bg-[#1E5AF2] hover:bg-[#194ED6] text-white text-xs font-bold flex items-center justify-center gap-2 transition-colors cursor-pointer"
                  >
                    <MapPin className="w-4 h-4" />
                    <span>Abrir Rota no Google Maps</span>
                  </button>
                </div>
              </aside>
            </div>
          )}

          {/* ================================================================
              SECTION 2: HISTÓRICO & PRESENÇA (PROTOTYPE SCREENS 6 - 7)
             ================================================================ */}
          {section === 'historico' && (
            <div className="space-y-6">
              {/* Attendance & History Summary Metrics */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div className="rounded-2xl border border-[#E5E7EB] bg-[#F8FAFC] p-4">
                  <span className="text-xs text-[#64748B]">
                    Cortes no Histórico
                  </span>
                  <p className="font-display text-2xl font-bold text-[#141E6B] tabular-nums mt-0.5">
                    {attendanceStats.totalVisits}
                  </p>
                </div>
                <div className="rounded-2xl border border-[#E5E7EB] bg-[#F8FAFC] p-4">
                  <span className="text-xs text-[#64748B]">
                    Taxa de Presença
                  </span>
                  <p className="font-display text-2xl font-bold text-[#057A55] tabular-nums mt-0.5">
                    {attendanceStats.attendanceRatePercent}% (
                    {attendanceStats.presentCount}/{attendanceStats.totalVisits})
                  </p>
                </div>
                <div className="rounded-2xl border border-[#E5E7EB] bg-[#F8FAFC] p-4">
                  <span className="text-xs text-[#64748B]">
                    Total Pago em Cortes
                  </span>
                  <p className="font-display text-2xl font-bold text-[#1E5AF2] tabular-nums mt-0.5">
                    ${attendanceStats.totalSpent}
                  </p>
                </div>
              </div>

              {/* History List matching Screen 6 */}
              {historyItems.length === 0 ? (
                <div className="rounded-2xl border border-dashed border-[#CBD5E1] bg-[#F8FAFC] p-8 text-center space-y-2">
                  <p className="font-display text-sm font-bold text-[#141E6B]">
                    Seu histórico de cortes está zerado
                  </p>
                  <p className="text-xs text-[#64748B]">
                    Cortes finalizados ou avaliados ficam salvos aqui com extrato
                    de pagamento e selo de presença.
                  </p>
                </div>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {historyItems.map((item) => (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => setSelectedHistoryItem(item)}
                      className="w-full text-left rounded-2xl border border-[#E5E7EB] bg-white p-3.5 hover:border-[#1E5AF2] hover:shadow-sm transition-all flex items-center gap-3.5 cursor-pointer"
                    >
                      <div className="w-18 h-18 rounded-xl overflow-hidden shrink-0 bg-[#E5E7EB]">
                        <Image
                          src={item.imageSrc}
                          alt={item.title}
                          width={72}
                          height={72}
                          referrerPolicy="no-referrer"
                          className="w-full h-full object-cover"
                        />
                      </div>
                      <div className="min-w-0 flex-1">
                        <div className="flex items-start justify-between gap-2">
                          <h3 className="font-display text-sm font-bold text-[#141E6B] leading-snug line-clamp-2">
                            {item.title}
                          </h3>
                          <span className="rounded-md bg-[#E7F8F0] px-2 py-0.5 text-[11px] font-bold text-[#057A55] shrink-0">
                            {item.attendance === 'cancelado'
                              ? 'Cancelado'
                              : 'Presente'}
                          </span>
                        </div>
                        <p className="text-xs text-[#64748B] flex items-center gap-1 mt-1 truncate">
                          <MapPin className="w-3 h-3 text-[#1E5AF2] shrink-0" />
                          <span className="truncate">{item.address}</span>
                        </p>
                        <div className="mt-1.5 flex items-center justify-between text-xs tabular-nums">
                          <span className="inline-flex items-center gap-1 font-bold text-[#111827]">
                            <Star className="w-3.5 h-3.5 fill-[#F59E0B] text-[#F59E0B]" />
                            {item.rating.toFixed(1)}
                          </span>
                          <span className="text-[#64748B]">
                            {item.dateTimeLabel} ·{' '}
                            <strong className="text-[#141E6B]">
                              ${item.total}
                            </strong>
                          </span>
                        </div>
                      </div>
                    </button>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* ================================================================
              SECTION 3: TABELA DE PREÇOS DIVERSIFICADA
             ================================================================ */}
          {section === 'precos' && (
            <div className="space-y-5">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div>
                  <h2 className="font-display text-lg font-bold text-[#141E6B]">
                    Tabela de Preços Diversificada
                  </h2>
                  <p className="text-xs text-[#64748B]">
                    Compare valores padrão e descontos exclusivos do Clube
                    NextCut VIP
                  </p>
                </div>

                <div className="relative w-full sm:w-64">
                  <Search className="w-4 h-4 text-[#94A3B8] absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    type="search"
                    value={pricingQuery}
                    onChange={(e) => setPricingQuery(e.target.value)}
                    placeholder="Buscar serviço ou combo..."
                    aria-label="Buscar na tabela de preços"
                    className="w-full h-10 pl-9 pr-3 rounded-xl border border-[#E5E7EB] bg-[#F8FAFC] text-xs text-[#111827] outline-none focus:border-[#1E5AF2]"
                  />
                </div>
              </div>

              {/* Category Pills */}
              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={() => setPricingCategory('all')}
                  className={`h-9 px-3.5 rounded-xl text-xs font-semibold transition-colors cursor-pointer ${
                    pricingCategory === 'all'
                      ? 'bg-[#141E6B] text-white'
                      : 'bg-[#F1F5F9] text-[#475569] hover:bg-[#E2E8F0]'
                  }`}
                >
                  Todos
                </button>
                {PRICING_TABLE_CATEGORIES.map((cat) => (
                  <button
                    key={cat.id}
                    type="button"
                    onClick={() => setPricingCategory(cat.id)}
                    className={`h-9 px-3.5 rounded-xl text-xs font-semibold transition-colors cursor-pointer ${
                      pricingCategory === cat.id
                        ? 'bg-[#141E6B] text-white'
                        : 'bg-[#F1F5F9] text-[#475569] hover:bg-[#E2E8F0]'
                    }`}
                  >
                    {cat.label}
                  </button>
                ))}
              </div>

              {/* Pricing Table (Responsive Table + Empty State) */}
              {filteredPricing.length === 0 ? (
                <div className="rounded-2xl border border-dashed border-[#CBD5E1] bg-[#F8FAFC] p-8 text-center space-y-2">
                  <p className="font-display text-sm font-bold text-[#141E6B]">
                    {activeCatalogServices.length === 0
                      ? 'Nenhum serviço cadastrado na barbearia ainda'
                      : 'Nenhum serviço encontrado para esta busca'}
                  </p>
                  <p className="text-xs text-[#64748B]">
                    Assim que os serviços forem adicionados no Painel SaaS
                    (Catálogo &amp; Cupons), os valores padrão e VIP aparecerão
                    aqui automaticamente.
                  </p>
                </div>
              ) : (
                <div className="overflow-x-auto rounded-2xl border border-[#E5E7EB]">
                  <table className="w-full text-left border-collapse">
                    <thead className="bg-[#F8FAFC] border-b border-[#E5E7EB] text-[11px] uppercase tracking-wider text-[#64748B]">
                      <tr>
                        <th className="py-3.5 px-4 font-bold">Serviço</th>
                        <th className="py-3.5 px-4 font-bold hidden sm:table-cell">
                          Categoria
                        </th>
                        <th className="py-3.5 px-4 font-bold">Duração</th>
                        <th className="py-3.5 px-4 font-bold">Padrão</th>
                        <th className="py-3.5 px-4 font-bold text-[#1E5AF2]">
                          Clube VIP
                        </th>
                        <th className="py-3.5 px-4 font-bold text-right">
                          Ação
                        </th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#F1F5F9] text-sm">
                      {filteredPricing.map((row) => (
                        <tr
                          key={row.id}
                          className="hover:bg-[#F8FAFC] transition-colors"
                        >
                          <td className="py-3.5 px-4">
                            <div className="flex items-center gap-2">
                              <span className="font-bold text-[#111827] text-xs sm:text-sm">
                                {row.name}
                              </span>
                              {row.popular && (
                                <span className="rounded-md bg-[#EEF4FF] px-2 py-0.5 text-[10px] font-bold text-[#1E5AF2]">
                                  Popular
                                </span>
                              )}
                            </div>
                            <p className="text-xs text-[#64748B] mt-0.5 line-clamp-1">
                              {row.description}
                            </p>
                          </td>
                          <td className="py-3.5 px-4 text-xs text-[#475569] hidden sm:table-cell">
                            {CATEGORY_LABEL_MAP[row.category]}
                          </td>
                          <td className="py-3.5 px-4 text-xs text-[#475569] tabular-nums whitespace-nowrap">
                            {row.durationMinutes} min
                          </td>
                          <td className="py-3.5 px-4 font-display font-bold text-[#111827] tabular-nums whitespace-nowrap">
                            ${row.standardPrice}
                          </td>
                          <td className="py-3.5 px-4 font-display font-bold text-[#1E5AF2] tabular-nums whitespace-nowrap">
                            ${row.vipPrice}
                          </td>
                          <td className="py-3.5 px-4 text-right">
                            <button
                              type="button"
                              onClick={() => {
                                setBookingDraft({
                                  serviceIds: [row.id],
                                  step: 'book',
                                });
                                onOpenDetails();
                              }}
                              className="h-8 px-3 rounded-lg bg-[#1E5AF2] hover:bg-[#194ED6] text-white text-xs font-semibold transition-colors cursor-pointer"
                            >
                              Agendar
                            </button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          )}

          {/* ================================================================
              SECTION 4: ENCONTRAR PERFIS (BARBEIROS & BARBEARIAS)
             ================================================================ */}
          {section === 'perfis' && (
            <div className="space-y-5">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div>
                  <h2 className="font-display text-lg font-bold text-[#141E6B]">
                    Encontrar Perfis &amp; Especialistas
                  </h2>
                  <p className="text-xs text-[#64748B]">
                    Pesquise profissionais por bairro, especialidade, nota e
                    disponibilidade no mapa
                  </p>
                </div>

                <div className="relative w-full sm:w-72">
                  <Search className="w-4 h-4 text-[#94A3B8] absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    type="search"
                    value={profileQuery}
                    onChange={(e) => setProfileQuery(e.target.value)}
                    placeholder="Buscar barbeiro, bairro ou estilo..."
                    aria-label="Buscar perfis de barbeiros"
                    className="w-full h-10 pl-9 pr-3 rounded-xl border border-[#E5E7EB] bg-[#F8FAFC] text-xs text-[#111827] outline-none focus:border-[#1E5AF2]"
                  />
                </div>
              </div>

              {/* Filter Pills */}
              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={() => setProfileCategory('all')}
                  className={`h-9 px-3.5 rounded-xl text-xs font-semibold transition-colors cursor-pointer ${
                    profileCategory === 'all'
                      ? 'bg-[#141E6B] text-white'
                      : 'bg-[#F1F5F9] text-[#475569] hover:bg-[#E2E8F0]'
                  }`}
                >
                  Todos os Perfis
                </button>
                {PRICING_TABLE_CATEGORIES.map((cat) => (
                  <button
                    key={cat.id}
                    type="button"
                    onClick={() => setProfileCategory(cat.id)}
                    className={`h-9 px-3.5 rounded-xl text-xs font-semibold transition-colors cursor-pointer ${
                      profileCategory === cat.id
                        ? 'bg-[#141E6B] text-white'
                        : 'bg-[#F1F5F9] text-[#475569] hover:bg-[#E2E8F0]'
                    }`}
                  >
                    {cat.label}
                  </button>
                ))}
              </div>

              {filteredProfiles.length === 0 ? (
                <div className="rounded-2xl border border-dashed border-[#CBD5E1] bg-[#F8FAFC] p-8 text-center space-y-2">
                  <p className="font-display text-sm font-bold text-[#141E6B]">
                    {db.barbers.length === 0
                      ? 'Nenhum barbeiro cadastrado na equipe ainda'
                      : 'Nenhum perfil encontrado para este filtro'}
                  </p>
                  <p className="text-xs text-[#64748B]">
                    Cadastre profissionais no Painel SaaS (aba Equipe) para que
                    os perfis completos, notas e horários apareçam aqui.
                  </p>
                </div>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {filteredProfiles.map((prof) => (
                    <article
                      key={prof.id}
                      className="rounded-2xl border border-[#E5E7EB] bg-white p-4 shadow-2xs flex flex-col justify-between gap-4"
                    >
                      <div className="space-y-3">
                        <div className="flex items-start gap-3.5">
                          <button
                            type="button"
                            onClick={() => setSelectedBarberProfile(prof)}
                            className="w-15 h-15 rounded-2xl overflow-hidden border border-[#E5E7EB] shrink-0 bg-[#EEF4FF] cursor-pointer"
                          >
                            <Image
                              src={prof.avatarSrc}
                              alt={prof.name}
                              width={60}
                              height={60}
                              referrerPolicy="no-referrer"
                              className="w-full h-full object-cover object-top"
                            />
                          </button>
                          <div className="min-w-0 flex-1">
                            <div className="flex items-start justify-between gap-2">
                              <div>
                                <button
                                  type="button"
                                  onClick={() => setSelectedBarberProfile(prof)}
                                  className="font-display text-base font-bold text-[#141E6B] hover:text-[#1E5AF2] text-left cursor-pointer"
                                >
                                  {prof.name}
                                </button>
                                <p className="text-xs font-semibold text-[#1E5AF2]">
                                  {prof.specialty}
                                </p>
                              </div>
                              <span
                                className={`rounded-md px-2 py-0.5 text-[11px] font-bold shrink-0 ${
                                  prof.status === 'available'
                                    ? 'bg-[#E7F8F0] text-[#057A55]'
                                    : prof.status === 'busy'
                                      ? 'bg-[#FEF3C7] text-[#B45309]'
                                      : 'bg-[#F1F5F9] text-[#64748B]'
                                }`}
                              >
                                {prof.status === 'available'
                                  ? 'Disponível'
                                  : prof.status === 'busy'
                                    ? 'Ocupado'
                                    : 'Folga'}
                              </span>
                            </div>

                            <p className="text-xs text-[#64748B] flex items-center gap-1 mt-1 truncate">
                              <MapPin className="w-3.5 h-3.5 text-[#1E5AF2] shrink-0" />
                              <span className="truncate">{prof.address}</span>
                            </p>

                            <div className="mt-2 flex flex-wrap items-center gap-3 text-xs tabular-nums">
                              <span className="inline-flex items-center gap-1 font-bold text-[#111827]">
                                <Star className="w-3.5 h-3.5 fill-[#F59E0B] text-[#F59E0B]" />
                                {prof.rating.toFixed(1)} ({prof.reviewCount})
                              </span>
                              <span className="text-[#057A55] font-semibold">
                                {prof.experienceYears} anos exp.
                              </span>
                              <span className="text-[#141E6B] font-bold">
                                A partir de ${prof.startingPrice}
                              </span>
                            </div>
                          </div>
                        </div>

                        <p className="text-xs text-[#475569] line-clamp-2 leading-relaxed">
                          {prof.bio}
                        </p>

                        <div className="flex flex-wrap gap-1.5">
                          {prof.tags.map((tag) => (
                            <span
                              key={tag}
                              className="rounded-lg bg-[#F1F5F9] px-2.5 py-1 text-[11px] font-medium text-[#475569]"
                            >
                              {tag}
                            </span>
                          ))}
                        </div>
                      </div>

                      <div className="grid grid-cols-3 gap-2 pt-2 border-t border-[#F1F5F9]">
                        <button
                          type="button"
                          onClick={() => setSelectedBarberProfile(prof)}
                          className="h-10 rounded-xl border border-[#CBD5E1] text-xs font-semibold text-[#141E6B] hover:bg-[#F8FAFC] flex items-center justify-center cursor-pointer"
                        >
                          Ver Perfil
                        </button>

                        <button
                          type="button"
                          onClick={() =>
                            setMapDestination({
                              name: prof.shopName,
                              address: prof.address,
                              rating: prof.rating,
                              reviewCount: prof.reviewCount,
                              coordinates: prof.coordinates,
                            })
                          }
                          className="h-10 rounded-xl border border-[#CBD5E1] text-xs font-semibold text-[#141E6B] hover:bg-[#F8FAFC] flex items-center justify-center gap-1 cursor-pointer"
                        >
                          <Navigation className="w-3.5 h-3.5 text-[#1E5AF2]" />
                          <span>Maps</span>
                        </button>

                        <button
                          type="button"
                          onClick={() => {
                            setBookingDraft({
                              specialistId: prof.id,
                              step: 'book',
                            });
                            onOpenDetails();
                          }}
                          className="h-10 rounded-xl bg-[#1E5AF2] hover:bg-[#194ED6] text-white text-xs font-semibold flex items-center justify-center cursor-pointer"
                        >
                          Agendar
                        </button>
                      </div>
                    </article>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* ================================================================
              SECTION 5: FILA DE AGENDAMENTOS (ESPERA | AGENDADOS | CANCELADOS)
             ================================================================ */}
          {section === 'fila' && (
            <div className="space-y-5">
              <div
                role="tablist"
                aria-label="Status da fila de agendamentos"
                className="grid grid-cols-3 border-b border-[#E5E7EB]"
              >
                {(
                  [
                    { id: 'waiting', label: 'Espera' },
                    { id: 'scheduled', label: 'Agendados' },
                    { id: 'canceled', label: 'Cancelados' },
                  ] as const
                ).map((t) => {
                  const active = queueTab === t.id;
                  return (
                    <button
                      key={t.id}
                      type="button"
                      role="tab"
                      aria-selected={active}
                      onClick={() => setQueueTab(t.id)}
                      className={`relative h-11 text-sm font-semibold cursor-pointer ${
                        active ? 'text-[#1E5AF2]' : 'text-[#6B7280]'
                      }`}
                    >
                      {t.label}
                      {active && (
                        <span className="absolute bottom-0 left-4 right-4 h-0.5 rounded-full bg-[#1E5AF2]" />
                      )}
                    </button>
                  );
                })}
              </div>

              {filteredQueue.length === 0 ? (
                <div className="rounded-2xl border border-dashed border-[#CBD5E1] bg-[#F8FAFC] p-8 text-center space-y-2">
                  <p className="font-display text-sm font-bold text-[#141E6B]">
                    Nenhum agendamento nesta fila
                  </p>
                  <p className="text-xs text-[#64748B]">
                    Seus agendamentos confirmados, em espera ou cancelados
                    aparecerão aqui organizados por status.
                  </p>
                </div>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {filteredQueue.map((apt) => (
                    <article
                      key={apt.id}
                      className="rounded-2xl border border-[#E5E7EB] p-4 flex items-start gap-3.5"
                    >
                      <div className="w-16 h-20 rounded-xl overflow-hidden shrink-0 bg-[#E5E7EB]">
                        <Image
                          src={apt.imageSrc}
                          alt={apt.title}
                          width={64}
                          height={80}
                          referrerPolicy="no-referrer"
                          className="w-full h-full object-cover"
                        />
                      </div>
                      <div className="min-w-0 flex-1">
                        <p className="text-xs text-[#64748B] tabular-nums">
                          {apt.dateLabel} · {apt.timeLabel}
                        </p>
                        <h3 className="font-display text-sm font-bold text-[#111827] mt-0.5">
                          {apt.title}
                        </h3>
                        <p className="text-xs text-[#6B7280] mt-0.5">
                          {apt.specialistName} · {apt.address}
                        </p>
                        <div className="mt-3 flex gap-2">
                          <button
                            type="button"
                            onClick={onOpenDetails}
                            className="h-8 px-3 rounded-lg bg-[#1E5AF2] text-white text-xs font-semibold cursor-pointer"
                          >
                            Reagendar
                          </button>
                          {apt.status !== 'canceled' ? (
                            <button
                              type="button"
                              onClick={() =>
                                onUpdateAppointmentStatus(apt.id, 'canceled')
                              }
                              className="h-8 px-3 rounded-lg border border-[#DC2626] text-[#DC2626] text-xs font-semibold cursor-pointer"
                            >
                              Cancelar
                            </button>
                          ) : (
                            <button
                              type="button"
                              onClick={() =>
                                onUpdateAppointmentStatus(apt.id, 'scheduled')
                              }
                              className="h-8 px-3 rounded-lg border border-[#057A55] text-[#057A55] text-xs font-semibold cursor-pointer"
                            >
                              Reativar
                            </button>
                          )}
                        </div>
                      </div>
                    </article>
                  ))}
                </div>
              )}
            </div>
          )}
        </div>
      </div>

      {/* Rich Barber Profile Detail Modal */}
      {selectedBarberProfile && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={`Perfil do barbeiro ${selectedBarberProfile.name}`}
          className="fixed inset-0 z-50 bg-black/55 backdrop-blur-xs flex items-center justify-center p-4"
        >
          <div className="w-full max-w-lg max-h-[90vh] overflow-y-auto rounded-[24px] bg-white border border-[#E5E7EB] shadow-2xl overflow-hidden">
            <div className="bg-[#141E6B] text-white p-5 relative">
              <button
                type="button"
                onClick={() => setSelectedBarberProfile(null)}
                aria-label="Fechar perfil do barbeiro"
                className="absolute top-4 right-4 w-9 h-9 rounded-xl bg-white/15 hover:bg-white/25 flex items-center justify-center text-white cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>

              <div className="flex items-center gap-4 pr-10">
                <div className="w-18 h-18 rounded-2xl overflow-hidden border-2 border-white/40 shrink-0 bg-white/10">
                  <Image
                    src={selectedBarberProfile.avatarSrc}
                    alt={selectedBarberProfile.name}
                    width={72}
                    height={72}
                    referrerPolicy="no-referrer"
                    className="w-full h-full object-cover object-top"
                  />
                </div>
                <div className="min-w-0">
                  <h2 className="font-display text-lg font-bold text-white truncate">
                    {selectedBarberProfile.name}
                  </h2>
                  <p className="text-xs text-[#93C5FD] font-semibold">
                    {selectedBarberProfile.specialty}
                  </p>
                  <div className="mt-1.5 flex flex-wrap items-center gap-2 text-xs text-white/90 tabular-nums">
                    <span className="inline-flex items-center gap-1 font-semibold">
                      <Star className="w-3.5 h-3.5 fill-[#F59E0B] text-[#F59E0B]" />
                      {selectedBarberProfile.rating.toFixed(1)} (
                      {selectedBarberProfile.reviewCount})
                    </span>
                    <span>·</span>
                    <span>{selectedBarberProfile.experienceYears} anos exp.</span>
                    <span>·</span>
                    <span>Presença {selectedBarberProfile.attendanceRate}%</span>
                  </div>
                </div>
              </div>
            </div>

            <div className="p-5 sm:p-6 space-y-5 text-xs">
              <div className="space-y-1.5">
                <h3 className="font-display text-sm font-bold text-[#141E6B]">
                  Sobre o Profissional
                </h3>
                <p className="text-[#475569] leading-relaxed">
                  {selectedBarberProfile.bio}
                </p>
              </div>

              <div className="grid grid-cols-2 gap-3 rounded-2xl bg-[#F8FAFC] border border-[#E2E8F0] p-3.5">
                <div>
                  <span className="text-[#64748B] block">Expediente</span>
                  <strong className="text-[#111827] mt-0.5 block">
                    {selectedBarberProfile.workingHoursLabel}
                  </strong>
                </div>
                <div>
                  <span className="text-[#64748B] block">Próximo Horário</span>
                  <strong className="text-[#1E5AF2] mt-0.5 block">
                    {selectedBarberProfile.nextAvailableSlot}
                  </strong>
                </div>
                <div>
                  <span className="text-[#64748B] block">Unidade / Bairro</span>
                  <strong className="text-[#111827] mt-0.5 block">
                    {selectedBarberProfile.neighborhood}
                  </strong>
                </div>
                <div>
                  <span className="text-[#64748B] block">Portfólio</span>
                  <strong className="text-[#111827] mt-0.5 block">
                    {selectedBarberProfile.instagramHandle ||
                      selectedBarberProfile.shopName}
                  </strong>
                </div>
              </div>

              {selectedBarberProfile.tags.length > 0 && (
                <div>
                  <h3 className="font-display text-sm font-bold text-[#141E6B] mb-2">
                    Especialidades
                  </h3>
                  <div className="flex flex-wrap gap-1.5">
                    {selectedBarberProfile.tags.map((tag) => (
                      <span
                        key={tag}
                        className="rounded-lg bg-[#EEF4FF] text-[#1E5AF2] px-2.5 py-1 text-[11px] font-semibold"
                      >
                        {tag}
                      </span>
                    ))}
                  </div>
                </div>
              )}

              {activeCatalogServices.length > 0 && (
                <div>
                  <h3 className="font-display text-sm font-bold text-[#141E6B] mb-2">
                    Serviços Disponíveis com este Barbeiro
                  </h3>
                  <div className="divide-y divide-[#F1F5F9] rounded-xl border border-[#E5E7EB]">
                    {activeCatalogServices.slice(0, 4).map((srv) => (
                      <div
                        key={srv.id}
                        className="px-3 py-2.5 flex items-center justify-between gap-2"
                      >
                        <div>
                          <p className="font-semibold text-[#111827]">
                            {srv.name}
                          </p>
                          <p className="text-[11px] text-[#64748B]">
                            {srv.durationMinutes} min · VIP ${srv.vipPrice}
                          </p>
                        </div>
                        <span className="font-display font-bold text-[#141E6B] tabular-nums">
                          ${srv.standardPrice}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => {
                    const barberId = selectedBarberProfile.id;
                    setSelectedBarberProfile(null);
                    setBookingDraft({
                      specialistId: barberId,
                      step: 'book',
                    });
                    onOpenDetails();
                  }}
                  className="h-11 rounded-xl bg-[#1E5AF2] hover:bg-[#194ED6] text-white font-semibold flex items-center justify-center gap-1.5 cursor-pointer"
                >
                  <Calendar className="w-3.5 h-3.5" />
                  <span>Agendar</span>
                </button>

                <button
                  type="button"
                  onClick={async () => {
                    const prof = selectedBarberProfile;
                    await startBarberThread(prof.id);
                    setSelectedBarberProfile(null);
                    onOpenMessages();
                  }}
                  className="h-11 rounded-xl border border-[#1E5AF2] text-[#1E5AF2] hover:bg-[#EEF4FF] font-semibold flex items-center justify-center gap-1.5 cursor-pointer"
                >
                  <MessageSquare className="w-3.5 h-3.5" />
                  <span>Enviar Mensagem</span>
                </button>

                <button
                  type="button"
                  onClick={() => {
                    const prof = selectedBarberProfile;
                    setSelectedBarberProfile(null);
                    setMapDestination({
                      name: prof.shopName,
                      address: prof.address,
                      rating: prof.rating,
                      reviewCount: prof.reviewCount,
                      coordinates: prof.coordinates,
                    });
                  }}
                  className="h-11 rounded-xl border border-[#CBD5E1] text-[#141E6B] hover:bg-[#F8FAFC] font-semibold flex items-center justify-center gap-1.5 cursor-pointer"
                >
                  <Navigation className="w-3.5 h-3.5 text-[#1E5AF2]" />
                  <span>Maps</span>
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      <GoogleMapsRouteModal
        isOpen={Boolean(mapDestination)}
        onClose={() => setMapDestination(null)}
        googleMapsApiKey={googleMapsApiKey}
        destination={
          mapDestination ?? {
            name: activeReservation?.shopName ?? db.shop.name,
            address: activeReservation?.address ?? db.shop.address,
            rating: activeReservation?.rating ?? db.shop.rating,
            reviewCount: activeReservation?.reviewCount ?? db.shop.reviewCount,
            coordinates: activeReservation?.coordinates ?? db.shop.coordinates,
          }
        }
      />
    </div>
  );
}
