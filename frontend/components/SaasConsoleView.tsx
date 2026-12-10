'use client';

import { useMemo, useRef, useState } from 'react';
import Image from 'next/image';
import {
  BarChart3,
  Calendar,
  CheckCircle2,
  Database,
  Download,
  Lock,
  Pencil,
  Play,
  Plus,
  RotateCcw,
  Scissors,
  Search,
  Sparkles,
  Store,
  Tag,
  Trash2,
  Unlock,
  Upload,
  UserPlus,
  Users,
  Wallet,
  X,
} from 'lucide-react';
import { useNextCutStore } from '@/components/NextCutStoreProvider';
import { DEFAULT_TIME_SLOTS } from '@/lib/checkout';
import {
  PRICING_TABLE_CATEGORIES,
  STAGE_METADATA,
  STAGE_ORDER,
} from '@/lib/reservations';
import {
  BARBER_AVATAR_PRESETS,
  NEXTCUT_STATE_VERSION,
  PAYMENT_METHOD_LABELS,
  calculateBarberCommissions,
  calculateSaasKpis,
  calculateWeeklyRevenueSeries,
  filterClientsCrm,
  filterTransactions,
  generateFinancialCsv,
} from '@/lib/saas';
import type {
  BarberMemberRecord,
  BarberShiftStatus,
  CatalogServiceRecord,
  ClientCustomerRecord,
  CouponRecord,
  MemberTierId,
  NextCutDatabaseState,
  PaymentMethodId,
  PricingServiceRow,
  SaasSectionId,
  TransactionStatus,
} from '@/types/domain';

interface SaasConsoleViewProps {
  onSwitchToClient: () => void;
}

const SAAS_NAV_ITEMS: readonly {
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

const TIER_LABEL_MAP: Record<MemberTierId, string> = {
  silver: 'Silver',
  gold: 'Gold',
  platinum: 'Platinum',
  diamond: 'Diamond',
};

const BARBER_STATUS_LABELS: Record<BarberShiftStatus, string> = {
  available: 'Disponível',
  busy: 'Ocupado',
  off: 'Folga',
};

export default function SaasConsoleView({
  onSwitchToClient,
}: SaasConsoleViewProps) {
  const {
    db,
    isSyncing,
    dataSourceMode,
    saasSection,
    setSaasSection,
    updateShopSettings,
    createBooking,
    updateReservationStage,
    promoteAppointmentToChair,
    deleteAppointment,
    updateAppointmentStatus,
    upsertService,
    toggleServiceActive,
    deleteService,
    upsertCoupon,
    toggleCouponActive,
    deleteCoupon,
    upsertClient,
    deleteClient,
    upsertBarber,
    updateBarberStatus,
    deleteBarber,
    toggleTimeSlotLock,
    updateTransactionStatus,
    deleteTransaction,
    resetDemoState,
    loadDemoData,
    importDatabaseState,
  } = useNextCutStore();

  const [hoveredDayIndex, setHoveredDayIndex] = useState<number | null>(null);
  const [feedbackBanner, setFeedbackBanner] = useState<string | null>(null);
  const jsonInputRef = useRef<HTMLInputElement | null>(null);

  // Schedule Filters & Quick Walk-In Modal
  const [scheduleFilter, setScheduleFilter] = useState<
    'all' | 'scheduled' | 'waiting' | 'canceled'
  >('all');
  const [scheduleQuery, setScheduleQuery] = useState('');
  const [showWalkInModal, setShowWalkInModal] = useState(false);
  const [walkInClientName, setWalkInClientName] = useState('');
  const [walkInServiceId, setWalkInServiceId] = useState('');
  const [walkInBarberId, setWalkInBarberId] = useState('');
  const [walkInTime, setWalkInTime] = useState('14:00');
  const [walkInPayment, setWalkInPayment] = useState<PaymentMethodId>('pix');

  // CRM State (Create + Edit)
  const [clientQuery, setClientQuery] = useState('');
  const [clientTierFilter, setClientTierFilter] = useState<
    MemberTierId | 'all'
  >('all');
  const [showClientModal, setShowClientModal] = useState(false);
  const [editingClientId, setEditingClientId] = useState<string | undefined>();
  const [newClientName, setNewClientName] = useState('');
  const [newClientEmail, setNewClientEmail] = useState('');
  const [newClientPhone, setNewClientPhone] = useState('');
  const [newClientNeighborhood, setNewClientNeighborhood] = useState('');
  const [newClientTier, setNewClientTier] = useState<MemberTierId>('silver');
  const [newClientPoints, setNewClientPoints] = useState(0);
  const [newClientNotes, setNewClientNotes] = useState('');

  // Catalog CRUD State (Service + Coupon)
  const [showServiceModal, setShowServiceModal] = useState(false);
  const [editingServiceId, setEditingServiceId] = useState<
    string | undefined
  >();
  const [srvName, setSrvName] = useState('');
  const [srvShortName, setSrvShortName] = useState('');
  const [srvDescription, setSrvDescription] = useState('');
  const [srvCategory, setSrvCategory] =
    useState<PricingServiceRow['category']>('cortes');
  const [srvDuration, setSrvDuration] = useState(40);
  const [srvStdPrice, setSrvStdPrice] = useState(25);
  const [srvVipPrice, setSrvVipPrice] = useState(20);

  const [showCouponModal, setShowCouponModal] = useState(false);
  const [editingCouponId, setEditingCouponId] = useState<string | undefined>();
  const [couponCode, setCouponCode] = useState('');
  const [couponType, setCouponType] = useState<'fixed' | 'percent'>('fixed');
  const [couponValue, setCouponValue] = useState(10);
  const [couponLabel, setCouponLabel] = useState('');
  const [couponExpiresAt, setCouponExpiresAt] = useState('31/12/2026');

  // Team CRUD State (Full Barber Profile Create/Edit)
  const [showBarberModal, setShowBarberModal] = useState(false);
  const [editingBarberId, setEditingBarberId] = useState<string | undefined>();
  const [barberName, setBarberName] = useState('');
  const [barberSpecialty, setBarberSpecialty] = useState('');
  const [barberCategory, setBarberCategory] =
    useState<PricingServiceRow['category']>('cortes');
  const [barberNeighborhood, setBarberNeighborhood] = useState('');
  const [barberBio, setBarberBio] = useState('');
  const [barberExperienceYears, setBarberExperienceYears] = useState(3);
  const [barberWorkingHours, setBarberWorkingHours] = useState(
    'Seg–Sáb · 08:30 às 19:30'
  );
  const [barberInstagram, setBarberInstagram] = useState('');
  const [barberAvatarSrc, setBarberAvatarSrc] = useState(
    BARBER_AVATAR_PRESETS[0].src
  );
  const [barberTagsInput, setBarberTagsInput] = useState(
    'Degradê, Navalha, Visagismo'
  );
  const [barberCommission, setBarberCommission] = useState(50);
  const [barberPrice, setBarberPrice] = useState(25);
  const [barberNextSlot, setBarberNextSlot] = useState('Hoje · 16:00');
  const [barberStatus, setBarberStatus] =
    useState<BarberShiftStatus>('available');

  // Shop Settings Form State (synchronized on edit tab)
  const [shopFormDraft, setShopFormDraft] = useState<{
    name: string;
    tagline: string;
    address: string;
    cityState: string;
    phone: string;
    openHoursLabel: string;
    lat: string;
    lng: string;
  } | null>(null);

  const currentShopForm = shopFormDraft ?? {
    name: db.shop.name,
    tagline: db.shop.tagline,
    address: db.shop.address,
    cityState: db.shop.cityState,
    phone: db.shop.phone,
    openHoursLabel: db.shop.openHoursLabel,
    lat: String(db.shop.coordinates.lat),
    lng: String(db.shop.coordinates.lng),
  };

  // Finance Filters
  const [txMethodFilter, setTxMethodFilter] = useState<
    PaymentMethodId | 'all'
  >('all');
  const [txStatusFilter, setTxStatusFilter] = useState<
    TransactionStatus | 'all'
  >('all');
  const [txQuery, setTxQuery] = useState('');

  const activeServices = useMemo(
    () => db.services.filter((s) => s.active),
    [db.services]
  );
  const kpis = useMemo(() => calculateSaasKpis(db), [db]);
  const weeklySeries = useMemo(
    () => calculateWeeklyRevenueSeries(db.transactions),
    [db.transactions]
  );
  const maxRevenueBar = useMemo(
    () => Math.max(1, ...weeklySeries.map((d) => d.amount)),
    [weeklySeries]
  );
  const commissions = useMemo(
    () => calculateBarberCommissions(db.transactions, db.barbers),
    [db.transactions, db.barbers]
  );

  const filteredAppointments = useMemo(() => {
    const q = scheduleQuery.trim().toLowerCase();
    return db.appointments.filter((apt) => {
      if (scheduleFilter !== 'all' && apt.status !== scheduleFilter) {
        return false;
      }
      if (!q) return true;
      return (
        apt.title.toLowerCase().includes(q) ||
        apt.clientName.toLowerCase().includes(q) ||
        apt.specialistName.toLowerCase().includes(q)
      );
    });
  }, [db.appointments, scheduleFilter, scheduleQuery]);

  const filteredClients = useMemo(
    () => filterClientsCrm(db.clients, clientQuery, clientTierFilter),
    [db.clients, clientQuery, clientTierFilter]
  );

  const filteredTransactions = useMemo(
    () =>
      filterTransactions(
        db.transactions,
        txMethodFilter,
        txStatusFilter,
        txQuery
      ),
    [db.transactions, txMethodFilter, txStatusFilter, txQuery]
  );

  const activeStageIndex = db.activeReservation
    ? STAGE_ORDER.indexOf(db.activeReservation.stage)
    : -1;

  const notify = (msg: string) => {
    setFeedbackBanner(msg);
  };

  // Open Modals Helpers (event-driven initialization for React 19 cleanliness)
  const openWalkInModal = () => {
    setWalkInClientName('');
    setWalkInServiceId(activeServices[0]?.id ?? '');
    setWalkInBarberId(db.barbers[0]?.id ?? '');
    const firstUnlocked = DEFAULT_TIME_SLOTS.find(
      (sl) => !db.blockedTimeSlots.includes(sl.time)
    );
    setWalkInTime(firstUnlocked?.time ?? '14:00');
    setWalkInPayment('pix');
    setShowWalkInModal(true);
  };

  const openClientModal = (client?: ClientCustomerRecord) => {
    if (client) {
      setEditingClientId(client.id);
      setNewClientName(client.name);
      setNewClientEmail(client.email);
      setNewClientPhone(client.phone);
      setNewClientNeighborhood(client.neighborhood);
      setNewClientTier(client.memberLevel);
      setNewClientPoints(client.points);
      setNewClientNotes(client.notes || '');
    } else {
      setEditingClientId(undefined);
      setNewClientName('');
      setNewClientEmail('');
      setNewClientPhone('');
      setNewClientNeighborhood(db.shop.cityState || '');
      setNewClientTier('silver');
      setNewClientPoints(0);
      setNewClientNotes('');
    }
    setShowClientModal(true);
  };

  const openServiceModal = (service?: CatalogServiceRecord) => {
    if (service) {
      setEditingServiceId(service.id);
      setSrvName(service.name);
      setSrvShortName(service.shortName);
      setSrvDescription(service.description);
      setSrvCategory(service.category);
      setSrvDuration(service.durationMinutes);
      setSrvStdPrice(service.standardPrice);
      setSrvVipPrice(service.vipPrice);
    } else {
      setEditingServiceId(undefined);
      setSrvName('');
      setSrvShortName('');
      setSrvDescription('');
      setSrvCategory('cortes');
      setSrvDuration(40);
      setSrvStdPrice(25);
      setSrvVipPrice(20);
    }
    setShowServiceModal(true);
  };

  const openCouponModal = (coupon?: CouponRecord) => {
    if (coupon) {
      setEditingCouponId(coupon.id);
      setCouponCode(coupon.code);
      setCouponType(coupon.type);
      setCouponValue(coupon.value);
      setCouponLabel(coupon.label);
      setCouponExpiresAt(coupon.expiresAtLabel || '31/12/2026');
    } else {
      setEditingCouponId(undefined);
      setCouponCode('');
      setCouponType('fixed');
      setCouponValue(10);
      setCouponLabel('');
      setCouponExpiresAt('31/12/2026');
    }
    setShowCouponModal(true);
  };

  const openBarberModal = (barber?: BarberMemberRecord) => {
    if (barber) {
      setEditingBarberId(barber.id);
      setBarberName(barber.name);
      setBarberSpecialty(barber.specialty);
      setBarberCategory(barber.category);
      setBarberNeighborhood(barber.neighborhood);
      setBarberBio(barber.bio);
      setBarberExperienceYears(barber.experienceYears);
      setBarberWorkingHours(barber.workingHoursLabel);
      setBarberInstagram(barber.instagramHandle || '');
      setBarberAvatarSrc(barber.avatarSrc);
      setBarberTagsInput(barber.tags.join(', '));
      setBarberCommission(barber.commissionPercent);
      setBarberPrice(barber.startingPrice);
      setBarberNextSlot(barber.nextAvailableSlot);
      setBarberStatus(barber.status);
    } else {
      setEditingBarberId(undefined);
      setBarberName('');
      setBarberSpecialty('');
      setBarberCategory('cortes');
      setBarberNeighborhood(db.shop.cityState || '');
      setBarberBio('');
      setBarberExperienceYears(3);
      setBarberWorkingHours(db.shop.openHoursLabel || 'Seg–Sáb · 08:30 às 19:30');
      setBarberInstagram('');
      setBarberAvatarSrc(
        BARBER_AVATAR_PRESETS[db.barbers.length % BARBER_AVATAR_PRESETS.length]
          .src
      );
      setBarberTagsInput('Degradê, Navalha, Visagismo');
      setBarberCommission(50);
      setBarberPrice(25);
      setBarberNextSlot('Hoje · 16:00');
      setBarberStatus('available');
    }
    setShowBarberModal(true);
  };

  // Submit Handlers
  const handleCreateWalkIn = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!walkInClientName.trim() || !walkInServiceId || !walkInBarberId) return;
    await createBooking({
      clientName: walkInClientName.trim(),
      serviceIds: [walkInServiceId],
      barberId: walkInBarberId,
      dateLabel: 'Hoje · Atendimento Balcão',
      shortDateTimeLabel: `Hoje - ${walkInTime}`,
      timeLabel: walkInTime,
      paymentMethod: walkInPayment,
      source: 'saas_counter',
    });
    setWalkInClientName('');
    setShowWalkInModal(false);
    notify('Novo agendamento de balcão registrado e sincronizado.');
  };

  const handleSaveClient = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newClientName.trim() || !newClientEmail.trim()) return;
    await upsertClient({
      id: editingClientId,
      name: newClientName.trim(),
      email: newClientEmail.trim(),
      phone: newClientPhone.trim() || '(00) 00000-0000',
      neighborhood: newClientNeighborhood.trim() || db.shop.cityState,
      memberLevel: newClientTier,
      points: Number.isFinite(newClientPoints) ? newClientPoints : 0,
      notes: newClientNotes.trim(),
    });
    setShowClientModal(false);
    notify(
      editingClientId
        ? 'Ficha do cliente atualizada com sucesso.'
        : 'Cliente adicionado ao CRM com sucesso.'
    );
  };

  const handleSaveService = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!srvName.trim()) return;
    await upsertService({
      id: editingServiceId,
      name: srvName.trim(),
      shortName: srvShortName.trim() || srvName.trim().slice(0, 14),
      description:
        srvDescription.trim() || 'Atendimento especializado da barbearia.',
      category: srvCategory,
      durationMinutes: srvDuration,
      standardPrice: srvStdPrice,
      vipPrice: srvVipPrice,
      popular: true,
      active: true,
    });
    setShowServiceModal(false);
    notify(
      editingServiceId
        ? 'Serviço atualizado no catálogo e no App do Cliente.'
        : 'Serviço publicado na Tabela de Preços e Checkout do App do Cliente.'
    );
  };

  const handleSaveCoupon = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!couponCode.trim()) return;
    const ok = await upsertCoupon({
      id: editingCouponId,
      code: couponCode.trim().toUpperCase(),
      type: couponType,
      value: couponValue,
      label:
        couponLabel.trim() ||
        `Cupom ${couponCode.trim().toUpperCase()} (${
          couponType === 'fixed' ? `-$${couponValue}` : `${couponValue}% OFF`
        })`,
      expiresAtLabel: couponExpiresAt.trim() || '31/12/2026',
    });
    if (!ok) return;
    setShowCouponModal(false);
    notify(
      editingCouponId
        ? 'Cupom promocional atualizado.'
        : 'Cupom promocional ativado para uso imediato no Checkout.'
    );
  };

  const handleSaveBarber = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!barberName.trim()) return;
    const parsedTags = barberTagsInput
      .split(',')
      .map((t) => t.trim())
      .filter(Boolean);
    const ok = await upsertBarber({
      id: editingBarberId,
      name: barberName.trim(),
      shopName: db.shop.name,
      specialty: barberSpecialty.trim() || 'Corte & Visagismo',
      category: barberCategory,
      neighborhood: barberNeighborhood.trim() || db.shop.cityState,
      bio:
        barberBio.trim() ||
        'Especialista em cortes masculinos, acabamento milim?trico e atendimento pontual.',
      experienceYears: Math.max(1, barberExperienceYears),
      workingHoursLabel: barberWorkingHours.trim() || db.shop.openHoursLabel,
      instagramHandle: barberInstagram.trim() || undefined,
      avatarSrc: barberAvatarSrc,
      tags: parsedTags.length > 0 ? parsedTags : ['Corte', 'Barba'],
      commissionPercent: barberCommission,
      startingPrice: barberPrice,
      nextAvailableSlot: barberNextSlot.trim() || 'Hoje ?s 16:00',
      status: barberStatus,
    });
    if (!ok) return;
    setShowBarberModal(false);
    notify(
      editingBarberId
        ? 'Perfil do barbeiro atualizado e sincronizado.'
        : 'Barbeiro adicionado ? equipe e vis?vel em Encontrar Perfis.'
    );
  };

  const handleSaveShopSettings = async (e: React.FormEvent) => {
    e.preventDefault();
    const lat = Number(currentShopForm.lat);
    const lng = Number(currentShopForm.lng);
    await updateShopSettings({
      name: currentShopForm.name.trim() || 'Minha Barbearia',
      tagline: currentShopForm.tagline.trim(),
      address: currentShopForm.address.trim(),
      cityState: currentShopForm.cityState.trim(),
      phone: currentShopForm.phone.trim(),
      openHoursLabel: currentShopForm.openHoursLabel.trim(),
      coordinates: {
        lat: Number.isFinite(lat) ? lat : db.shop.coordinates.lat,
        lng: Number.isFinite(lng) ? lng : db.shop.coordinates.lng,
      },
    });
    setShopFormDraft(null);
    notify(
      'Dados da barbearia salvos! Endereço, nome e mapa foram atualizados em todo o app.'
    );
  };

  const handleDownloadCsv = () => {
    const csv = generateFinancialCsv(filteredTransactions);
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = 'nextcut-financeiro.csv';
    link.click();
    URL.revokeObjectURL(url);
    notify('Planilha CSV financeira exportada com sucesso.');
  };

  const handleExportJsonBackup = () => {
    const blob = new Blob([JSON.stringify(db, null, 2)], {
      type: 'application/json;charset=utf-8;',
    });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = 'nextcut-backup.json';
    link.click();
    URL.revokeObjectURL(url);
    notify('Backup completo JSON exportado para importação ou migração.');
  };

  const handleImportJsonBackup = async (
    e: React.ChangeEvent<HTMLInputElement>
  ) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const text = await file.text();
      const parsed = JSON.parse(text) as NextCutDatabaseState;
      if (
        !parsed ||
        !parsed.shop ||
        !Array.isArray(parsed.services) ||
        !Array.isArray(parsed.barbers)
      ) {
        notify('Arquivo JSON inválido para o formato NextCut.');
        return;
      }
      await importDatabaseState({
        ...parsed,
        version: NEXTCUT_STATE_VERSION,
      });
      setShopFormDraft(null);
      notify('Snapshot JSON importado e aplicado em todo o sistema!');
    } catch {
      notify('Não foi possível ler o arquivo JSON selecionado.');
    } finally {
      e.target.value = '';
    }
  };

  const setupChecks = [
    {
      label: 'Nome e endereço da barbearia configurados',
      done:
        db.shop.name !== 'Minha Barbearia' &&
        db.shop.address !== 'Endereço ainda não configurado',
      actionLabel: 'Configurar',
      onClick: () => setSaasSection('shop'),
    },
    {
      label: 'Pelo menos 1 barbeiro cadastrado na equipe',
      done: db.barbers.length > 0,
      actionLabel: 'Adicionar barbeiro',
      onClick: () => {
        setSaasSection('team');
        openBarberModal();
      },
    },
    {
      label: 'Pelo menos 1 serviço ativo no catálogo',
      done: activeServices.length > 0,
      actionLabel: 'Criar Serviço',
      onClick: () => {
        setSaasSection('catalog');
        openServiceModal();
      },
    },
  ];

  return (
    <div className="w-full px-3 sm:px-5 lg:px-0 pt-3 lg:pt-0 pb-24 lg:pb-10 space-y-5 sm:space-y-6">
      {/* Top SaaS Header Bar */}
      <header className="rounded-[24px] bg-[#141E6B] text-white p-4 sm:p-6 shadow-[0_14px_34px_rgba(20,30,107,0.18)]">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <p className="text-xs text-white/75 font-medium">
              {db.shop.name} · Gestão SaaS da Barbearia
            </p>
            <h1 className="font-display text-xl sm:text-2xl font-bold tracking-tight mt-0.5 text-balance">
              Painel Administrativo NextCut
            </h1>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={openWalkInModal}
              className="h-10 px-4 rounded-xl bg-[#2D8AF8] hover:bg-[#1E5AF2] text-white text-xs font-semibold flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              <span>Novo Encaixe</span>
            </button>
            <button
              type="button"
              onClick={onSwitchToClient}
              className="h-10 px-3.5 rounded-xl bg-white/12 hover:bg-white/20 text-white text-xs font-semibold whitespace-nowrap shrink-0 cursor-pointer"
            >
              Ver App do Cliente
            </button>
          </div>
        </div>

        {/* Section Tabs */}
        <nav
          aria-label="Seções do Painel SaaS"
          className="mt-4 sm:mt-5 flex sm:flex-wrap items-center gap-1.5 overflow-x-auto pb-1 sm:pb-0 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
        >
          {SAAS_NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const active = saasSection === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setSaasSection(item.id)}
                className={`h-9 px-3 rounded-xl text-xs font-semibold flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer ${
                  active
                    ? 'bg-white text-[#141E6B] shadow-xs'
                    : 'bg-white/10 text-white/85 hover:bg-white/18'
                }`}
              >
                <Icon className="w-3.5 h-3.5 shrink-0" />
                <span>{item.label}</span>
              </button>
            );
          })}
        </nav>
      </header>

      {feedbackBanner && (
        <div
          role="status"
          className="rounded-xl border border-[#BBF7D0] bg-[#F0FDF4] px-4 py-3 text-xs font-semibold text-[#15803D] flex items-center justify-between gap-3"
        >
          <span>{feedbackBanner}</span>
          <button
            type="button"
            onClick={() => setFeedbackBanner(null)}
            aria-label="Fechar notificação"
            className="p-1 text-[#15803D] hover:text-[#111827] cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* ================================================================
          1. VISÃO GERAL (KPIs + CHARTS + LIVE CHAIR SYNC + SETUP STATUS)
         ================================================================ */}
      {saasSection === 'overview' && (
        <div className="space-y-6">
          {/* Setup Checklist if starting from zero */}
          {(db.barbers.length === 0 || activeServices.length === 0) && (
            <div className="rounded-[22px] border border-[#BFDBFE] bg-[#EFF6FF] p-5 space-y-4">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div>
                  <p className="font-display text-base font-bold text-[#141E6B]">
                    Sistema Zerado — Comece do Zero em 3 Passos
                  </p>
                  <p className="text-xs text-[#475569] mt-0.5">
                    Nenhum dado fictício foi pré-carregado. Cadastre os dados
                    reais da sua barbearia ou carregue exemplos se quiser testar
                    rápido.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={async () => {
                    await loadDemoData();
                    setShopFormDraft(null);
                    notify(
                      'Dados de exemplo carregados! Você pode zerar novamente a qualquer momento.'
                    );
                  }}
                  className="h-9 px-3.5 rounded-xl bg-white border border-[#93C5FD] text-[#1E5AF2] hover:bg-[#DBEAFE] text-xs font-semibold flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <Play className="w-3.5 h-3.5" />
                  <span>Carregar Dados de Exemplo</span>
                </button>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                {setupChecks.map((check) => (
                  <div
                    key={check.label}
                    className="rounded-xl bg-white border border-[#DBEAFE] p-3.5 flex items-center justify-between gap-3"
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
                      <CheckCircle2
                        className={`w-4 h-4 shrink-0 ${
                          check.done ? 'text-[#057A55]' : 'text-[#94A3B8]'
                        }`}
                      />
                      <span
                        className={`text-xs font-medium ${
                          check.done
                            ? 'text-[#057A55] line-through'
                            : 'text-[#111827]'
                        }`}
                      >
                        {check.label}
                      </span>
                    </div>
                    {!check.done && (
                      <button
                        type="button"
                        onClick={check.onClick}
                        className="px-2.5 py-1 rounded-lg bg-[#1E5AF2] text-white text-[11px] font-semibold shrink-0 cursor-pointer"
                      >
                        {check.actionLabel}
                      </button>
                    )}
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* 4 KPI Summary Cards */}
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="rounded-2xl bg-white border border-[#E5E7EB] p-4 sm:p-5">
              <p className="text-xs font-medium text-[#64748B]">
                Receita Confirmada
              </p>
              <p className="mt-2 font-display text-2xl sm:text-3xl font-bold text-[#111827] tabular-nums">
                ${kpis.totalRevenue}
              </p>
              <p className="mt-1 text-xs text-[#057A55] font-semibold tabular-nums">
                {kpis.paidTransactionsCount} pagamentos liquidados
              </p>
            </div>

            <div className="rounded-2xl bg-white border border-[#E5E7EB] p-4 sm:p-5">
              <p className="text-xs font-medium text-[#64748B]">
                Ocupação da Agenda
              </p>
              <p className="mt-2 font-display text-2xl sm:text-3xl font-bold text-[#111827] tabular-nums">
                {kpis.occupancyRatePercent}%
              </p>
              <p className="mt-1 text-xs text-[#1E5AF2] font-semibold tabular-nums">
                {kpis.activeAppointmentsCount} horários ativos hoje
              </p>
            </div>

            <div className="rounded-2xl bg-white border border-[#E5E7EB] p-4 sm:p-5">
              <p className="text-xs font-medium text-[#64748B]">Ticket Médio</p>
              <p className="mt-2 font-display text-2xl sm:text-3xl font-bold text-[#111827] tabular-nums">
                ${kpis.averageTicket}
              </p>
              <p className="mt-1 text-xs text-[#64748B] tabular-nums">
                +${kpis.pendingAmount} pendente no balcão
              </p>
            </div>

            <div className="rounded-2xl bg-white border border-[#E5E7EB] p-4 sm:p-5">
              <p className="text-xs font-medium text-[#64748B]">
                Taxa de Presença
              </p>
              <p className="mt-2 font-display text-2xl sm:text-3xl font-bold text-[#111827] tabular-nums">
                {kpis.attendanceRatePercent}%
              </p>
              <p className="mt-1 text-xs text-[#057A55] font-semibold tabular-nums">
                {db.clients.length} clientes no CRM
              </p>
            </div>
          </div>

          {/* 2-Column SaaS Operational Split */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
            {/* Weekly Revenue Chart */}
            <div className="lg:col-span-7 rounded-[22px] bg-white border border-[#E5E7EB] p-5 sm:p-6">
              <div className="flex items-center justify-between gap-4 mb-5">
                <div>
                  <h2 className="font-display text-base font-bold text-[#111827]">
                    Faturamento Semanal da Barbearia
                  </h2>
                  <p className="text-xs text-[#64748B]">
                    Soma automática das transações pagas na semana atual
                  </p>
                </div>
                <span className="text-xs font-semibold text-[#1E5AF2] tabular-nums whitespace-nowrap">
                  Semana Atual
                </span>
              </div>

              <div className="h-52 flex items-end justify-between gap-2 sm:gap-4 pt-6 border-b border-[#F1F5F9] pb-3">
                {weeklySeries.map((day, idx) => {
                  const hasValue = day.amount > 0;
                  const pct = hasValue
                    ? Math.max(16, Math.round((day.amount / maxRevenueBar) * 100))
                    : 4;
                  const highlighted = hoveredDayIndex === idx;
                  return (
                    <button
                      key={day.dayLabel}
                      type="button"
                      onMouseEnter={() => setHoveredDayIndex(idx)}
                      onMouseLeave={() => setHoveredDayIndex(null)}
                      onClick={() => setHoveredDayIndex(idx)}
                      className="flex-1 h-full flex flex-col items-center justify-end gap-2 group cursor-pointer"
                    >
                      <span className="text-[11px] font-bold text-[#111827] tabular-nums">
                        ${day.amount}
                      </span>
                      <div className="w-full max-w-[40px] flex-1 flex items-end">
                        <div
                          className={`w-full rounded-t-xl transition-all duration-200 ${
                            !hasValue
                              ? 'bg-[#E2E8F0]'
                              : highlighted
                                ? 'bg-[#1E5AF2]'
                                : 'bg-[#93C5FD] group-hover:bg-[#1E5AF2]'
                          }`}
                          style={{ height: `${pct}%` }}
                        />
                      </div>
                      <span className="text-xs font-semibold text-[#64748B]">
                        {day.dayLabel}
                      </span>
                    </button>
                  );
                })}
              </div>

              <div className="mt-4 flex flex-wrap items-center justify-between gap-2 text-xs text-[#64748B] tabular-nums">
                <span>
                  {hoveredDayIndex !== null
                    ? `${weeklySeries[hoveredDayIndex].dayLabel}: ${weeklySeries[hoveredDayIndex].count} atendimentos · $${weeklySeries[hoveredDayIndex].amount}`
                    : kpis.paidTransactionsCount === 0
                      ? 'Nenhum pagamento liquidado ainda nesta semana'
                      : `Total semanal liquidado: $${kpis.totalRevenue}`}
                </span>
                <button
                  type="button"
                  onClick={() => setSaasSection('finance')}
                  className="font-semibold text-[#1E5AF2] hover:underline cursor-pointer"
                >
                  Abrir relatório financeiro →
                </button>
              </div>
            </div>

            {/* Live Active Chair Control (Null-safe for empty state) */}
            <div className="lg:col-span-5 rounded-[22px] bg-white border border-[#E5E7EB] p-5 sm:p-6 space-y-4">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <h2 className="font-display text-base font-bold text-[#111827]">
                    Cadeira ao Vivo · Sync Cliente
                  </h2>
                  <p className="text-xs text-[#64748B]">
                    Altere a etapa em tempo real para atualizar a tela Reserva
                    do cliente
                  </p>
                </div>
                {db.activeReservation && (
                  <span className="text-xs font-bold text-[#1E5AF2] whitespace-nowrap">
                    {STAGE_METADATA[db.activeReservation.stage].label}
                  </span>
                )}
              </div>

              {db.activeReservation ? (
                <>
                  <div className="rounded-xl bg-[#F8FAFC] border border-[#E2E8F0] p-3.5 space-y-2">
                    <p className="font-display text-sm font-bold text-[#141E6B]">
                      {db.activeReservation.title}
                    </p>
                    <p className="text-xs text-[#475569] tabular-nums">
                      {db.activeReservation.dateTimeLabel} ·{' '}
                      {db.activeReservation.specialistName}
                    </p>
                    <p className="text-xs font-semibold text-[#111827] tabular-nums">
                      Total: ${db.activeReservation.total} ·{' '}
                      {db.activeReservation.paymentMethod}
                    </p>
                  </div>

                  <div className="grid grid-cols-2 gap-2">
                    {STAGE_ORDER.map((stageId, idx) => {
                      const isCurrent = db.activeReservation?.stage === stageId;
                      const passed = idx < activeStageIndex;
                      return (
                        <button
                          key={stageId}
                          type="button"
                          disabled={isSyncing}
                          onClick={() => updateReservationStage(stageId)}
                          className={`h-10 px-3 rounded-xl text-xs font-semibold border transition-colors cursor-pointer ${
                            isCurrent
                              ? 'bg-[#141E6B] border-[#141E6B] text-white'
                              : passed
                                ? 'bg-[#EEF4FF] border-[#BFDBFE] text-[#1E5AF2]'
                                : 'bg-white border-[#E5E7EB] text-[#475569] hover:bg-[#F8FAFC]'
                          }`}
                        >
                          {idx + 1}. {STAGE_METADATA[stageId].label}
                        </button>
                      );
                    })}
                  </div>

                  <button
                    type="button"
                    disabled={
                      isSyncing || db.activeReservation.stage === 'finalizado'
                    }
                    onClick={() => updateReservationStage()}
                    className="w-full h-11 rounded-xl bg-[#1E5AF2] hover:bg-[#194ED6] disabled:opacity-50 text-white text-xs font-semibold cursor-pointer"
                  >
                    Avançar Próxima Etapa da Cadeira →
                  </button>
                </>
              ) : (
                <div className="rounded-xl border border-dashed border-[#CBD5E1] bg-[#F8FAFC] p-5 text-center space-y-3">
                  <p className="font-display text-sm font-bold text-[#111827]">
                    Nenhuma cadeira ativa no momento
                  </p>
                  <p className="text-xs text-[#64748B]">
                    Quando um cliente fizer um agendamento ou você registrar um
                    encaixe de balcão, o controle ao vivo aparece aqui.
                  </p>
                  <div className="flex flex-wrap justify-center gap-2">
                    <button
                      type="button"
                      onClick={() => setSaasSection('schedule')}
                      className="h-9 px-3.5 rounded-xl border border-[#CBD5E1] bg-white text-xs font-semibold text-[#334155] cursor-pointer"
                    >
                      Abrir Agenda
                    </button>
                    <button
                      type="button"
                      onClick={openWalkInModal}
                      className="h-9 px-3.5 rounded-xl bg-[#1E5AF2] text-white text-xs font-semibold cursor-pointer"
                    >
                      + Novo Encaixe
                    </button>
                  </div>
                </div>
              )}
            </div>
          </div>

          {/* Backend Integration & Zero/Demo Quick Controls */}
          <div className="rounded-[22px] bg-white border border-[#E5E7EB] p-5 flex flex-col md:flex-row md:items-center justify-between gap-4">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-[#EEF4FF] text-[#1E5AF2] flex items-center justify-center shrink-0">
                <Sparkles className="w-5 h-5" />
              </div>
              <div>
                <p className="font-display text-sm font-bold text-[#111827]">
                  Pronto para conectar Backend &amp; Banco de Dados (
                  {dataSourceMode === 'api' ? 'Modo REST API' : 'LocalStorage v2'}
                  )
                </p>
                <p className="text-xs text-[#64748B]">
                  Configure os dados da barbearia, exporte backup JSON ou alterne
                  para API REST em <code className="font-mono text-[#1E5AF2]">BACKEND_INTEGRATION.md</code>.
                </p>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={() => setSaasSection('shop')}
                className="h-9 px-3.5 rounded-xl border border-[#CBD5E1] hover:bg-[#F8FAFC] text-xs font-semibold text-[#111827] flex items-center gap-1.5 cursor-pointer"
              >
                <Store className="w-3.5 h-3.5 text-[#1E5AF2]" />
                <span>Barbearia &amp; Backend</span>
              </button>
              <button
                type="button"
                onClick={async () => {
                  await loadDemoData();
                  setShopFormDraft(null);
                  notify('Dados de exemplo carregados.');
                }}
                className="h-9 px-3.5 rounded-xl border border-[#BFDBFE] bg-[#EFF6FF] hover:bg-[#DBEAFE] text-xs font-semibold text-[#1E5AF2] flex items-center gap-1.5 cursor-pointer"
              >
                <Play className="w-3.5 h-3.5" />
                <span>Carregar Exemplo</span>
              </button>
              <button
                type="button"
                onClick={async () => {
                  await resetDemoState();
                  setShopFormDraft(null);
                  notify('Todos os dados foram zerados com sucesso!');
                }}
                className="h-9 px-3.5 rounded-xl border border-[#FECACA] bg-[#FEF2F2] hover:bg-[#FEE2E2] text-xs font-semibold text-[#DC2626] flex items-center gap-1.5 cursor-pointer"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span>Zerar Tudo</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ================================================================
          2. AGENDA & BLOQUEIO DE HORÁRIOS
         ================================================================ */}
      {saasSection === 'schedule' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* Left: Appointments Queue */}
          <div className="lg:col-span-8 rounded-[22px] bg-white border border-[#E5E7EB] p-5 sm:p-6 space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <h2 className="font-display text-lg font-bold text-[#111827]">
                  Fila &amp; Agendamentos do Dia
                </h2>
                <p className="text-xs text-[#64748B]">
                  Confirme pedidos, envie o cliente para a cadeira ao vivo ou
                  organize a fila
                </p>
              </div>

              <div className="relative w-full sm:w-64">
                <Search className="w-4 h-4 text-[#94A3B8] absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="search"
                  value={scheduleQuery}
                  onChange={(e) => setScheduleQuery(e.target.value)}
                  placeholder="Buscar cliente ou serviço..."
                  aria-label="Buscar na agenda"
                  className="w-full h-10 pl-9 pr-3 rounded-xl border border-[#E5E7EB] bg-[#F8FAFC] text-xs text-[#111827] outline-none focus:border-[#1E5AF2]"
                />
              </div>
            </div>

            <div className="flex flex-wrap gap-1.5">
              {(
                [
                  { id: 'all', label: 'Todos' },
                  { id: 'scheduled', label: 'Agendados' },
                  { id: 'waiting', label: 'Em Espera' },
                  { id: 'canceled', label: 'Cancelados' },
                ] as const
              ).map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setScheduleFilter(tab.id)}
                  className={`h-8 px-3 rounded-lg text-xs font-semibold cursor-pointer ${
                    scheduleFilter === tab.id
                      ? 'bg-[#141E6B] text-white'
                      : 'bg-[#F1F5F9] text-[#475569] hover:bg-[#E2E8F0]'
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>

            {filteredAppointments.length === 0 ? (
              <div className="rounded-xl border border-dashed border-[#CBD5E1] p-8 text-center space-y-2">
                <p className="text-sm font-semibold text-[#111827]">
                  {db.appointments.length === 0
                    ? 'Nenhum agendamento registrado ainda'
                    : 'Nenhum agendamento neste filtro'}
                </p>
                <p className="text-xs text-[#64748B]">
                  {db.services.length === 0 || db.barbers.length === 0
                    ? 'Cadastre ao menos 1 serviço e 1 barbeiro antes de criar um encaixe.'
                    : 'Crie um encaixe de balcão ou aguarde reservas pelo App do Cliente.'}
                </p>
                <button
                  type="button"
                  onClick={openWalkInModal}
                  className="mt-2 h-9 px-4 rounded-xl bg-[#1E5AF2] text-white text-xs font-semibold cursor-pointer"
                >
                  + Criar Encaixe
                </button>
              </div>
            ) : (
              <div className="divide-y divide-[#F1F5F9]">
                {filteredAppointments.map((apt) => (
                  <div
                    key={apt.id}
                    className="py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                  >
                    <div className="flex items-start gap-3 min-w-0">
                      <div className="w-12 h-12 rounded-xl overflow-hidden shrink-0 bg-[#E5E7EB]">
                        <Image
                          src={apt.imageSrc}
                          alt={apt.title}
                          width={48}
                          height={48}
                          referrerPolicy="no-referrer"
                          className="w-full h-full object-cover"
                        />
                      </div>
                      <div className="min-w-0">
                        <p className="text-xs text-[#64748B] tabular-nums">
                          {apt.dateLabel} · {apt.timeLabel} ·{' '}
                          <strong className="text-[#111827]">
                            {apt.clientName}
                          </strong>
                        </p>
                        <h3 className="font-display text-sm font-bold text-[#141E6B] truncate">
                          {apt.title}
                        </h3>
                        <p className="text-xs text-[#64748B] truncate">
                          Profissional: {apt.specialistName} · Status:{' '}
                          <span className="font-semibold text-[#1E5AF2]">
                            {apt.status === 'scheduled'
                              ? 'Confirmado'
                              : apt.status === 'waiting'
                                ? 'Em Espera'
                                : 'Cancelado'}
                          </span>
                        </p>
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center gap-1.5 shrink-0">
                      {apt.status !== 'canceled' && (
                        <button
                          type="button"
                          onClick={async () => {
                            await promoteAppointmentToChair(apt.id);
                            notify(
                              `${apt.clientName} enviado para a Cadeira ao Vivo!`
                            );
                          }}
                          className="h-8 px-2.5 rounded-lg bg-[#EEF4FF] text-[#1E5AF2] hover:bg-[#DBEAFE] text-xs font-semibold cursor-pointer"
                        >
                          Na Cadeira
                        </button>
                      )}
                      {apt.status !== 'scheduled' && (
                        <button
                          type="button"
                          onClick={() =>
                            updateAppointmentStatus(apt.id, 'scheduled')
                          }
                          className="h-8 px-2.5 rounded-lg bg-[#E7F8F0] text-[#057A55] text-xs font-semibold cursor-pointer"
                        >
                          Confirmar
                        </button>
                      )}
                      {apt.status === 'scheduled' && (
                        <button
                          type="button"
                          onClick={() =>
                            updateAppointmentStatus(apt.id, 'waiting')
                          }
                          className="h-8 px-2.5 rounded-lg bg-[#FEF3C7] text-[#B45309] text-xs font-semibold cursor-pointer"
                        >
                          Em Espera
                        </button>
                      )}
                      {apt.status !== 'canceled' && (
                        <button
                          type="button"
                          onClick={() =>
                            updateAppointmentStatus(apt.id, 'canceled')
                          }
                          className="h-8 px-2.5 rounded-lg border border-[#FECACA] text-[#DC2626] text-xs font-semibold cursor-pointer"
                        >
                          Cancelar
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={async () => {
                          await deleteAppointment(apt.id);
                          notify('Agendamento removido.');
                        }}
                        aria-label={`Excluir ${apt.title}`}
                        className="h-8 w-8 rounded-lg border border-[#E5E7EB] text-[#64748B] hover:text-[#DC2626] hover:border-[#FECACA] flex items-center justify-center cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Right: Slot Lock Manager */}
          <div className="lg:col-span-4 rounded-[22px] bg-white border border-[#E5E7EB] p-5 sm:p-6 space-y-4">
            <div>
              <h2 className="font-display text-base font-bold text-[#111827]">
                Grade &amp; Bloqueio de Horários
              </h2>
              <p className="text-xs text-[#64748B]">
                Bloqueie horários de almoço/pausa — reflete imediatamente no
                calendário do cliente.
              </p>
            </div>

            <div className="grid grid-cols-3 gap-2">
              {DEFAULT_TIME_SLOTS.map((slot) => {
                const isBlocked = db.blockedTimeSlots.includes(slot.time);
                return (
                  <button
                    key={slot.time}
                    type="button"
                    onClick={() => toggleTimeSlotLock(slot.time)}
                    className={`h-10 rounded-xl border text-xs font-semibold tabular-nums flex items-center justify-center gap-1 cursor-pointer ${
                      isBlocked
                        ? 'border-[#E2E8F0] bg-[#F8FAFC] text-[#94A3B8] line-through'
                        : 'border-[#93C5FD] bg-[#EFF6FF] text-[#1E5AF2] hover:bg-[#DBEAFE]'
                    }`}
                  >
                    {isBlocked ? (
                      <Lock className="w-3 h-3" />
                    ) : (
                      <Unlock className="w-3 h-3" />
                    )}
                    <span>{slot.time}</span>
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {/* ================================================================
          3. CLIENTES CRM (CREATE + EDIT + DELETE)
         ================================================================ */}
      {saasSection === 'clients' && (
        <div className="rounded-[22px] bg-white border border-[#E5E7EB] p-5 sm:p-6 space-y-5">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <h2 className="font-display text-lg font-bold text-[#111827]">
                CRM de Clientes &amp; Fidelidade
              </h2>
              <p className="text-xs text-[#64748B]">
                Cadastre clientes manualmente ou receba automaticamente a cada
                novo agendamento
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <div className="relative flex-1 sm:w-64">
                <Search className="w-4 h-4 text-[#94A3B8] absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="search"
                  value={clientQuery}
                  onChange={(e) => setClientQuery(e.target.value)}
                  placeholder="Buscar por nome, email ou bairro..."
                  aria-label="Buscar clientes"
                  className="w-full h-10 pl-9 pr-3 rounded-xl border border-[#E5E7EB] bg-[#F8FAFC] text-xs text-[#111827] outline-none focus:border-[#1E5AF2]"
                />
              </div>

              <button
                type="button"
                onClick={() => openClientModal()}
                className="h-10 px-4 rounded-xl bg-[#1E5AF2] text-white text-xs font-semibold flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer"
              >
                <UserPlus className="w-4 h-4" />
                <span>Novo Cliente</span>
              </button>
            </div>
          </div>

          <div className="flex flex-wrap gap-1.5">
            {(
              [
                { id: 'all', label: 'Todos os Níveis' },
                { id: 'silver', label: 'Silver' },
                { id: 'gold', label: 'Gold' },
                { id: 'platinum', label: 'Platinum' },
                { id: 'diamond', label: 'Diamond' },
              ] as const
            ).map((t) => (
              <button
                key={t.id}
                type="button"
                onClick={() => setClientTierFilter(t.id)}
                className={`h-8 px-3 rounded-lg text-xs font-semibold cursor-pointer ${
                  clientTierFilter === t.id
                    ? 'bg-[#141E6B] text-white'
                    : 'bg-[#F1F5F9] text-[#475569]'
                }`}
              >
                {t.label}
              </button>
            ))}
          </div>

          {filteredClients.length === 0 ? (
            <div className="rounded-xl border border-dashed border-[#CBD5E1] p-8 text-center space-y-2">
              <p className="text-sm font-semibold text-[#111827]">
                {db.clients.length === 0
                  ? 'Sua base de clientes está zerada'
                  : 'Nenhum cliente encontrado para esse filtro'}
              </p>
              <p className="text-xs text-[#64748B]">
                Cadastre um cliente pelo botão acima ou faça um agendamento para
                criar a ficha automaticamente.
              </p>
            </div>
          ) : (
            <div className="overflow-x-auto rounded-2xl border border-[#E5E7EB]">
              <table className="w-full text-left border-collapse">
                <thead className="bg-[#F8FAFC] border-b border-[#E5E7EB] text-[11px] uppercase tracking-wider text-[#64748B]">
                  <tr>
                    <th className="py-3 px-4 font-bold">Cliente</th>
                    <th className="py-3 px-4 font-bold hidden md:table-cell">
                      Contato
                    </th>
                    <th className="py-3 px-4 font-bold">Nível VIP</th>
                    <th className="py-3 px-4 font-bold">Visitas</th>
                    <th className="py-3 px-4 font-bold text-right">
                      Total Gasto
                    </th>
                    <th className="py-3 px-4 font-bold text-right">Ações</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#F1F5F9] text-xs">
                  {filteredClients.map((cli) => (
                    <tr key={cli.id} className="hover:bg-[#F8FAFC]">
                      <td className="py-3 px-4">
                        <p className="font-bold text-[#111827] text-sm">
                          {cli.name}
                        </p>
                        <p className="text-[#64748B]">
                          {cli.neighborhood} · Última: {cli.lastVisitLabel}
                        </p>
                        {cli.notes && (
                          <p className="text-[11px] text-[#475569] mt-0.5 line-clamp-1">
                            Obs: {cli.notes}
                          </p>
                        )}
                      </td>
                      <td className="py-3 px-4 hidden md:table-cell text-[#475569] tabular-nums">
                        <p>{cli.email}</p>
                        <p className="text-[#64748B]">{cli.phone}</p>
                      </td>
                      <td className="py-3 px-4 font-semibold text-[#1E5AF2] tabular-nums">
                        {TIER_LABEL_MAP[cli.memberLevel]} ({cli.points} pts)
                      </td>
                      <td className="py-3 px-4 tabular-nums text-[#111827] font-semibold">
                        {cli.totalVisits} ·{' '}
                        <span className="text-[#64748B] font-normal">
                          {cli.noShowCount} faltas
                        </span>
                      </td>
                      <td className="py-3 px-4 text-right font-display font-bold text-sm text-[#141E6B] tabular-nums">
                        ${cli.totalSpent}
                      </td>
                      <td className="py-3 px-4 text-right">
                        <div className="inline-flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => openClientModal(cli)}
                            aria-label={`Editar ${cli.name}`}
                            className="h-8 w-8 rounded-lg border border-[#E5E7EB] text-[#475569] hover:text-[#1E5AF2] flex items-center justify-center cursor-pointer"
                          >
                            <Pencil className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={async () => {
                              await deleteClient(cli.id);
                              notify(`Cliente ${cli.name} removido do CRM.`);
                            }}
                            aria-label={`Excluir ${cli.name}`}
                            className="h-8 w-8 rounded-lg border border-[#E5E7EB] text-[#64748B] hover:text-[#DC2626] flex items-center justify-center cursor-pointer"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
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
          4. CATÁLOGO DE SERVIÇOS & CUPONS (CREATE + EDIT + DELETE)
         ================================================================ */}
      {saasSection === 'catalog' && (
        <div className="space-y-6">
          {/* Services Management */}
          <div className="rounded-[22px] bg-white border border-[#E5E7EB] p-5 sm:p-6 space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <h2 className="font-display text-lg font-bold text-[#111827]">
                  Catálogo de Serviços &amp; Preços
                </h2>
                <p className="text-xs text-[#64748B]">
                  Cadastre, edite, pause ou exclua serviços — reflete
                  automaticamente na Tabela de Preços e Checkout.
                </p>
              </div>
              <button
                type="button"
                onClick={() => openServiceModal()}
                className="h-10 px-4 rounded-xl bg-[#1E5AF2] text-white text-xs font-semibold flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer"
              >
                <Plus className="w-4 h-4" />
                <span>Novo Serviço</span>
              </button>
            </div>

            {db.services.length === 0 ? (
              <div className="rounded-xl border border-dashed border-[#CBD5E1] p-8 text-center space-y-2">
                <p className="text-sm font-semibold text-[#111827]">
                  Nenhum serviço cadastrado ainda
                </p>
                <p className="text-xs text-[#64748B]">
                  Adicione cortes, barba ou pacotes VIP para liberar os
                  agendamentos no App do Cliente.
                </p>
              </div>
            ) : (
              <div className="overflow-x-auto rounded-2xl border border-[#E5E7EB]">
                <table className="w-full text-left border-collapse">
                  <thead className="bg-[#F8FAFC] border-b border-[#E5E7EB] text-[11px] uppercase tracking-wider text-[#64748B]">
                    <tr>
                      <th className="py-3 px-4 font-bold">Serviço</th>
                      <th className="py-3 px-4 font-bold">Duração</th>
                      <th className="py-3 px-4 font-bold">Padrão</th>
                      <th className="py-3 px-4 font-bold">VIP</th>
                      <th className="py-3 px-4 font-bold text-right">Ações</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#F1F5F9] text-xs">
                    {db.services.map((srv) => (
                      <tr key={srv.id} className="hover:bg-[#F8FAFC]">
                        <td className="py-3 px-4">
                          <p className="font-bold text-sm text-[#111827]">
                            {srv.name}
                          </p>
                          <p className="text-[#64748B] line-clamp-1">
                            {srv.description}
                          </p>
                        </td>
                        <td className="py-3 px-4 tabular-nums text-[#475569]">
                          {srv.durationMinutes} min
                        </td>
                        <td className="py-3 px-4 font-bold text-[#111827] tabular-nums">
                          ${srv.standardPrice}
                        </td>
                        <td className="py-3 px-4 font-bold text-[#1E5AF2] tabular-nums">
                          ${srv.vipPrice}
                        </td>
                        <td className="py-3 px-4 text-right">
                          <div className="inline-flex items-center gap-1.5">
                            <button
                              type="button"
                              onClick={() => toggleServiceActive(srv.id)}
                              className={`h-8 px-3 rounded-lg text-xs font-semibold cursor-pointer ${
                                srv.active
                                  ? 'bg-[#E7F8F0] text-[#057A55]'
                                  : 'bg-[#F1F5F9] text-[#64748B]'
                              }`}
                            >
                              {srv.active ? 'Ativo' : 'Pausado'}
                            </button>
                            <button
                              type="button"
                              onClick={() => openServiceModal(srv)}
                              aria-label={`Editar ${srv.name}`}
                              className="h-8 w-8 rounded-lg border border-[#E5E7EB] text-[#475569] hover:text-[#1E5AF2] flex items-center justify-center cursor-pointer"
                            >
                              <Pencil className="w-3.5 h-3.5" />
                            </button>
                            <button
                              type="button"
                              onClick={async () => {
                                await deleteService(srv.id);
                                notify(`Serviço "${srv.name}" excluído.`);
                              }}
                              aria-label={`Excluir ${srv.name}`}
                              className="h-8 w-8 rounded-lg border border-[#E5E7EB] text-[#64748B] hover:text-[#DC2626] flex items-center justify-center cursor-pointer"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>

          {/* Coupons Management */}
          <div className="rounded-[22px] bg-white border border-[#E5E7EB] p-5 sm:p-6 space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <h2 className="font-display text-lg font-bold text-[#111827]">
                  Cupons de Desconto
                </h2>
                <p className="text-xs text-[#64748B]">
                  Crie e edite cupons promocionais válidos na Fatura do cliente
                </p>
              </div>
              <button
                type="button"
                onClick={() => openCouponModal()}
                className="h-10 px-4 rounded-xl bg-[#141E6B] text-white text-xs font-semibold flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer"
              >
                <Plus className="w-4 h-4" />
                <span>Criar Cupom</span>
              </button>
            </div>

            {db.coupons.length === 0 ? (
              <div className="rounded-xl border border-dashed border-[#CBD5E1] p-6 text-center text-xs text-[#64748B]">
                Nenhum cupom promocional criado ainda.
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                {db.coupons.map((c) => (
                  <div
                    key={c.id}
                    className="rounded-2xl border border-[#E5E7EB] p-4 flex flex-col justify-between gap-3"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <span className="font-mono text-sm font-bold text-[#141E6B]">
                          {c.code}
                        </span>
                        <p className="text-xs text-[#64748B] mt-0.5">
                          {c.label}
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => toggleCouponActive(c.id)}
                        className={`h-7 px-2.5 rounded-lg text-[11px] font-bold cursor-pointer ${
                          c.active
                            ? 'bg-[#E7F8F0] text-[#057A55]'
                            : 'bg-[#F1F5F9] text-[#64748B]'
                        }`}
                      >
                        {c.active ? 'Ativo' : 'Inativo'}
                      </button>
                    </div>
                    <div className="flex items-center justify-between text-xs text-[#64748B] tabular-nums pt-2 border-t border-[#F1F5F9]">
                      <span>
                        Desconto:{' '}
                        <strong className="text-[#1E5AF2]">
                          {c.type === 'fixed' ? `-$${c.value}` : `${c.value}%`}
                        </strong>{' '}
                        · {c.usageCount} usos
                      </span>
                      <div className="inline-flex items-center gap-1">
                        <button
                          type="button"
                          onClick={() => openCouponModal(c)}
                          aria-label={`Editar cupom ${c.code}`}
                          className="p-1.5 rounded-lg hover:bg-[#F1F5F9] text-[#475569] cursor-pointer"
                        >
                          <Pencil className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={async () => {
                            await deleteCoupon(c.id);
                            notify(`Cupom ${c.code} removido.`);
                          }}
                          aria-label={`Excluir cupom ${c.code}`}
                          className="p-1.5 rounded-lg hover:bg-[#FEF2F2] text-[#DC2626] cursor-pointer"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {/* ================================================================
          5. EQUIPE DE BARBEIROS (PERFIL COMPLETO + CRUD)
         ================================================================ */}
      {saasSection === 'team' && (
        <div className="rounded-[22px] bg-white border border-[#E5E7EB] p-5 sm:p-6 space-y-5">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <h2 className="font-display text-lg font-bold text-[#111827]">
                Equipe de Barbeiros &amp; Perfis Públicos
              </h2>
              <p className="text-xs text-[#64748B]">
                Cadastre bio, anos de experiência, horário de expediente, foto e
                comissão. Tudo aparece em &ldquo;Encontrar Perfis&rdquo;.
              </p>
            </div>
            <button
              type="button"
              onClick={() => openBarberModal()}
              className="h-10 px-4 rounded-xl bg-[#1E5AF2] text-white text-xs font-semibold flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              <span>Adicionar Barbeiro</span>
            </button>
          </div>

          {db.barbers.length === 0 ? (
            <div className="rounded-xl border border-dashed border-[#CBD5E1] p-8 text-center space-y-2">
              <p className="text-sm font-semibold text-[#111827]">
                Nenhum barbeiro cadastrado na equipe ainda
              </p>
              <p className="text-xs text-[#64748B]">
                Crie o perfil completo do primeiro barbeiro para aparecer no
                agendamento e na busca de perfis.
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {db.barbers.map((barber) => (
                <div
                  key={barber.id}
                  className="rounded-2xl border border-[#E5E7EB] p-4 flex flex-col justify-between gap-4"
                >
                  <div className="space-y-2.5">
                    <div className="flex items-start gap-3">
                      <div className="w-13 h-13 rounded-xl overflow-hidden shrink-0 bg-[#EEF4FF]">
                        <Image
                          src={barber.avatarSrc}
                          alt={barber.name}
                          width={52}
                          height={52}
                          referrerPolicy="no-referrer"
                          className="w-full h-full object-cover object-top"
                        />
                      </div>
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center justify-between gap-2">
                          <h3 className="font-display text-sm font-bold text-[#141E6B] truncate">
                            {barber.name}
                          </h3>
                          <span className="text-xs font-bold text-[#1E5AF2] tabular-nums shrink-0">
                            Comissão {barber.commissionPercent}%
                          </span>
                        </div>
                        <p className="text-xs text-[#64748B]">
                          {barber.specialty} · {barber.neighborhood}
                        </p>
                        <p className="text-[11px] text-[#475569] mt-0.5 tabular-nums">
                          {barber.experienceYears} anos exp. ·{' '}
                          {barber.workingHoursLabel}
                          {barber.instagramHandle
                            ? ` · ${barber.instagramHandle}`
                            : ''}
                        </p>
                      </div>
                    </div>

                    <p className="text-xs text-[#475569] line-clamp-2 leading-relaxed">
                      {barber.bio}
                    </p>

                    <div className="flex flex-wrap gap-1.5">
                      {barber.tags.slice(0, 4).map((tag) => (
                        <span
                          key={tag}
                          className="px-2 py-0.5 rounded-md bg-[#F1F5F9] text-[11px] font-medium text-[#334155]"
                        >
                          {tag}
                        </span>
                      ))}
                    </div>
                  </div>

                  <div className="space-y-2 pt-2 border-t border-[#F1F5F9]">
                    <div className="grid grid-cols-3 gap-1.5">
                      {(['available', 'busy', 'off'] as const).map(
                        (statusId) => (
                          <button
                            key={statusId}
                            type="button"
                            onClick={() =>
                              updateBarberStatus(barber.id, statusId)
                            }
                            className={`h-8 rounded-lg text-xs font-semibold cursor-pointer ${
                              barber.status === statusId
                                ? statusId === 'available'
                                  ? 'bg-[#057A55] text-white'
                                  : statusId === 'busy'
                                    ? 'bg-[#D97706] text-white'
                                    : 'bg-[#475569] text-white'
                                : 'bg-[#F1F5F9] text-[#475569] hover:bg-[#E2E8F0]'
                            }`}
                          >
                            {BARBER_STATUS_LABELS[statusId]}
                          </button>
                        )
                      )}
                    </div>

                    <div className="flex items-center justify-between gap-2 text-xs">
                      <span className="text-[#64748B] tabular-nums">
                        A partir de <strong>${barber.startingPrice}</strong> ·{' '}
                        {barber.completedCutsMonth} cortes/mês
                      </span>
                      <div className="inline-flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => openBarberModal(barber)}
                          className="h-8 px-2.5 rounded-lg border border-[#E5E7EB] text-[#141E6B] hover:bg-[#F8FAFC] font-semibold flex items-center gap-1 cursor-pointer"
                        >
                          <Pencil className="w-3 h-3" />
                          <span>Editar Perfil</span>
                        </button>
                        <button
                          type="button"
                          onClick={async () => {
                            await deleteBarber(barber.id);
                            notify(`Barbeiro ${barber.name} removido.`);
                          }}
                          aria-label={`Excluir ${barber.name}`}
                          className="h-8 w-8 rounded-lg border border-[#E5E7EB] text-[#64748B] hover:text-[#DC2626] flex items-center justify-center cursor-pointer"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* ================================================================
          6. FINANCEIRO, REPASSES & EXPORTAÇÃO CSV
         ================================================================ */}
      {saasSection === 'finance' && (
        <div className="space-y-6">
          <div className="rounded-[22px] bg-white border border-[#E5E7EB] p-5 sm:p-6 space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <h2 className="font-display text-lg font-bold text-[#111827]">
                  Repasse &amp; Comissões por Barbeiro
                </h2>
                <p className="text-xs text-[#64748B]">
                  Cálculo automático baseado nos pagamentos liquidados
                </p>
              </div>
              <button
                type="button"
                onClick={handleDownloadCsv}
                className="h-10 px-4 rounded-xl border border-[#1E5AF2] text-[#1E5AF2] hover:bg-[#EEF4FF] text-xs font-semibold flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer"
              >
                <Download className="w-4 h-4" />
                <span>Exportar CSV</span>
              </button>
            </div>

            {commissions.length === 0 ? (
              <div className="rounded-xl border border-dashed border-[#CBD5E1] p-6 text-center text-xs text-[#64748B]">
                Cadastre barbeiros na aba Equipe para acompanhar os repasses
                individuais aqui.
              </div>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
                {commissions.map((item) => (
                  <div
                    key={item.barberId}
                    className="rounded-2xl border border-[#E5E7EB] bg-[#F8FAFC] p-4"
                  >
                    <p className="font-display text-sm font-bold text-[#141E6B]">
                      {item.barberName}
                    </p>
                    <p className="text-xs text-[#64748B] tabular-nums mt-0.5">
                      {item.cutsCount} cortes · Taxa {item.commissionPercent}%
                    </p>
                    <p className="mt-2 font-display text-lg font-bold text-[#057A55] tabular-nums">
                      Repasse: ${item.commissionTotal}
                    </p>
                  </div>
                ))}
              </div>
            )}
          </div>

          <div className="rounded-[22px] bg-white border border-[#E5E7EB] p-5 sm:p-6 space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <h3 className="font-display text-base font-bold text-[#111827]">
                Extrato de Transações
              </h3>

              <div className="flex flex-wrap gap-2">
                <input
                  type="search"
                  value={txQuery}
                  onChange={(e) => setTxQuery(e.target.value)}
                  placeholder="Filtrar cliente ou serviço..."
                  aria-label="Filtrar transações"
                  className="h-9 px-3 rounded-xl border border-[#E5E7EB] bg-[#F8FAFC] text-xs text-[#111827] outline-none focus:border-[#1E5AF2]"
                />
                <select
                  aria-label="Filtrar método de pagamento"
                  value={txMethodFilter}
                  onChange={(e) =>
                    setTxMethodFilter(
                      e.target.value as PaymentMethodId | 'all'
                    )
                  }
                  className="h-9 px-3 rounded-xl border border-[#E5E7EB] bg-white text-xs text-[#374151] outline-none"
                >
                  <option value="all">Todos os Métodos</option>
                  <option value="pix">PIX Instantâneo</option>
                  <option value="credit_card">Cartão de Crédito</option>
                  <option value="club_vip">Clube VIP</option>
                  <option value="pay_at_shop">Na Barbearia</option>
                </select>
                <select
                  aria-label="Filtrar status financeiro"
                  value={txStatusFilter}
                  onChange={(e) =>
                    setTxStatusFilter(
                      e.target.value as TransactionStatus | 'all'
                    )
                  }
                  className="h-9 px-3 rounded-xl border border-[#E5E7EB] bg-white text-xs text-[#374151] outline-none"
                >
                  <option value="all">Todos os Status</option>
                  <option value="paid">Pago</option>
                  <option value="pending">Pendente</option>
                  <option value="refunded">Estornado</option>
                </select>
              </div>
            </div>

            {filteredTransactions.length === 0 ? (
              <div className="rounded-xl border border-dashed border-[#CBD5E1] p-8 text-center text-xs text-[#64748B]">
                {db.transactions.length === 0
                  ? 'Nenhuma transação financeira registrada ainda.'
                  : 'Nenhuma transação encontrada para os filtros selecionados.'}
              </div>
            ) : (
              <div className="overflow-x-auto rounded-2xl border border-[#E5E7EB]">
                <table className="w-full text-left border-collapse">
                  <thead className="bg-[#F8FAFC] border-b border-[#E5E7EB] text-[11px] uppercase tracking-wider text-[#64748B]">
                    <tr>
                      <th className="py-3 px-4 font-bold">
                        Cliente / Serviço
                      </th>
                      <th className="py-3 px-4 font-bold hidden sm:table-cell">
                        Método
                      </th>
                      <th className="py-3 px-4 font-bold">Líquido</th>
                      <th className="py-3 px-4 font-bold text-right">
                        Status &amp; Ações
                      </th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#F1F5F9] text-xs">
                    {filteredTransactions.map((tx) => (
                      <tr key={tx.id} className="hover:bg-[#F8FAFC]">
                        <td className="py-3 px-4">
                          <p className="font-bold text-sm text-[#111827]">
                            {tx.clientName}
                          </p>
                          <p className="text-[#64748B]">
                            {tx.serviceSummary} · {tx.barberName}
                          </p>
                        </td>
                        <td className="py-3 px-4 hidden sm:table-cell text-[#475569]">
                          {PAYMENT_METHOD_LABELS[tx.method]}
                        </td>
                        <td className="py-3 px-4 font-display font-bold text-sm text-[#141E6B] tabular-nums">
                          ${tx.netAmount}
                        </td>
                        <td className="py-3 px-4 text-right">
                          <div className="inline-flex items-center gap-1.5">
                            {tx.status === 'pending' && (
                              <button
                                type="button"
                                onClick={() =>
                                  updateTransactionStatus(tx.id, 'paid')
                                }
                                className="h-8 px-2.5 rounded-lg bg-[#FEF3C7] text-[#B45309] hover:bg-[#FDE68A] text-xs font-semibold cursor-pointer"
                              >
                                Confirmar Recebimento
                              </button>
                            )}
                            {tx.status === 'paid' && (
                              <button
                                type="button"
                                onClick={() =>
                                  updateTransactionStatus(tx.id, 'refunded')
                                }
                                className="h-8 px-2.5 rounded-lg bg-[#E7F8F0] text-[#057A55] hover:bg-[#D1FAE5] text-xs font-semibold cursor-pointer"
                                title="Clique para estornar"
                              >
                                Pago · Estornar
                              </button>
                            )}
                            {tx.status === 'refunded' && (
                              <span className="inline-block rounded-lg px-2.5 py-1 text-xs font-semibold bg-[#FEE2E2] text-[#DC2626]">
                                Estornado
                              </span>
                            )}
                            <button
                              type="button"
                              onClick={async () => {
                                await deleteTransaction(tx.id);
                                notify('Lançamento financeiro removido.');
                              }}
                              aria-label={`Excluir lançamento de ${tx.clientName}`}
                              className="h-8 w-8 rounded-lg border border-[#E5E7EB] text-[#64748B] hover:text-[#DC2626] flex items-center justify-center cursor-pointer"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>
      )}

      {/* ================================================================
          7. BARBEARIA & BACKEND (SHOP PROFILE + JSON BACKUP + RESET/DEMO)
         ================================================================ */}
      {saasSection === 'shop' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* Shop Identity & Google Maps Coordinates */}
          <form
            onSubmit={handleSaveShopSettings}
            className="lg:col-span-7 rounded-[22px] bg-white border border-[#E5E7EB] p-5 sm:p-6 space-y-4"
          >
            <div>
              <h2 className="font-display text-lg font-bold text-[#111827]">
                Identidade &amp; Endereço da Barbearia
              </h2>
              <p className="text-xs text-[#64748B]">
                Esses dados aparecem no cabeçalho do cliente, no checkout, nas
                avaliações e na rota do Google Maps.
              </p>
            </div>

            <div className="space-y-3 text-xs">
              <div>
                <label className="font-semibold text-[#374151] block mb-1">
                  Nome da Barbearia
                </label>
                <input
                  type="text"
                  required
                  value={currentShopForm.name}
                  onChange={(e) =>
                    setShopFormDraft({
                      ...currentShopForm,
                      name: e.target.value,
                    })
                  }
                  placeholder="Ex: Barbearia do Chefe"
                  className="w-full h-10 px-3 rounded-xl border border-[#CBD5E1] text-sm outline-none focus:border-[#1E5AF2]"
                />
              </div>

              <div>
                <label className="font-semibold text-[#374151] block mb-1">
                  Slogan / Descrição Curta
                </label>
                <input
                  type="text"
                  value={currentShopForm.tagline}
                  onChange={(e) =>
                    setShopFormDraft({
                      ...currentShopForm,
                      tagline: e.target.value,
                    })
                  }
                  placeholder="Ex: Barbearia moderna com atendimento agendado e clube VIP"
                  className="w-full h-10 px-3 rounded-xl border border-[#CBD5E1] text-sm outline-none focus:border-[#1E5AF2]"
                />
              </div>

              <div>
                <label className="font-semibold text-[#374151] block mb-1">
                  Endereço Completo (Rua, Número e Bairro)
                </label>
                <input
                  type="text"
                  value={currentShopForm.address}
                  onChange={(e) =>
                    setShopFormDraft({
                      ...currentShopForm,
                      address: e.target.value,
                    })
                  }
                  placeholder="Ex: Av. Santos Dumont, 1450 - Aldeota"
                  className="w-full h-10 px-3 rounded-xl border border-[#CBD5E1] text-sm outline-none focus:border-[#1E5AF2]"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="font-semibold text-[#374151] block mb-1">
                    Cidade / UF
                  </label>
                  <input
                    type="text"
                    value={currentShopForm.cityState}
                    onChange={(e) =>
                      setShopFormDraft({
                        ...currentShopForm,
                        cityState: e.target.value,
                      })
                    }
                    placeholder="Ex: Fortaleza, CE"
                    className="w-full h-10 px-3 rounded-xl border border-[#CBD5E1] text-sm outline-none focus:border-[#1E5AF2]"
                  />
                </div>
                <div>
                  <label className="font-semibold text-[#374151] block mb-1">
                    WhatsApp / Telefone
                  </label>
                  <input
                    type="text"
                    value={currentShopForm.phone}
                    onChange={(e) =>
                      setShopFormDraft({
                        ...currentShopForm,
                        phone: e.target.value,
                      })
                    }
                    placeholder="Ex: (85) 99999-9999"
                    className="w-full h-10 px-3 rounded-xl border border-[#CBD5E1] text-sm outline-none focus:border-[#1E5AF2]"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label className="font-semibold text-[#374151] block mb-1">
                    Horário de Funcionamento
                  </label>
                  <input
                    type="text"
                    value={currentShopForm.openHoursLabel}
                    onChange={(e) =>
                      setShopFormDraft({
                        ...currentShopForm,
                        openHoursLabel: e.target.value,
                      })
                    }
                    placeholder="Seg–Sáb · 08:00 às 20:00"
                    className="w-full h-10 px-3 rounded-xl border border-[#CBD5E1] text-sm outline-none"
                  />
                </div>
                <div>
                  <label className="font-semibold text-[#374151] block mb-1">
                    Latitude (Maps)
                  </label>
                  <input
                    type="text"
                    value={currentShopForm.lat}
                    onChange={(e) =>
                      setShopFormDraft({
                        ...currentShopForm,
                        lat: e.target.value,
                      })
                    }
                    className="w-full h-10 px-3 rounded-xl border border-[#CBD5E1] text-sm font-mono outline-none"
                  />
                </div>
                <div>
                  <label className="font-semibold text-[#374151] block mb-1">
                    Longitude (Maps)
                  </label>
                  <input
                    type="text"
                    value={currentShopForm.lng}
                    onChange={(e) =>
                      setShopFormDraft({
                        ...currentShopForm,
                        lng: e.target.value,
                      })
                    }
                    className="w-full h-10 px-3 rounded-xl border border-[#CBD5E1] text-sm font-mono outline-none"
                  />
                </div>
              </div>
            </div>

            <button
              type="submit"
              disabled={isSyncing}
              className="h-11 px-6 rounded-xl bg-[#1E5AF2] hover:bg-[#194ED6] text-white text-xs font-semibold cursor-pointer"
            >
              Salvar Dados da Barbearia
            </button>
          </form>

          {/* Backend Integration & Snapshot Controls */}
          <div className="lg:col-span-5 rounded-[22px] bg-white border border-[#E5E7EB] p-5 sm:p-6 space-y-4">
            <div className="flex items-start gap-3">
              <div className="w-10 h-10 rounded-xl bg-[#EEF4FF] text-[#1E5AF2] flex items-center justify-center shrink-0">
                <Database className="w-5 h-5" />
              </div>
              <div>
                <h2 className="font-display text-base font-bold text-[#111827]">
                  Conexão Backend, Backup &amp; Reset
                </h2>
                <p className="text-xs text-[#64748B]">
                  Repositório ativo:{' '}
                  <strong className="text-[#1E5AF2]">
                    {dataSourceMode === 'api'
                      ? 'Sua Nova API REST'
                      : 'Frontend Local v2 (100% Autônomo)'}
                  </strong>
                </p>
              </div>
            </div>

            <div className="rounded-xl bg-[#F8FAFC] border border-[#E2E8F0] p-3.5 text-xs text-[#475569] space-y-1.5">
              <p className="font-semibold text-[#111827]">
                Frontend 100% pronto para conectar sua API do zero:
              </p>
              <p>
                1. Contratos, tipos e rotas documentados em{' '}
                <code className="font-mono text-[#1E5AF2]">
                  BACKEND_INTEGRATION.md
                </code>
                .
              </p>
              <p>
                2. Quando sua nova API estiver pronta, defina{' '}
                <code className="font-mono text-[#1E5AF2]">
                  NEXT_PUBLIC_DATA_SOURCE=api
                </code>{' '}
                e{' '}
                <code className="font-mono text-[#1E5AF2]">
                  NEXT_PUBLIC_API_BASE_URL
                </code>
                .
              </p>
              <p>
                3. Todo o CRUD, autenticação, reservas e relatórios passarão a
                comunicar com seu servidor sem precisar reescrever o front.
              </p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              <button
                type="button"
                onClick={handleExportJsonBackup}
                className="h-10 px-3 rounded-xl border border-[#CBD5E1] hover:bg-[#F8FAFC] text-xs font-semibold text-[#111827] flex items-center justify-center gap-1.5 cursor-pointer"
              >
                <Download className="w-4 h-4 text-[#1E5AF2]" />
                <span>Exportar JSON</span>
              </button>

              <button
                type="button"
                onClick={() => jsonInputRef.current?.click()}
                className="h-10 px-3 rounded-xl border border-[#CBD5E1] hover:bg-[#F8FAFC] text-xs font-semibold text-[#111827] flex items-center justify-center gap-1.5 cursor-pointer"
              >
                <Upload className="w-4 h-4 text-[#1E5AF2]" />
                <span>Importar JSON</span>
              </button>
              <input
                ref={jsonInputRef}
                type="file"
                accept="application/json"
                onChange={handleImportJsonBackup}
                className="hidden"
              />
            </div>

            <div className="pt-2 border-t border-[#F1F5F9] space-y-2">
              <button
                type="button"
                onClick={async () => {
                  await loadDemoData();
                  setShopFormDraft(null);
                  notify('Dados completos de exemplo carregados para testes.');
                }}
                className="w-full h-10 px-4 rounded-xl bg-[#EEF4FF] hover:bg-[#DBEAFE] text-[#1E5AF2] text-xs font-semibold flex items-center justify-center gap-1.5 cursor-pointer"
              >
                <Play className="w-3.5 h-3.5" />
                <span>Carregar Dados de Exemplo</span>
              </button>

              <button
                type="button"
                onClick={async () => {
                  await resetDemoState();
                  setShopFormDraft(null);
                  notify(
                    'Banco local zerado! Todos os cadastros recomeçam do zero.'
                  );
                }}
                className="w-full h-10 px-4 rounded-xl border border-[#FECACA] bg-[#FEF2F2] hover:bg-[#FEE2E2] text-[#DC2626] text-xs font-semibold flex items-center justify-center gap-1.5 cursor-pointer"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span>Zerar Tudo (Começar do Zero)</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ================================================================
          MODALS FOR CRUD ACTIONS (WALK-IN, CLIENT, SERVICE, COUPON, BARBER)
         ================================================================ */}
      {showWalkInModal && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Novo agendamento de balcão"
          className="fixed inset-0 z-50 bg-black/50 backdrop-blur-xs flex items-center justify-center p-4"
        >
          <form
            onSubmit={handleCreateWalkIn}
            className="w-full max-w-md rounded-[22px] bg-white border border-[#E5E7EB] p-5 sm:p-6 space-y-4 shadow-xl"
          >
            <div className="flex items-center justify-between">
              <h2 className="font-display text-lg font-bold text-[#141E6B]">
                Novo Encaixe / Balcão
              </h2>
              <button
                type="button"
                onClick={() => setShowWalkInModal(false)}
                aria-label="Fechar"
                className="p-1.5 text-[#64748B] hover:text-[#111827] cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {activeServices.length === 0 || db.barbers.length === 0 ? (
              <div className="rounded-xl border border-amber-200 bg-amber-50 p-4 text-xs text-amber-900 space-y-3">
                <p className="font-semibold">
                  Cadastre primeiro pelo menos 1 serviço ativo e 1 barbeiro para
                  lançar encaixes no balcão.
                </p>
                <div className="flex flex-wrap gap-2">
                  {activeServices.length === 0 && (
                    <button
                      type="button"
                      onClick={() => {
                        setShowWalkInModal(false);
                        setSaasSection('catalog');
                        openServiceModal();
                      }}
                      className="h-8 px-3 rounded-lg bg-[#1E5AF2] text-white font-semibold cursor-pointer"
                    >
                      + Criar Serviço
                    </button>
                  )}
                  {db.barbers.length === 0 && (
                    <button
                      type="button"
                      onClick={() => {
                        setShowWalkInModal(false);
                        setSaasSection('team');
                        openBarberModal();
                      }}
                      className="h-8 px-3 rounded-lg bg-[#141E6B] text-white font-semibold cursor-pointer"
                    >
                      + Cadastrar Barbeiro
                    </button>
                  )}
                </div>
              </div>
            ) : (
              <>
                <div className="space-y-3 text-xs">
                  <div>
                    <label className="font-semibold text-[#374151] block mb-1">
                      Nome do Cliente
                    </label>
                    <input
                      type="text"
                      required
                      value={walkInClientName}
                      onChange={(e) => setWalkInClientName(e.target.value)}
                      placeholder="Ex: Lucas Ferreira"
                      className="w-full h-10 px-3 rounded-xl border border-[#CBD5E1] text-sm outline-none focus:border-[#1E5AF2]"
                    />
                  </div>

                  <div>
                    <label className="font-semibold text-[#374151] block mb-1">
                      Serviço
                    </label>
                    <select
                      value={walkInServiceId}
                      onChange={(e) => setWalkInServiceId(e.target.value)}
                      className="w-full h-10 px-3 rounded-xl border border-[#CBD5E1] text-sm bg-white outline-none"
                    >
                      {activeServices.map((s) => (
                        <option key={s.id} value={s.id}>
                          {s.name} (${s.standardPrice})
                        </option>
                      ))}
                    </select>
                  </div>

                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="font-semibold text-[#374151] block mb-1">
                        Barbeiro
                      </label>
                      <select
                        value={walkInBarberId}
                        onChange={(e) => setWalkInBarberId(e.target.value)}
                        className="w-full h-10 px-3 rounded-xl border border-[#CBD5E1] text-sm bg-white outline-none"
                      >
                        {db.barbers.map((b) => (
                          <option key={b.id} value={b.id}>
                            {b.name}
                          </option>
                        ))}
                      </select>
                    </div>

                    <div>
                      <label className="font-semibold text-[#374151] block mb-1">
                        Horário
                      </label>
                      <select
                        value={walkInTime}
                        onChange={(e) => setWalkInTime(e.target.value)}
                        className="w-full h-10 px-3 rounded-xl border border-[#CBD5E1] text-sm bg-white outline-none"
                      >
                        {DEFAULT_TIME_SLOTS.filter(
                          (sl) => !db.blockedTimeSlots.includes(sl.time)
                        ).map((sl) => (
                          <option key={sl.time} value={sl.time}>
                            {sl.time}
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>

                  <div>
                    <label className="font-semibold text-[#374151] block mb-1">
                      Forma de Pagamento
                    </label>
                    <select
                      value={walkInPayment}
                      onChange={(e) =>
                        setWalkInPayment(e.target.value as PaymentMethodId)
                      }
                      className="w-full h-10 px-3 rounded-xl border border-[#CBD5E1] text-sm bg-white outline-none"
                    >
                      <option value="pix">PIX Instantâneo</option>
                      <option value="credit_card">Cartão de Crédito</option>
                      <option value="pay_at_shop">Pagar na Barbearia</option>
                      <option value="club_vip">Clube VIP</option>
                    </select>
                  </div>
                </div>

                <button
                  type="submit"
                  className="w-full h-11 rounded-xl bg-[#1E5AF2] hover:bg-[#194ED6] text-white text-sm font-semibold cursor-pointer"
                >
                  Confirmar Agendamento
                </button>
              </>
            )}
          </form>
        </div>
      )}

      {showClientModal && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={
            editingClientId ? 'Editar cliente no CRM' : 'Cadastrar novo cliente'
          }
          className="fixed inset-0 z-50 bg-black/50 backdrop-blur-xs flex items-center justify-center p-4"
        >
          <form
            onSubmit={handleSaveClient}
            className="w-full max-w-md rounded-[22px] bg-white border border-[#E5E7EB] p-5 sm:p-6 space-y-4 shadow-xl"
          >
            <div className="flex items-center justify-between">
              <h2 className="font-display text-lg font-bold text-[#141E6B]">
                {editingClientId ? 'Editar Cliente no CRM' : 'Novo Cliente no CRM'}
              </h2>
              <button
                type="button"
                onClick={() => setShowClientModal(false)}
                aria-label="Fechar"
                className="p-1.5 text-[#64748B] cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="space-y-3 text-xs">
              <input
                type="text"
                required
                value={newClientName}
                onChange={(e) => setNewClientName(e.target.value)}
                placeholder="Nome completo"
                className="w-full h-10 px-3 rounded-xl border border-[#CBD5E1] text-sm outline-none focus:border-[#1E5AF2]"
              />
              <input
                type="email"
                required
                value={newClientEmail}
                onChange={(e) => setNewClientEmail(e.target.value)}
                placeholder="Email"
                className="w-full h-10 px-3 rounded-xl border border-[#CBD5E1] text-sm outline-none focus:border-[#1E5AF2]"
              />
              <div className="grid grid-cols-2 gap-3">
                <input
                  type="text"
                  value={newClientPhone}
                  onChange={(e) => setNewClientPhone(e.target.value)}
                  placeholder="Telefone"
                  className="w-full h-10 px-3 rounded-xl border border-[#CBD5E1] text-sm outline-none"
                />
                <input
                  type="text"
                  value={newClientNeighborhood}
                  onChange={(e) => setNewClientNeighborhood(e.target.value)}
                  placeholder="Bairro / Cidade"
                  className="w-full h-10 px-3 rounded-xl border border-[#CBD5E1] text-sm outline-none"
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <select
                  value={newClientTier}
                  onChange={(e) =>
                    setNewClientTier(e.target.value as MemberTierId)
                  }
                  className="w-full h-10 px-3 rounded-xl border border-[#CBD5E1] text-sm bg-white outline-none"
                >
                  <option value="silver">Nível Silver</option>
                  <option value="gold">Nível Gold</option>
                  <option value="platinum">Nível Platinum</option>
                  <option value="diamond">Nível Diamond</option>
                </select>
                <input
                  type="number"
                  min={0}
                  value={newClientPoints}
                  onChange={(e) => setNewClientPoints(Number(e.target.value))}
                  placeholder="Pontos VIP"
                  aria-label="Pontos VIP"
                  className="w-full h-10 px-3 rounded-xl border border-[#CBD5E1] text-sm outline-none"
                />
              </div>
              <textarea
                rows={2}
                value={newClientNotes}
                onChange={(e) => setNewClientNotes(e.target.value)}
                placeholder="Preferências de corte, bebida ou observações..."
                className="w-full p-3 rounded-xl border border-[#CBD5E1] text-sm outline-none focus:border-[#1E5AF2]"
              />
            </div>
            <button
              type="submit"
              className="w-full h-11 rounded-xl bg-[#1E5AF2] text-white text-sm font-semibold cursor-pointer"
            >
              {editingClientId ? 'Atualizar Cliente' : 'Salvar Cliente'}
            </button>
          </form>
        </div>
      )}

      {showServiceModal && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={
            editingServiceId ? 'Editar serviço' : 'Cadastrar serviço'
          }
          className="fixed inset-0 z-50 bg-black/50 backdrop-blur-xs flex items-center justify-center p-4"
        >
          <form
            onSubmit={handleSaveService}
            className="w-full max-w-md rounded-[22px] bg-white border border-[#E5E7EB] p-5 sm:p-6 space-y-4 shadow-xl"
          >
            <div className="flex items-center justify-between">
              <h2 className="font-display text-lg font-bold text-[#141E6B]">
                {editingServiceId
                  ? 'Editar Serviço do Catálogo'
                  : 'Adicionar Serviço ao Catálogo'}
              </h2>
              <button
                type="button"
                onClick={() => setShowServiceModal(false)}
                aria-label="Fechar"
                className="p-1.5 text-[#64748B] cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="space-y-3 text-xs">
              <div>
                <label className="font-semibold text-[#374151] block mb-1">
                  Nome do Serviço
                </label>
                <input
                  type="text"
                  required
                  value={srvName}
                  onChange={(e) => setSrvName(e.target.value)}
                  placeholder="Ex: Corte Degradê + Navalha"
                  className="w-full h-10 px-3 rounded-xl border border-[#CBD5E1] text-sm outline-none focus:border-[#1E5AF2]"
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="font-semibold text-[#374151] block mb-1">
                    Nome Curto
                  </label>
                  <input
                    type="text"
                    value={srvShortName}
                    onChange={(e) => setSrvShortName(e.target.value)}
                    placeholder="Ex: Degradê"
                    className="w-full h-10 px-3 rounded-xl border border-[#CBD5E1] text-sm outline-none"
                  />
                </div>
                <div>
                  <label className="font-semibold text-[#374151] block mb-1">
                    Categoria
                  </label>
                  <select
                    value={srvCategory}
                    onChange={(e) =>
                      setSrvCategory(
                        e.target.value as PricingServiceRow['category']
                      )
                    }
                    className="w-full h-10 px-3 rounded-xl border border-[#CBD5E1] text-sm bg-white outline-none"
                  >
                    {PRICING_TABLE_CATEGORIES.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.label}
                      </option>
                    ))}
                  </select>
                </div>
              </div>
              <input
                type="text"
                value={srvDescription}
                onChange={(e) => setSrvDescription(e.target.value)}
                placeholder="Descrição curta do serviço"
                className="w-full h-10 px-3 rounded-xl border border-[#CBD5E1] text-sm outline-none"
              />
              <div className="grid grid-cols-3 gap-2">
                <div>
                  <label className="font-semibold text-[#374151] block mb-1">
                    Minutos
                  </label>
                  <input
                    type="number"
                    min={10}
                    value={srvDuration}
                    onChange={(e) => setSrvDuration(Number(e.target.value))}
                    className="w-full h-10 px-3 rounded-xl border border-[#CBD5E1] text-sm outline-none"
                  />
                </div>
                <div>
                  <label className="font-semibold text-[#374151] block mb-1">
                    Padrão ($)
                  </label>
                  <input
                    type="number"
                    min={1}
                    value={srvStdPrice}
                    onChange={(e) => setSrvStdPrice(Number(e.target.value))}
                    className="w-full h-10 px-3 rounded-xl border border-[#CBD5E1] text-sm outline-none"
                  />
                </div>
                <div>
                  <label className="font-semibold text-[#374151] block mb-1">
                    VIP ($)
                  </label>
                  <input
                    type="number"
                    min={1}
                    value={srvVipPrice}
                    onChange={(e) => setSrvVipPrice(Number(e.target.value))}
                    className="w-full h-10 px-3 rounded-xl border border-[#CBD5E1] text-sm outline-none"
                  />
                </div>
              </div>
            </div>
            <button
              type="submit"
              className="w-full h-11 rounded-xl bg-[#1E5AF2] text-white text-sm font-semibold cursor-pointer"
            >
              {editingServiceId ? 'Salvar Alterações' : 'Publicar Serviço'}
            </button>
          </form>
        </div>
      )}

      {showCouponModal && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={
            editingCouponId
              ? 'Editar cupom promocional'
              : 'Criar cupom promocional'
          }
          className="fixed inset-0 z-50 bg-black/50 backdrop-blur-xs flex items-center justify-center p-4"
        >
          <form
            onSubmit={handleSaveCoupon}
            className="w-full max-w-md rounded-[22px] bg-white border border-[#E5E7EB] p-5 sm:p-6 space-y-4 shadow-xl"
          >
            <div className="flex items-center justify-between">
              <h2 className="font-display text-lg font-bold text-[#141E6B]">
                {editingCouponId
                  ? 'Editar Cupom Promocional'
                  : 'Novo Cupom Promocional'}
              </h2>
              <button
                type="button"
                onClick={() => setShowCouponModal(false)}
                aria-label="Fechar"
                className="p-1.5 text-[#64748B] cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="space-y-3 text-xs">
              <div>
                <label className="font-semibold text-[#374151] block mb-1">
                  Código do Cupom
                </label>
                <input
                  type="text"
                  required
                  value={couponCode}
                  onChange={(e) => setCouponCode(e.target.value.toUpperCase())}
                  placeholder="Ex: BEMVINDO10"
                  className="w-full h-10 px-3 rounded-xl border border-[#CBD5E1] font-mono text-sm uppercase outline-none focus:border-[#1E5AF2]"
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="font-semibold text-[#374151] block mb-1">
                    Tipo
                  </label>
                  <select
                    value={couponType}
                    onChange={(e) =>
                      setCouponType(e.target.value as 'fixed' | 'percent')
                    }
                    className="w-full h-10 px-3 rounded-xl border border-[#CBD5E1] text-sm bg-white outline-none"
                  >
                    <option value="fixed">Valor Fixo (-$)</option>
                    <option value="percent">Porcentagem (%)</option>
                  </select>
                </div>
                <div>
                  <label className="font-semibold text-[#374151] block mb-1">
                    Valor
                  </label>
                  <input
                    type="number"
                    min={1}
                    value={couponValue}
                    onChange={(e) => setCouponValue(Number(e.target.value))}
                    className="w-full h-10 px-3 rounded-xl border border-[#CBD5E1] text-sm outline-none"
                  />
                </div>
              </div>
              <input
                type="text"
                value={couponLabel}
                onChange={(e) => setCouponLabel(e.target.value)}
                placeholder="Descrição exibida ao cliente"
                className="w-full h-10 px-3 rounded-xl border border-[#CBD5E1] text-sm outline-none"
              />
              <input
                type="text"
                value={couponExpiresAt}
                onChange={(e) => setCouponExpiresAt(e.target.value)}
                placeholder="Validade (ex: 31/12/2026)"
                className="w-full h-10 px-3 rounded-xl border border-[#CBD5E1] text-sm outline-none"
              />
            </div>
            <button
              type="submit"
              className="w-full h-11 rounded-xl bg-[#141E6B] text-white text-sm font-semibold cursor-pointer"
            >
              {editingCouponId ? 'Atualizar Cupom' : 'Ativar Cupom'}
            </button>
          </form>
        </div>
      )}

      {showBarberModal && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={
            editingBarberId
              ? 'Editar perfil do barbeiro'
              : 'Adicionar barbeiro'
          }
          className="fixed inset-0 z-50 bg-black/50 backdrop-blur-xs flex items-center justify-center p-4"
        >
          <form
            onSubmit={handleSaveBarber}
            className="w-full max-w-lg max-h-[90vh] overflow-y-auto rounded-[22px] bg-white border border-[#E5E7EB] p-5 sm:p-6 space-y-4 shadow-xl"
          >
            <div className="flex items-center justify-between">
              <h2 className="font-display text-lg font-bold text-[#141E6B]">
                {editingBarberId
                  ? 'Editar Perfil do Barbeiro'
                  : 'Cadastrar Perfil do Barbeiro'}
              </h2>
              <button
                type="button"
                onClick={() => setShowBarberModal(false)}
                aria-label="Fechar"
                className="p-1.5 text-[#64748B] cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="space-y-3 text-xs">
              {/* Avatar Preset Selector */}
              <div>
                <label className="font-semibold text-[#374151] block mb-1.5">
                  Foto do Perfil do Barbeiro
                </label>
                <div className="grid grid-cols-4 gap-2">
                  {BARBER_AVATAR_PRESETS.map((preset) => {
                    const selected = barberAvatarSrc === preset.src;
                    return (
                      <button
                        key={preset.src}
                        type="button"
                        onClick={() => setBarberAvatarSrc(preset.src)}
                        className={`rounded-xl border p-1.5 flex flex-col items-center gap-1 cursor-pointer ${
                          selected
                            ? 'border-[#1E5AF2] bg-[#EEF4FF] ring-2 ring-[#1E5AF2]/20'
                            : 'border-[#E5E7EB] hover:bg-[#F8FAFC]'
                        }`}
                      >
                        <Image
                          src={preset.src}
                          alt={preset.label}
                          width={44}
                          height={44}
                          referrerPolicy="no-referrer"
                          className="w-11 h-11 rounded-lg object-cover object-top"
                        />
                        <span className="text-[10px] font-medium text-[#475569] truncate w-full text-center">
                          {preset.label}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <input
                  type="text"
                  required
                  value={barberName}
                  onChange={(e) => setBarberName(e.target.value)}
                  placeholder="Nome completo do barbeiro"
                  className="w-full h-10 px-3 rounded-xl border border-[#CBD5E1] text-sm outline-none focus:border-[#1E5AF2]"
                />
                <input
                  type="text"
                  value={barberSpecialty}
                  onChange={(e) => setBarberSpecialty(e.target.value)}
                  placeholder="Especialidade (ex: Degradê & Barba)"
                  className="w-full h-10 px-3 rounded-xl border border-[#CBD5E1] text-sm outline-none"
                />
              </div>

              <textarea
                rows={2}
                value={barberBio}
                onChange={(e) => setBarberBio(e.target.value)}
                placeholder="Biografia do barbeiro (aparece para os clientes em Encontrar Perfis)"
                className="w-full p-3 rounded-xl border border-[#CBD5E1] text-sm outline-none focus:border-[#1E5AF2]"
              />

              <div className="grid grid-cols-2 gap-3">
                <select
                  value={barberCategory}
                  onChange={(e) =>
                    setBarberCategory(
                      e.target.value as PricingServiceRow['category']
                    )
                  }
                  className="w-full h-10 px-3 rounded-xl border border-[#CBD5E1] text-sm bg-white outline-none"
                >
                  {PRICING_TABLE_CATEGORIES.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.label}
                    </option>
                  ))}
                </select>
                <input
                  type="text"
                  value={barberNeighborhood}
                  onChange={(e) => setBarberNeighborhood(e.target.value)}
                  placeholder="Bairro / Unidade"
                  className="w-full h-10 px-3 rounded-xl border border-[#CBD5E1] text-sm outline-none"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="font-semibold text-[#374151] block mb-1">
                    Anos de Experiência
                  </label>
                  <input
                    type="number"
                    min={1}
                    max={50}
                    value={barberExperienceYears}
                    onChange={(e) =>
                      setBarberExperienceYears(Number(e.target.value))
                    }
                    className="w-full h-10 px-3 rounded-xl border border-[#CBD5E1] text-sm outline-none"
                  />
                </div>
                <div>
                  <label className="font-semibold text-[#374151] block mb-1">
                    Instagram / Portfólio
                  </label>
                  <input
                    type="text"
                    value={barberInstagram}
                    onChange={(e) => setBarberInstagram(e.target.value)}
                    placeholder="@seu.barbeiro"
                    className="w-full h-10 px-3 rounded-xl border border-[#CBD5E1] text-sm outline-none"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="font-semibold text-[#374151] block mb-1">
                    Horário de Expediente
                  </label>
                  <input
                    type="text"
                    value={barberWorkingHours}
                    onChange={(e) => setBarberWorkingHours(e.target.value)}
                    placeholder="Seg–Sáb · 08:30 às 19:30"
                    className="w-full h-10 px-3 rounded-xl border border-[#CBD5E1] text-sm outline-none"
                  />
                </div>
                <div>
                  <label className="font-semibold text-[#374151] block mb-1">
                    Próximo Horário Livre
                  </label>
                  <input
                    type="text"
                    value={barberNextSlot}
                    onChange={(e) => setBarberNextSlot(e.target.value)}
                    placeholder="Hoje · 16:00"
                    className="w-full h-10 px-3 rounded-xl border border-[#CBD5E1] text-sm outline-none"
                  />
                </div>
              </div>

              <div>
                <label className="font-semibold text-[#374151] block mb-1">
                  Tags de Especialidade (separadas por vírgula)
                </label>
                <input
                  type="text"
                  value={barberTagsInput}
                  onChange={(e) => setBarberTagsInput(e.target.value)}
                  placeholder="Degradê, Navalha, Visagismo"
                  className="w-full h-10 px-3 rounded-xl border border-[#CBD5E1] text-sm outline-none"
                />
              </div>

              <div className="grid grid-cols-3 gap-2">
                <div>
                  <label className="font-semibold text-[#374151] block mb-1">
                    Comissão (%)
                  </label>
                  <input
                    type="number"
                    min={10}
                    max={90}
                    value={barberCommission}
                    onChange={(e) =>
                      setBarberCommission(Number(e.target.value))
                    }
                    className="w-full h-10 px-3 rounded-xl border border-[#CBD5E1] text-sm outline-none"
                  />
                </div>
                <div>
                  <label className="font-semibold text-[#374151] block mb-1">
                    Preço Inicial ($)
                  </label>
                  <input
                    type="number"
                    min={5}
                    value={barberPrice}
                    onChange={(e) => setBarberPrice(Number(e.target.value))}
                    className="w-full h-10 px-3 rounded-xl border border-[#CBD5E1] text-sm outline-none"
                  />
                </div>
                <div>
                  <label className="font-semibold text-[#374151] block mb-1">
                    Status Atual
                  </label>
                  <select
                    value={barberStatus}
                    onChange={(e) =>
                      setBarberStatus(e.target.value as BarberShiftStatus)
                    }
                    className="w-full h-10 px-3 rounded-xl border border-[#CBD5E1] text-sm bg-white outline-none"
                  >
                    <option value="available">Disponível</option>
                    <option value="busy">Ocupado</option>
                    <option value="off">Folga</option>
                  </select>
                </div>
              </div>
            </div>

            <button
              type="submit"
              className="w-full h-11 rounded-xl bg-[#1E5AF2] text-white text-sm font-semibold cursor-pointer"
            >
              {editingBarberId
                ? 'Salvar Alterações do Perfil'
                : 'Cadastrar Barbeiro'}
            </button>
          </form>
        </div>
      )}
    </div>
  );
}
