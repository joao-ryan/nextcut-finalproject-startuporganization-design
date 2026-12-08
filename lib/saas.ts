import { INITIAL_APPOINTMENTS, type ServiceCategoryId } from '@/lib/booking';
import {
  DEFAULT_SHOP_INFO,
  VALID_COUPONS,
  type CouponDiscount,
} from '@/lib/checkout';
import { resolveMemberTierByPoints } from '@/lib/profile';
import {
  BARBER_PROFILES,
  INITIAL_ACTIVE_RESERVATION,
  INITIAL_RESERVATION_HISTORY,
  PRICING_SERVICES,
  advanceReservationStage,
  getStageAttendanceStatus,
  submitReservationReview,
} from '@/lib/reservations';
import type {
  BarberMemberRecord,
  BarberShiftStatus,
  CatalogServiceRecord,
  ChatThreadRecord,
  ClientCustomerRecord,
  CouponRecord,
  CreateUnifiedBookingInput,
  MemberTierId,
  NextCutDatabaseState,
  PaymentMethodId,
  ReservationStage,
  ShopSettingsInput,
  TransactionRecord,
  TransactionStatus,
  UpsertBarberInput,
  UpsertClientInput,
  UpsertCouponInput,
  UpsertServiceInput,
} from '@/types/domain';

export const NEXTCUT_STATE_VERSION = 2;

export const PAYMENT_METHOD_LABELS: Record<PaymentMethodId, string> = {
  pix: 'PIX Instantâneo',
  credit_card: 'Cartão de Crédito',
  club_vip: 'Clube NextCut VIP',
  pay_at_shop: 'Pagar na Barbearia',
};

export const BARBER_AVATAR_PRESETS: readonly {
  label: string;
  src: string;
}[] = [
  { label: 'Perfil Clássico', src: '/assets/aistudio/homem1_4557f882.png' },
  { label: 'Perfil Moderno', src: '/assets/aistudio/homem2_b16977f3.png' },
  { label: 'Perfil Estilo', src: '/assets/aistudio/homem3_5f1ea4b5.png' },
  { label: 'Foto Barbearia', src: '/assets/aistudio/barber1_d11200ba.png' },
];

const SERVICE_IMAGE_MAP: Record<CatalogServiceRecord['category'], string> = {
  cortes: '/assets/aistudio/barber1_d11200ba.png',
  barba: '/assets/aistudio/barber2_c26ef8c6.png',
  colorimetria: '/assets/aistudio/barber3_83e461f0.png',
  tratamentos: '/assets/aistudio/barber5_9c9f52de.png',
};

const BOOKING_CATEGORY_MAP: Record<
  CatalogServiceRecord['category'],
  Exclude<ServiceCategoryId, 'all'>
> = {
  cortes: 'cortes',
  barba: 'cortes',
  colorimetria: 'tinturas',
  tratamentos: 'lavagem',
};

/**
 * Estado inicial 100% ZERADO para produção / cadastro do zero antes do backend.
 * Nenhum serviço, barbeiro, cliente, agendamento, transação ou conversa pré-adicionados.
 */
export function createInitialSeedState(): NextCutDatabaseState {
  return {
    version: NEXTCUT_STATE_VERSION,
    shop: {
      id: 'shop-main',
      name: 'Minha Barbearia',
      tagline: 'Configure o nome, endereço e horários na aba Barbearia & Backend',
      address: 'Endereço ainda não configurado',
      cityState: 'Sua Cidade, UF',
      phone: '(00) 00000-0000',
      openHoursLabel: 'Seg–Sáb · 08:00 às 20:00',
      rating: 0,
      reviewCount: 0,
      coordinates: { lat: -3.7351, lng: -38.5015 },
      heroImageSrc: DEFAULT_SHOP_INFO.imageSrc,
    },
    services: [],
    coupons: [],
    barbers: [],
    clients: [],
    blockedTimeSlots: [],
    activeReservation: null,
    reservationsHistory: [],
    appointments: [],
    transactions: [],
    notifications: [],
    chatThreads: [],
    lastUpdatedIso: new Date().toISOString(),
  };
}

/**
 * Estado completo de demonstração opcional (acionável sob demanda via Painel SaaS).
 */
export function createDemoSeedState(): NextCutDatabaseState {
  const services: CatalogServiceRecord[] = PRICING_SERVICES.map((srv, idx) => ({
    ...srv,
    shortName:
      srv.id === 'p-degrade'
        ? 'Degrade'
        : srv.id === 'p-social'
          ? 'Corte Social'
          : srv.id === 'p-barba-classica'
            ? 'Barba'
            : srv.id === 'p-luzes'
              ? 'Luzes/Cor'
              : srv.name.split(' ')[0],
    imageSrc:
      idx === 1
        ? '/assets/aistudio/barber4_7c28c795.png'
        : SERVICE_IMAGE_MAP[srv.category],
    active: true,
    bookingCategory: BOOKING_CATEGORY_MAP[srv.category],
  }));

  const coupons: CouponRecord[] = VALID_COUPONS.map((c, idx) => ({
    ...c,
    id: `coup-${idx + 1}`,
    active: true,
    usageCount: idx === 0 ? 42 : idx === 1 ? 19 : 27,
    expiresAtLabel: '31/12/2026',
  }));

  const demoBios = [
    'Especialista em degradê navalhado, visagismo masculino e acabamento milimétrico com mais de 8 anos de bancada.',
    'Referência em barba terapia, toalha quente e desenho de barba clássico com óleos essenciais.',
    'Mestre em colorimetria masculina, platinado global e tratamentos reconstrutores capilares.',
    'Corte social executivo, tesoura clássica e atendimento pontual para rotina corporativa.',
  ];

  const barbers: BarberMemberRecord[] = BARBER_PROFILES.map((p, idx) => {
    const parts = p.name.split(' ');
    const shortName =
      parts.length >= 2 ? `${parts[0][0]}. ${parts[parts.length - 1]}` : p.name;
    return {
      ...p,
      shortName,
      avatarBg:
        idx === 0
          ? '#DCE6DF'
          : idx === 1
            ? '#D8F1E5'
            : idx === 2
              ? '#DCE8FA'
              : '#E6E9EF',
      bio: demoBios[idx] || 'Barbeiro especialista certificado NextCut.',
      experienceYears: 8 - idx,
      workingHoursLabel: 'Seg–Sáb · 08:30 às 19:30',
      instagramHandle: `@${p.name.toLowerCase().replace(/\s+/g, '.')}`,
      commissionPercent: idx === 0 ? 55 : 50,
      status: p.availableNow ? 'available' : 'busy',
      completedCutsMonth: 86 - idx * 14,
    };
  });

  const clients: ClientCustomerRecord[] = [
    {
      id: 'cli-1',
      name: 'João Ryan',
      email: 'joaoryanbonito@gmail.com',
      phone: '(85) 99999-9999',
      neighborhood: 'Maracanaú, CE',
      memberLevel: 'platinum',
      points: 1850,
      totalVisits: 14,
      noShowCount: 0,
      totalSpent: 395,
      lastVisitLabel: '23 de Out, 2026',
      notes: 'Prefere degradê navalhado na zero e barba com toalha quente.',
    },
    {
      id: 'cli-2',
      name: 'Lucas Ferreira',
      email: 'lucas.ferreira@nextcut.app',
      phone: '(85) 98841-2210',
      neighborhood: 'Aldeota',
      memberLevel: 'diamond',
      points: 3420,
      totalVisits: 26,
      noShowCount: 0,
      totalSpent: 740,
      lastVisitLabel: '22 de Out, 2026',
      notes: 'Assinante Clube VIP · Horário fixo sexta-feira.',
    },
    {
      id: 'cli-3',
      name: 'Matheus Almeida',
      email: 'matheus.almeida@nextcut.app',
      phone: '(85) 99124-5011',
      neighborhood: 'Meireles',
      memberLevel: 'gold',
      points: 890,
      totalVisits: 7,
      noShowCount: 1,
      totalSpent: 195,
      lastVisitLabel: '18 de Out, 2026',
    },
    {
      id: 'cli-4',
      name: 'Gabriel Costa',
      email: 'gabriel.costa@nextcut.app',
      phone: '(85) 98702-4490',
      neighborhood: 'Cocó',
      memberLevel: 'silver',
      points: 320,
      totalVisits: 3,
      noShowCount: 0,
      totalSpent: 75,
      lastVisitLabel: '10 de Out, 2026',
    },
    {
      id: 'cli-5',
      name: 'Pedro Henrique',
      email: 'pedro.henrique@nextcut.app',
      phone: '(85) 99655-3188',
      neighborhood: 'Dionísio Torres',
      memberLevel: 'gold',
      points: 1120,
      totalVisits: 9,
      noShowCount: 0,
      totalSpent: 260,
      lastVisitLabel: '20 de Out, 2026',
    },
  ];

  const transactions: TransactionRecord[] = [
    {
      id: 'tx-1',
      reservationId: 'res-active-1',
      clientName: 'João Ryan',
      barberName: 'Marcos Vinicius',
      serviceSummary: 'Corte Degradê + Barba',
      method: 'pix',
      grossAmount: 30,
      discountAmount: 5,
      netAmount: 25,
      commissionAmount: 14,
      status: 'paid',
      dateLabel: 'Hoje · 10:50',
      weekdayIndex: 4,
    },
    {
      id: 'tx-2',
      reservationId: 'hist-1',
      clientName: 'Lucas Ferreira',
      barberName: 'Marcos Vinicius',
      serviceSummary: 'Combo o Chefão + Pomada',
      method: 'club_vip',
      grossAmount: 45,
      discountAmount: 5,
      netAmount: 40,
      commissionAmount: 22,
      status: 'paid',
      dateLabel: 'Ontem · 16:00',
      weekdayIndex: 3,
    },
    {
      id: 'tx-3',
      reservationId: 'hist-2',
      clientName: 'Pedro Henrique',
      barberName: 'Bruno Cruz',
      serviceSummary: 'Luzes Platinadas & Matização',
      method: 'credit_card',
      grossAmount: 50,
      discountAmount: 5,
      netAmount: 45,
      commissionAmount: 23,
      status: 'paid',
      dateLabel: 'Qua · 15:30',
      weekdayIndex: 2,
    },
    {
      id: 'tx-4',
      reservationId: 'hist-3',
      clientName: 'Matheus Almeida',
      barberName: 'Nathan Patel',
      serviceSummary: 'Barba Terapia & Toalha Quente',
      method: 'pix',
      grossAmount: 30,
      discountAmount: 0,
      netAmount: 30,
      commissionAmount: 15,
      status: 'paid',
      dateLabel: 'Ter · 11:00',
      weekdayIndex: 1,
    },
    {
      id: 'tx-5',
      reservationId: 'hist-4',
      clientName: 'Gabriel Costa',
      barberName: 'Rafael Silva',
      serviceSummary: 'Corte Social Executivo',
      method: 'pay_at_shop',
      grossAmount: 25,
      discountAmount: 0,
      netAmount: 25,
      commissionAmount: 13,
      status: 'pending',
      dateLabel: 'Seg · 09:30',
      weekdayIndex: 0,
    },
  ];

  return {
    version: NEXTCUT_STATE_VERSION,
    shop: {
      id: 'shop-chefao-aldeota',
      name: DEFAULT_SHOP_INFO.name,
      tagline: 'Barbearia Premium & Clube de Assinatura',
      address: DEFAULT_SHOP_INFO.address,
      cityState: 'Fortaleza, CE',
      phone: '(85) 99942-1040',
      openHoursLabel: 'Seg–Sáb · 08:00 às 20:00',
      rating: 5.0,
      reviewCount: 24,
      coordinates: { lat: -3.7351, lng: -38.5015 },
      heroImageSrc: DEFAULT_SHOP_INFO.imageSrc,
    },
    services,
    coupons,
    barbers,
    clients,
    blockedTimeSlots: ['09:00', '16:00'],
    activeReservation: { ...INITIAL_ACTIVE_RESERVATION },
    reservationsHistory: [...INITIAL_RESERVATION_HISTORY],
    appointments: [...INITIAL_APPOINTMENTS],
    transactions,
    notifications: [
      {
        id: 'notif-1',
        title: 'Reserva confirmada com Marcos Vinicius',
        message:
          'Seu horário de Corte Degradê + Barba em 23 de Outubro às 10:50 está garantido.',
        timeLabel: 'Agora',
        read: false,
        targetTab: 'appointments',
      },
      {
        id: 'notif-2',
        title: 'Cupom DISC20PERCEN disponível',
        message:
          'Aplique DISC20PERCEN no checkout para ganhar -$5 no seu próximo atendimento.',
        timeLabel: '2h atrás',
        read: false,
        targetTab: 'details',
      },
    ],
    chatThreads: [
      {
        id: 'thread-marcos',
        barberId: 'prof-marcos',
        participantName: 'Marcos Vinicius',
        shopName: 'Barbearia o Chefão · Aldeota',
        roleLabel: 'Especialista Haircut',
        avatarSrc: '/assets/aistudio/homem1_4557f882.png',
        online: true,
        unreadCount: 1,
        bookingContextLabel: 'Ter, 23 de Out · 10:50 (Corte Degradê + Barba)',
        messages: [
          {
            id: 'msg-1',
            sender: 'shop',
            text: 'Olá João Ryan! Seu horário de 23 de Outubro às 10:50 está confirmado aqui na Barbearia o Chefão.',
            timeLabel: '09:15',
          },
          {
            id: 'msg-2',
            sender: 'shop',
            text: 'Caso precise ajustar o horário ou enviar referência do corte, é só mandar por aqui!',
            timeLabel: '09:16',
          },
        ],
      },
      {
        id: 'thread-nathan',
        barberId: 'prof-nathan',
        participantName: 'Nathan Patel',
        shopName: 'Barbearia o Chefão · Meireles',
        roleLabel: 'Barba & Toalha Quente',
        avatarSrc: '/assets/aistudio/homem2_b16977f3.png',
        online: true,
        unreadCount: 0,
        bookingContextLabel: 'Última visita · 21 de Set',
        messages: [
          {
            id: 'msg-3',
            sender: 'shop',
            text: 'Fala João! Chegou óleo essencial novo para barba terapia essa semana.',
            timeLabel: 'Ontem',
          },
        ],
      },
      {
        id: 'thread-bruno',
        barberId: 'prof-bruno',
        participantName: 'Bruno Cruz',
        shopName: 'NextCut Studio · Cocó',
        roleLabel: 'Colorimetria & Luzes',
        avatarSrc: '/assets/aistudio/homem3_5f1ea4b5.png',
        online: false,
        unreadCount: 0,
        messages: [
          {
            id: 'msg-4',
            sender: 'shop',
            text: 'Obrigado pela avaliação de 5 estrelas! Até o próximo retoque de luzes.',
            timeLabel: '02 Out',
          },
        ],
      },
    ],
    lastUpdatedIso: new Date().toISOString(),
  };
}

export function calculateDynamicCheckout(
  catalogServices: readonly CatalogServiceRecord[],
  selectedIds: readonly string[],
  couponCode = '',
  coupons: readonly CouponRecord[] = []
): {
  subtotal: number;
  discount: number;
  total: number;
  appliedCoupon: CouponDiscount | null;
  items: CatalogServiceRecord[];
} {
  const items = catalogServices.filter(
    (srv) => srv.active && selectedIds.includes(srv.id)
  );
  const subtotal = items.reduce((acc, curr) => acc + curr.standardPrice, 0);

  const normalized = couponCode.trim().toUpperCase();
  const matched = normalized
    ? coupons.find((c) => c.active && c.code.toUpperCase() === normalized) ||
      null
    : null;

  let discount = 0;
  if (matched) {
    discount =
      matched.type === 'fixed'
        ? Math.min(subtotal, matched.value)
        : Math.round((subtotal * matched.value) / 100);
  }

  return {
    subtotal,
    discount,
    total: Math.max(0, subtotal - discount),
    appliedCoupon: matched,
    items,
  };
}

export function calculateSaasKpis(state: NextCutDatabaseState): {
  totalRevenue: number;
  paidTransactionsCount: number;
  pendingAmount: number;
  averageTicket: number;
  activeAppointmentsCount: number;
  attendanceRatePercent: number;
  occupancyRatePercent: number;
} {
  const paidTxs = state.transactions.filter((tx) => tx.status === 'paid');
  const pendingTxs = state.transactions.filter((tx) => tx.status === 'pending');
  const totalRevenue = paidTxs.reduce((acc, tx) => acc + tx.netAmount, 0);
  const pendingAmount = pendingTxs.reduce((acc, tx) => acc + tx.netAmount, 0);
  const averageTicket =
    paidTxs.length > 0 ? Math.round(totalRevenue / paidTxs.length) : 0;

  const activeAppointmentsCount = state.appointments.filter(
    (a) => a.status !== 'canceled'
  ).length;

  const allCompleted = state.reservationsHistory;
  const presentCount = allCompleted.filter(
    (r) => r.attendance === 'presente'
  ).length;
  const attendanceRatePercent =
    allCompleted.length > 0
      ? Math.round((presentCount / allCompleted.length) * 100)
      : 0;

  const totalSlots = 12;
  const availableSlots = Math.max(
    1,
    totalSlots - state.blockedTimeSlots.length
  );
  const occupancyRatePercent =
    activeAppointmentsCount > 0
      ? Math.min(100, Math.round((activeAppointmentsCount / availableSlots) * 100))
      : 0;

  return {
    totalRevenue,
    paidTransactionsCount: paidTxs.length,
    pendingAmount,
    averageTicket,
    activeAppointmentsCount,
    attendanceRatePercent,
    occupancyRatePercent,
  };
}

export function calculateWeeklyRevenueSeries(
  transactions: readonly TransactionRecord[]
): { dayLabel: string; amount: number; count: number }[] {
  const days = ['Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb', 'Dom'];

  return days.map((dayLabel, idx) => {
    const matching = transactions.filter(
      (tx) => tx.status === 'paid' && tx.weekdayIndex === idx
    );
    const txSum = matching.reduce((acc, t) => acc + t.netAmount, 0);
    return {
      dayLabel,
      amount: txSum,
      count: matching.length,
    };
  });
}

export function calculateBarberCommissions(
  transactions: readonly TransactionRecord[],
  barbers: readonly BarberMemberRecord[]
): {
  barberId: string;
  barberName: string;
  cutsCount: number;
  grossTotal: number;
  commissionTotal: number;
  commissionPercent: number;
}[] {
  return barbers.map((barber) => {
    const matching = transactions.filter(
      (tx) => tx.status === 'paid' && tx.barberName === barber.name
    );
    const grossTotal = matching.reduce((acc, tx) => acc + tx.netAmount, 0);
    const commissionTotal = Math.round(
      (grossTotal * barber.commissionPercent) / 100
    );
    return {
      barberId: barber.id,
      barberName: barber.name,
      cutsCount: matching.length + barber.completedCutsMonth,
      grossTotal,
      commissionTotal,
      commissionPercent: barber.commissionPercent,
    };
  });
}

export function filterClientsCrm(
  clients: readonly ClientCustomerRecord[],
  query = '',
  tier: MemberTierId | 'all' = 'all'
): ClientCustomerRecord[] {
  const q = query.trim().toLowerCase();
  return clients.filter((c) => {
    if (tier !== 'all' && c.memberLevel !== tier) return false;
    if (!q) return true;
    return (
      c.name.toLowerCase().includes(q) ||
      c.email.toLowerCase().includes(q) ||
      c.phone.toLowerCase().includes(q) ||
      c.neighborhood.toLowerCase().includes(q)
    );
  });
}

export function filterTransactions(
  transactions: readonly TransactionRecord[],
  method: PaymentMethodId | 'all' = 'all',
  status: TransactionStatus | 'all' = 'all',
  query = ''
): TransactionRecord[] {
  const q = query.trim().toLowerCase();
  return transactions.filter((tx) => {
    if (method !== 'all' && tx.method !== method) return false;
    if (status !== 'all' && tx.status !== status) return false;
    if (!q) return true;
    return (
      tx.clientName.toLowerCase().includes(q) ||
      tx.barberName.toLowerCase().includes(q) ||
      tx.serviceSummary.toLowerCase().includes(q) ||
      tx.id.toLowerCase().includes(q)
    );
  });
}

export function generateFinancialCsv(
  transactions: readonly TransactionRecord[]
): string {
  const header = [
    'ID',
    'Cliente',
    'Barbeiro',
    'Servicos',
    'Metodo',
    'ValorBruto',
    'Desconto',
    'ValorLiquido',
    'Comissao',
    'Status',
    'Data',
  ].join(',');

  const escapeCsv = (val: string | number) => {
    const str = String(val).replace(/"/g, '""');
    return `"${str}"`;
  };

  const rows = transactions.map((tx) =>
    [
      tx.id,
      tx.clientName,
      tx.barberName,
      tx.serviceSummary,
      PAYMENT_METHOD_LABELS[tx.method],
      tx.grossAmount,
      tx.discountAmount,
      tx.netAmount,
      tx.commissionAmount,
      tx.status,
      tx.dateLabel,
    ]
      .map(escapeCsv)
      .join(',')
  );

  return [header, ...rows].join('\n');
}

export function updateShopSettingsInState(
  state: NextCutDatabaseState,
  input: ShopSettingsInput
): NextCutDatabaseState {
  const cleanName = input.name.trim() || state.shop.name;
  const cleanAddress = input.address.trim() || state.shop.address;
  return {
    ...state,
    shop: {
      ...state.shop,
      name: cleanName,
      tagline: input.tagline.trim() || state.shop.tagline,
      address: cleanAddress,
      cityState: input.cityState.trim() || state.shop.cityState,
      phone: input.phone.trim() || state.shop.phone,
      openHoursLabel: input.openHoursLabel.trim() || state.shop.openHoursLabel,
      coordinates: input.coordinates ?? state.shop.coordinates,
    },
    barbers: state.barbers.map((b) => ({
      ...b,
      shopName: cleanName,
      address: cleanAddress,
      coordinates: input.coordinates ?? b.coordinates,
    })),
    lastUpdatedIso: new Date().toISOString(),
  };
}

export function createUnifiedBookingInState(
  state: NextCutDatabaseState,
  input: CreateUnifiedBookingInput
): NextCutDatabaseState {
  const activeServices = state.services.filter((s) => s.active);
  if (state.barbers.length === 0 || activeServices.length === 0) {
    return state;
  }

  const barber =
    state.barbers.find((b) => b.id === input.barberId) ?? state.barbers[0];
  const calc = calculateDynamicCheckout(
    state.services,
    input.serviceIds,
    input.couponCode || '',
    state.coupons
  );
  const chosenServices =
    calc.items.length > 0 ? calc.items : [activeServices[0]];
  const subtotal = chosenServices.reduce((a, b) => a + b.standardPrice, 0);
  const discount = calc.items.length > 0 ? calc.discount : 0;
  const total = Math.max(0, subtotal - discount);
  const serviceSummary = chosenServices.map((s) => s.name).join(' + ');
  const nowTs = Date.now();
  const nowSuffix = nowTs.toString().slice(-4);
  const bookingId = `res-${nowTs}`;
  const txId = `tx-${nowTs}`;
  const durationMinutes = chosenServices.reduce(
    (a, s) => a + s.durationMinutes,
    0
  );

  const newReservation = {
    id: bookingId,
    shopName: state.shop.name,
    title: `${state.shop.name} – ${serviceSummary}`,
    address: state.shop.address,
    coordinates: state.shop.coordinates,
    rating: state.shop.rating > 0 ? state.shop.rating : 5.0,
    reviewCount: state.shop.reviewCount,
    dateTimeLabel: input.shortDateTimeLabel,
    durationMinutes,
    stage: 'reservado' as ReservationStage,
    attendance: 'agendado' as const,
    services: chosenServices.map((s) => ({
      id: s.id,
      name: s.name,
      description: s.description,
      price: s.standardPrice,
      imageSrc: s.imageSrc,
    })),
    discount,
    total,
    paymentMethod: `${PAYMENT_METHOD_LABELS[input.paymentMethod]} · #NC-${nowSuffix}`,
    specialistName: barber.name,
    specialistRole: barber.specialty,
    specialistAvatarSrc: barber.avatarSrc,
    imageSrc: chosenServices[0].imageSrc,
  };

  const newAppointment = {
    id: `apt-${nowTs}`,
    title: serviceSummary,
    clientName: input.clientName,
    address: state.shop.address,
    servicesLabel: `${serviceSummary} · Especialista ${barber.shortName}`,
    dateLabel: input.dateLabel,
    timeLabel: input.timeLabel,
    status: 'scheduled' as const,
    reminderEnabled: true,
    imageSrc: chosenServices[0].imageSrc,
    specialistName: barber.shortName,
    category: chosenServices[0].bookingCategory,
  };

  const txStatus: TransactionStatus =
    input.paymentMethod === 'pay_at_shop' ? 'pending' : 'paid';

  const newTx: TransactionRecord = {
    id: txId,
    reservationId: bookingId,
    clientName: input.clientName,
    barberName: barber.name,
    serviceSummary,
    method: input.paymentMethod,
    grossAmount: subtotal,
    discountAmount: discount,
    netAmount: total,
    commissionAmount: Math.round((total * barber.commissionPercent) / 100),
    status: txStatus,
    dateLabel: `${input.shortDateTimeLabel}`,
    weekdayIndex: new Date().getDay() === 0 ? 6 : new Date().getDay() - 1,
  };

  const updatedCoupons = calc.appliedCoupon
    ? state.coupons.map((c) =>
        c.code === calc.appliedCoupon?.code
          ? { ...c, usageCount: c.usageCount + 1 }
          : c
      )
    : state.coupons;

  const clientExists = state.clients.some(
    (cli) =>
      cli.name.toLowerCase() === input.clientName.toLowerCase() ||
      (input.clientEmail &&
        cli.email.toLowerCase() === input.clientEmail.toLowerCase())
  );

  const updatedClients = clientExists
    ? state.clients.map((cli) => {
        const matches =
          cli.name.toLowerCase() === input.clientName.toLowerCase() ||
          (input.clientEmail &&
            cli.email.toLowerCase() === input.clientEmail.toLowerCase());
        if (!matches) return cli;
        const nextPoints = cli.points + 50;
        return {
          ...cli,
          totalVisits: cli.totalVisits + 1,
          totalSpent: cli.totalSpent + total,
          points: nextPoints,
          memberLevel: resolveMemberTierByPoints(nextPoints),
          lastVisitLabel: input.dateLabel,
        };
      })
    : [
        {
          id: `cli-${nowTs}`,
          name: input.clientName.trim(),
          email: input.clientEmail?.trim() || 'cliente@nextcut.app',
          phone: '(00) 00000-0000',
          neighborhood: state.shop.cityState,
          memberLevel: resolveMemberTierByPoints(50),
          points: 50,
          totalVisits: 1,
          noShowCount: 0,
          totalSpent: total,
          lastVisitLabel: input.dateLabel,
        },
        ...state.clients,
      ];

  const newNotification = {
    id: `notif-${nowTs}`,
    title:
      input.source === 'saas_counter'
        ? `Novo encaixe: ${input.clientName}`
        : `Agendamento confirmado (${serviceSummary})`,
    message: `${input.dateLabel} às ${input.timeLabel} com ${barber.name}.`,
    timeLabel: 'Agora',
    read: false,
    targetTab: 'appointments' as const,
  };

  return {
    ...state,
    coupons: updatedCoupons,
    clients: updatedClients,
    activeReservation: newReservation,
    appointments: [newAppointment, ...state.appointments],
    transactions: [newTx, ...state.transactions],
    notifications: [newNotification, ...state.notifications],
    lastUpdatedIso: new Date().toISOString(),
  };
}

export function promoteAppointmentToChairInState(
  state: NextCutDatabaseState,
  appointmentId: string
): NextCutDatabaseState {
  const apt = state.appointments.find((a) => a.id === appointmentId);
  if (!apt) return state;

  const barber =
    state.barbers.find(
      (b) =>
        b.shortName.toLowerCase() === apt.specialistName.toLowerCase() ||
        b.name.toLowerCase().includes(apt.specialistName.toLowerCase())
    ) ?? state.barbers[0];

  const matchingService = state.services.find((s) =>
    apt.title.toLowerCase().includes(s.name.toLowerCase())
  );

  const promotedReservation = {
    id: `res-${apt.id}`,
    shopName: state.shop.name,
    title: `${state.shop.name} – ${apt.title}`,
    address: apt.address || state.shop.address,
    coordinates: state.shop.coordinates,
    rating: state.shop.rating > 0 ? state.shop.rating : 5.0,
    reviewCount: state.shop.reviewCount,
    dateTimeLabel: `${apt.dateLabel} - ${apt.timeLabel}`,
    durationMinutes: matchingService?.durationMinutes ?? 40,
    stage: 'aguardo' as ReservationStage,
    attendance: 'em_andamento' as const,
    services: [
      {
        id: matchingService?.id || `srv-${apt.id}`,
        name: apt.title,
        description: apt.servicesLabel,
        price: matchingService?.standardPrice ?? 25,
        imageSrc: apt.imageSrc,
      },
    ],
    discount: 0,
    total: matchingService?.standardPrice ?? 25,
    paymentMethod: 'Gerenciado no Painel',
    specialistName: barber?.name || apt.specialistName,
    specialistRole: barber?.specialty || 'Barbeiro Especialista',
    specialistAvatarSrc:
      barber?.avatarSrc || '/assets/aistudio/homem1_4557f882.png',
    imageSrc: apt.imageSrc,
  };

  return {
    ...state,
    activeReservation: promotedReservation,
    lastUpdatedIso: new Date().toISOString(),
  };
}

export function deleteAppointmentInState(
  state: NextCutDatabaseState,
  appointmentId: string
): NextCutDatabaseState {
  return {
    ...state,
    appointments: state.appointments.filter((a) => a.id !== appointmentId),
    lastUpdatedIso: new Date().toISOString(),
  };
}

export function setReservationStageInState(
  state: NextCutDatabaseState,
  nextStage?: ReservationStage
): NextCutDatabaseState {
  if (!state.activeReservation) return state;

  const resolvedStage =
    nextStage ?? advanceReservationStage(state.activeReservation.stage);
  const nextAttendance = getStageAttendanceStatus(resolvedStage);
  const updatedActive = {
    ...state.activeReservation,
    stage: resolvedStage,
    attendance: nextAttendance,
  };

  const alreadyInHistory = state.reservationsHistory.some(
    (h) => h.id === updatedActive.id
  );
  const nextHistory =
    resolvedStage === 'finalizado'
      ? alreadyInHistory
        ? state.reservationsHistory.map((h) =>
            h.id === updatedActive.id ? updatedActive : h
          )
        : [updatedActive, ...state.reservationsHistory]
      : state.reservationsHistory;

  const stageNotification = {
    id: `notif-stage-${Date.now()}`,
    title:
      resolvedStage === 'processo'
        ? 'Sua vez chegou! Corte em andamento'
        : resolvedStage === 'finalizado'
          ? 'Serviço finalizado com sucesso'
          : resolvedStage === 'aguardo'
            ? 'Check-in confirmado na recepção'
            : 'Reserva confirmada',
    message: `${updatedActive.shopName} · Profissional ${updatedActive.specialistName}`,
    timeLabel: 'Agora',
    read: false,
    targetTab: 'appointments' as const,
  };

  return {
    ...state,
    activeReservation: updatedActive,
    reservationsHistory: nextHistory,
    notifications: [stageNotification, ...state.notifications],
    lastUpdatedIso: new Date().toISOString(),
  };
}

export function submitReviewInState(
  state: NextCutDatabaseState,
  reservationId: string,
  rating: number,
  tags: readonly string[],
  comment: string
): NextCutDatabaseState {
  const updatedHistory = submitReservationReview(
    state.reservationsHistory,
    reservationId,
    rating,
    tags,
    comment
  );
  const updatedActive =
    state.activeReservation && state.activeReservation.id === reservationId
      ? submitReservationReview(
          [state.activeReservation],
          reservationId,
          rating,
          tags,
          comment
        )[0]
      : state.activeReservation;

  const reviewedItems = updatedHistory.filter((h) => Boolean(h.userReview));
  const avgRating =
    reviewedItems.length > 0
      ? Number(
          (
            reviewedItems.reduce(
              (acc, item) => acc + (item.userReview?.rating ?? item.rating),
              0
            ) / reviewedItems.length
          ).toFixed(1)
        )
      : state.shop.rating;

  return {
    ...state,
    shop: {
      ...state.shop,
      rating: avgRating,
      reviewCount: reviewedItems.length,
    },
    activeReservation: updatedActive,
    reservationsHistory: updatedHistory,
    lastUpdatedIso: new Date().toISOString(),
  };
}

export function upsertServiceInState(
  state: NextCutDatabaseState,
  input: UpsertServiceInput
): NextCutDatabaseState {
  const cleanName = input.name.trim();
  if (!cleanName) return state;

  const existing = input.id
    ? state.services.find((s) => s.id === input.id)
    : undefined;

  if (existing) {
    return {
      ...state,
      services: state.services.map((s) =>
        s.id === existing.id
          ? {
              ...s,
              name: cleanName,
              shortName: input.shortName.trim() || cleanName.slice(0, 14),
              description: input.description.trim(),
              category: input.category,
              durationMinutes: Math.max(
                10,
                Number(input.durationMinutes) || 30
              ),
              standardPrice: Math.max(1, Number(input.standardPrice) || 15),
              vipPrice: Math.max(1, Number(input.vipPrice) || 12),
              popular: input.popular ?? s.popular,
              active: input.active ?? s.active,
              imageSrc: SERVICE_IMAGE_MAP[input.category],
              bookingCategory: BOOKING_CATEGORY_MAP[input.category],
            }
          : s
      ),
      lastUpdatedIso: new Date().toISOString(),
    };
  }

  const newService: CatalogServiceRecord = {
    id: `srv-${Date.now()}`,
    name: cleanName,
    shortName: input.shortName.trim() || cleanName.slice(0, 14),
    description: input.description.trim(),
    category: input.category,
    durationMinutes: Math.max(10, Number(input.durationMinutes) || 30),
    standardPrice: Math.max(1, Number(input.standardPrice) || 20),
    vipPrice: Math.max(1, Number(input.vipPrice) || 16),
    popular: Boolean(input.popular),
    imageSrc: SERVICE_IMAGE_MAP[input.category],
    active: input.active ?? true,
    bookingCategory: BOOKING_CATEGORY_MAP[input.category],
  };

  return {
    ...state,
    services: [newService, ...state.services],
    lastUpdatedIso: new Date().toISOString(),
  };
}

export function deleteServiceInState(
  state: NextCutDatabaseState,
  serviceId: string
): NextCutDatabaseState {
  return {
    ...state,
    services: state.services.filter((s) => s.id !== serviceId),
    lastUpdatedIso: new Date().toISOString(),
  };
}

export function upsertCouponInState(
  state: NextCutDatabaseState,
  input: UpsertCouponInput
): NextCutDatabaseState {
  const normalizedCode = input.code.trim().toUpperCase().replace(/\s+/g, '');
  if (!normalizedCode) return state;
  const existing = state.coupons.find(
    (c) => c.id === input.id || c.code.toUpperCase() === normalizedCode
  );
  if (existing) {
    return {
      ...state,
      coupons: state.coupons.map((c) =>
        c.id === existing.id
          ? {
              ...c,
              code: normalizedCode,
              type: input.type,
              value: Math.max(1, Number(input.value) || 5),
              label: input.label.trim() || `${normalizedCode} Ativo`,
              expiresAtLabel: input.expiresAtLabel || c.expiresAtLabel,
            }
          : c
      ),
      lastUpdatedIso: new Date().toISOString(),
    };
  }

  const newCoupon: CouponRecord = {
    id: `coup-${Date.now()}`,
    code: normalizedCode,
    type: input.type,
    value: Math.max(1, Number(input.value) || 5),
    label: input.label.trim() || `Cupom ${normalizedCode}`,
    active: true,
    usageCount: 0,
    expiresAtLabel: input.expiresAtLabel || '31/12/2026',
  };

  return {
    ...state,
    coupons: [newCoupon, ...state.coupons],
    lastUpdatedIso: new Date().toISOString(),
  };
}

export function deleteCouponInState(
  state: NextCutDatabaseState,
  couponId: string
): NextCutDatabaseState {
  return {
    ...state,
    coupons: state.coupons.filter((c) => c.id !== couponId),
    lastUpdatedIso: new Date().toISOString(),
  };
}

export function upsertClientInState(
  state: NextCutDatabaseState,
  input: UpsertClientInput
): NextCutDatabaseState {
  const existing = input.id
    ? state.clients.find((c) => c.id === input.id)
    : undefined;
  if (existing) {
    const resolvedPoints =
      typeof input.points === 'number' ? Math.max(0, input.points) : existing.points;
    return {
      ...state,
      clients: state.clients.map((c) =>
        c.id === existing.id
          ? {
              ...c,
              name: input.name.trim(),
              email: input.email.trim(),
              phone: input.phone.trim(),
              neighborhood: input.neighborhood.trim() || c.neighborhood,
              memberLevel: input.memberLevel,
              points: resolvedPoints,
              notes: input.notes?.trim(),
            }
          : c
      ),
      lastUpdatedIso: new Date().toISOString(),
    };
  }

  const initialPoints =
    typeof input.points === 'number' ? Math.max(0, input.points) : 0;

  const newClient: ClientCustomerRecord = {
    id: `cli-${Date.now()}`,
    name: input.name.trim(),
    email: input.email.trim(),
    phone: input.phone.trim(),
    neighborhood: input.neighborhood.trim() || state.shop.cityState,
    memberLevel: input.memberLevel || resolveMemberTierByPoints(initialPoints),
    points: initialPoints,
    totalVisits: 0,
    noShowCount: 0,
    totalSpent: 0,
    lastVisitLabel: 'Novo cadastro',
    notes: input.notes?.trim(),
  };

  return {
    ...state,
    clients: [newClient, ...state.clients],
    lastUpdatedIso: new Date().toISOString(),
  };
}

export function deleteClientInState(
  state: NextCutDatabaseState,
  clientId: string
): NextCutDatabaseState {
  return {
    ...state,
    clients: state.clients.filter((c) => c.id !== clientId),
    lastUpdatedIso: new Date().toISOString(),
  };
}

export function upsertBarberInState(
  state: NextCutDatabaseState,
  input: UpsertBarberInput
): NextCutDatabaseState {
  const cleanName = input.name.trim();
  if (!cleanName) return state;

  const parts = cleanName.split(/\s+/);
  const shortName =
    parts.length >= 2 ? `${parts[0][0]}. ${parts[parts.length - 1]}` : cleanName;
  const existing = input.id
    ? state.barbers.find((b) => b.id === input.id)
    : undefined;

  const cleanTags =
    input.tags && input.tags.length > 0
      ? input.tags.map((t) => t.trim()).filter(Boolean)
      : [input.specialty.trim() || 'Corte & Barba'];

  if (existing) {
    return {
      ...state,
      barbers: state.barbers.map((b) =>
        b.id === existing.id
          ? {
              ...b,
              name: cleanName,
              shortName,
              shopName: input.shopName.trim() || state.shop.name,
              specialty: input.specialty.trim() || b.specialty,
              category: input.category,
              neighborhood: input.neighborhood.trim() || state.shop.cityState,
              bio: input.bio?.trim() ?? b.bio,
              experienceYears: Math.max(
                0,
                Number(input.experienceYears ?? b.experienceYears)
              ),
              workingHoursLabel:
                input.workingHoursLabel?.trim() || b.workingHoursLabel,
              instagramHandle:
                input.instagramHandle?.trim() ?? b.instagramHandle,
              avatarSrc: input.avatarSrc?.trim() || b.avatarSrc,
              tags: cleanTags,
              commissionPercent: Math.min(
                90,
                Math.max(10, Number(input.commissionPercent) || 50)
              ),
              startingPrice: Math.max(5, Number(input.startingPrice) || 20),
              nextAvailableSlot:
                input.nextAvailableSlot.trim() || b.nextAvailableSlot,
              status: input.status,
              availableNow: input.status === 'available',
            }
          : b
      ),
      lastUpdatedIso: new Date().toISOString(),
    };
  }

  const newBarber: BarberMemberRecord = {
    id: `prof-${Date.now()}`,
    name: cleanName,
    shortName,
    shopName: input.shopName.trim() || state.shop.name,
    specialty: input.specialty.trim() || 'Corte & Barba',
    category: input.category,
    neighborhood: input.neighborhood.trim() || state.shop.cityState,
    address: state.shop.address,
    coordinates: state.shop.coordinates,
    rating: 5.0,
    reviewCount: 0,
    attendanceRate: 100,
    startingPrice: Math.max(5, Number(input.startingPrice) || 20),
    nextAvailableSlot: input.nextAvailableSlot.trim() || 'Hoje · 14:00',
    avatarSrc:
      input.avatarSrc?.trim() || '/assets/aistudio/homem1_4557f882.png',
    avatarBg: '#DCE8FA',
    bio:
      input.bio?.trim() ||
      'Barbeiro especialista focado em precisão, estilo personalizado e atendimento pontual.',
    experienceYears: Math.max(0, Number(input.experienceYears ?? 3)),
    workingHoursLabel:
      input.workingHoursLabel?.trim() || state.shop.openHoursLabel,
    instagramHandle: input.instagramHandle?.trim() || undefined,
    tags: cleanTags,
    availableNow: input.status === 'available',
    commissionPercent: Math.min(
      90,
      Math.max(10, Number(input.commissionPercent) || 50)
    ),
    status: input.status,
    completedCutsMonth: 0,
  };

  return {
    ...state,
    barbers: [...state.barbers, newBarber],
    lastUpdatedIso: new Date().toISOString(),
  };
}

export function deleteBarberInState(
  state: NextCutDatabaseState,
  barberId: string
): NextCutDatabaseState {
  return {
    ...state,
    barbers: state.barbers.filter((b) => b.id !== barberId),
    lastUpdatedIso: new Date().toISOString(),
  };
}

export function deleteTransactionInState(
  state: NextCutDatabaseState,
  transactionId: string
): NextCutDatabaseState {
  return {
    ...state,
    transactions: state.transactions.filter((t) => t.id !== transactionId),
    lastUpdatedIso: new Date().toISOString(),
  };
}

export function toggleBlockedSlotInState(
  state: NextCutDatabaseState,
  time: string
): NextCutDatabaseState {
  const exists = state.blockedTimeSlots.includes(time);
  return {
    ...state,
    blockedTimeSlots: exists
      ? state.blockedTimeSlots.filter((t) => t !== time)
      : [...state.blockedTimeSlots, time],
    lastUpdatedIso: new Date().toISOString(),
  };
}

export function updateBarberStatusInState(
  state: NextCutDatabaseState,
  barberId: string,
  status: BarberShiftStatus
): NextCutDatabaseState {
  return {
    ...state,
    barbers: state.barbers.map((b) =>
      b.id === barberId
        ? { ...b, status, availableNow: status === 'available' }
        : b
    ),
    lastUpdatedIso: new Date().toISOString(),
  };
}

export function startBarberThreadInState(
  state: NextCutDatabaseState,
  barberId: string,
  bookingContextLabel?: string
): { state: NextCutDatabaseState; threadId: string } {
  const existing = state.chatThreads.find((t) => t.barberId === barberId);
  if (existing) {
    return { state, threadId: existing.id };
  }

  const barber = state.barbers.find((b) => b.id === barberId);
  if (!barber) {
    return { state, threadId: state.chatThreads[0]?.id || '' };
  }

  const newThreadId = `thread-${barber.id}`;
  const newThread: ChatThreadRecord = {
    id: newThreadId,
    barberId: barber.id,
    participantName: barber.name,
    shopName: barber.shopName,
    roleLabel: barber.specialty,
    avatarSrc: barber.avatarSrc,
    online: barber.availableNow,
    unreadCount: 0,
    bookingContextLabel: bookingContextLabel || `Atendimento · ${barber.workingHoursLabel}`,
    messages: [
      {
        id: `msg-welcome-${Date.now()}`,
        sender: 'shop',
        text: `Olá! Aqui é ${barber.name} (${barber.shopName}). Como posso ajudar no seu atendimento?`,
        timeLabel: 'Agora',
      },
    ],
  };

  return {
    state: {
      ...state,
      chatThreads: [newThread, ...state.chatThreads],
      lastUpdatedIso: new Date().toISOString(),
    },
    threadId: newThreadId,
  };
}

export function sendMessageInThreadInState(
  state: NextCutDatabaseState,
  threadId: string,
  text: string,
  sender: 'user' | 'shop' = 'user'
): NextCutDatabaseState {
  const trimmed = text.trim();
  if (!trimmed) return state;

  return {
    ...state,
    chatThreads: state.chatThreads.map((th) =>
      th.id === threadId
        ? {
            ...th,
            unreadCount: sender === 'user' ? 0 : th.unreadCount + 1,
            messages: [
              ...th.messages,
              {
                id: `msg-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
                sender,
                text: trimmed,
                timeLabel: 'Agora',
              },
            ],
          }
        : th
    ),
    lastUpdatedIso: new Date().toISOString(),
  };
}

export function clearNotificationsInState(
  state: NextCutDatabaseState
): NextCutDatabaseState {
  return {
    ...state,
    notifications: [],
    lastUpdatedIso: new Date().toISOString(),
  };
}
