export type ReservationStage =
  | 'reservado'
  | 'aguardo'
  | 'processo'
  | 'finalizado';

export type AttendanceStatus =
  | 'presente'
  | 'em_andamento'
  | 'agendado'
  | 'falta'
  | 'cancelado';

export interface ReservationServiceLine {
  id: string;
  name: string;
  description: string;
  price: number;
  imageSrc: string;
}

export interface ReservationItem {
  id: string;
  shopName: string;
  title: string;
  address: string;
  coordinates: { lat: number; lng: number };
  rating: number;
  reviewCount: number;
  dateTimeLabel: string;
  durationMinutes: number;
  stage: ReservationStage;
  attendance: AttendanceStatus;
  services: ReservationServiceLine[];
  discount: number;
  total: number;
  paymentMethod: string;
  specialistName: string;
  specialistRole: string;
  specialistAvatarSrc: string;
  imageSrc: string;
  userReview?: {
    rating: number;
    tags: string[];
    comment: string;
    submittedAt: string;
  };
}

export interface PricingServiceRow {
  id: string;
  name: string;
  description: string;
  category: 'cortes' | 'barba' | 'colorimetria' | 'tratamentos';
  durationMinutes: number;
  standardPrice: number;
  vipPrice: number;
  popular?: boolean;
}

export interface BarberProfile {
  id: string;
  name: string;
  shopName: string;
  specialty: string;
  category: 'cortes' | 'barba' | 'colorimetria' | 'tratamentos';
  neighborhood: string;
  address: string;
  coordinates: { lat: number; lng: number };
  rating: number;
  reviewCount: number;
  attendanceRate: number;
  startingPrice: number;
  nextAvailableSlot: string;
  avatarSrc: string;
  tags: string[];
  availableNow: boolean;
}

export const DEFAULT_USER_ORIGIN = {
  lat: -3.7438,
  lng: -38.5268,
  label: 'Sua localização · Centro / Aldeota, Fortaleza',
};

export const STAGE_ORDER: readonly ReservationStage[] = [
  'reservado',
  'aguardo',
  'processo',
  'finalizado',
] as const;

export const STAGE_METADATA: Record<
  ReservationStage,
  {
    label: string;
    headline: string;
    sublabel: string;
    isInProgress: boolean;
    isFinished: boolean;
  }
> = {
  reservado: {
    label: 'Reservado',
    headline: 'Horário reservado e confirmado',
    sublabel: 'Aguardando o início do seu atendimento na barbearia.',
    isInProgress: false,
    isFinished: false,
  },
  aguardo: {
    label: 'Aguardo',
    headline: 'Check-in realizado · Em espera',
    sublabel: 'Presença confirmada. Sua cadeira está sendo preparada.',
    isInProgress: false,
    isFinished: false,
  },
  processo: {
    label: 'Processo',
    headline: 'Corte em andamento agora',
    sublabel: 'Seu barbeiro está realizando o atendimento selecionado.',
    isInProgress: true,
    isFinished: false,
  },
  finalizado: {
    label: 'Finalizado',
    headline: 'Serviço Finalizado',
    sublabel:
      'Seu corte foi concluído com sucesso. Compartilhe sua experiência avaliando a barbearia e o profissional.',
    isInProgress: false,
    isFinished: true,
  },
};

export const FEEDBACK_TAGS: readonly string[] = [
  'Maravilhoso',
  'Ótimo Serviço',
  'Satisfeito',
  'Confortável',
  'Recomendo',
  'Aceitável',
  'Resultados Perfeitos',
  'Expectativa Atendida',
] as const;

export const INITIAL_ACTIVE_RESERVATION: ReservationItem = {
  id: 'res-active-1',
  shopName: 'Barbearia o Chefão',
  title: 'Barbearia o Chefão – Corte Degradê + Barba',
  address: 'Av Santos Dummont Aldeota',
  coordinates: { lat: -3.7351, lng: -38.5015 },
  rating: 5.0,
  reviewCount: 24,
  dateTimeLabel: 'Ter, 23 de Out - 10:50',
  durationMinutes: 50,
  stage: 'reservado',
  attendance: 'agendado',
  services: [
    {
      id: 'srv-degrade',
      name: 'Corte Degradê',
      description: 'Corte degradê + Texturização',
      price: 20,
      imageSrc: '/assets/aistudio/barber1_d11200ba.png',
    },
    {
      id: 'srv-barba',
      name: 'Barba',
      description: 'Alinhamento de barba',
      price: 10,
      imageSrc: '/assets/aistudio/barber2_c26ef8c6.png',
    },
  ],
  discount: 5,
  total: 25,
  paymentMethod: 'PIX Confirmado · #NC-8421',
  specialistName: 'Marcos Vinicius',
  specialistRole: 'Especialista Haircut',
  specialistAvatarSrc: '/assets/aistudio/homem1_4557f882.png',
  imageSrc: '/assets/aistudio/barber1_d11200ba.png',
};

export const INITIAL_RESERVATION_HISTORY: ReservationItem[] = [
  {
    id: 'hist-1',
    shopName: 'Barbearia o Chefão',
    title: 'Barbearia o Chefão – Corte Degradê + Barba',
    address: 'Av Santos Dummont Aldeota',
    coordinates: { lat: -3.7351, lng: -38.5015 },
    rating: 4.5,
    reviewCount: 24,
    dateTimeLabel: 'Ter, 13 de Out - 10:50 AM',
    durationMinutes: 50,
    stage: 'finalizado',
    attendance: 'presente',
    services: [
      {
        id: 'srv-degrade',
        name: 'Corte Degradê',
        description: 'Corte degradê + Texturização',
        price: 20,
        imageSrc: '/assets/aistudio/barber1_d11200ba.png',
      },
      {
        id: 'srv-barba',
        name: 'Barba',
        description: 'Alinhamento de Barba',
        price: 10,
        imageSrc: '/assets/aistudio/barber2_c26ef8c6.png',
      },
    ],
    discount: 5,
    total: 25,
    paymentMethod: 'Cartão Mastercard •••• 4821',
    specialistName: 'Marcos Vinicius',
    specialistRole: 'Especialista',
    specialistAvatarSrc: '/assets/aistudio/homem1_4557f882.png',
    imageSrc: '/assets/aistudio/barber1_d11200ba.png',
  },
  {
    id: 'hist-2',
    shopName: 'Barbearia o Chefão',
    title: 'Barbearia o Chefão – Corte Degradê + Luzes',
    address: 'Av Santos Dummont Aldeota',
    coordinates: { lat: -3.7351, lng: -38.5015 },
    rating: 5.0,
    reviewCount: 24,
    dateTimeLabel: 'Sex, 02 de Out - 15:30 PM',
    durationMinutes: 75,
    stage: 'finalizado',
    attendance: 'presente',
    services: [
      {
        id: 'srv-degrade',
        name: 'Corte Degradê',
        description: 'Acabamento navalhado premium',
        price: 20,
        imageSrc: '/assets/aistudio/barber3_83e461f0.png',
      },
      {
        id: 'srv-luzes',
        name: 'Coloração & Luzes',
        description: 'Reflexo alinhado com matizador',
        price: 30,
        imageSrc: '/assets/aistudio/barber4_7c28c795.png',
      },
    ],
    discount: 5,
    total: 45,
    paymentMethod: 'PIX Instantâneo · #NC-7903',
    specialistName: 'Bruno Cruz',
    specialistRole: 'Especialista em Colorimetria',
    specialistAvatarSrc: '/assets/aistudio/homem3_5f1ea4b5.png',
    imageSrc: '/assets/aistudio/barber3_83e461f0.png',
  },
  {
    id: 'hist-3',
    shopName: 'Barbearia o Chefão',
    title: 'Barbearia o Chefão – Barba e Hidratação',
    address: 'Av Santos Dummont Aldeota',
    coordinates: { lat: -3.7351, lng: -38.5015 },
    rating: 4.5,
    reviewCount: 24,
    dateTimeLabel: 'Seg, 21 de Set - 11:00 AM',
    durationMinutes: 40,
    stage: 'finalizado',
    attendance: 'presente',
    services: [
      {
        id: 'srv-barba',
        name: 'Barba Terapêutica',
        description: 'Toalha quente e óleo essencial',
        price: 15,
        imageSrc: '/assets/aistudio/barber2_c26ef8c6.png',
      },
      {
        id: 'srv-hidratacao',
        name: 'Hidratação Capilar',
        description: 'Reconstrução rápida dos fios',
        price: 15,
        imageSrc: '/assets/aistudio/barber5_9c9f52de.png',
      },
    ],
    discount: 0,
    total: 30,
    paymentMethod: 'Cartão Visa •••• 9104',
    specialistName: 'Nathan Patel',
    specialistRole: 'Especialista em Barba',
    specialistAvatarSrc: '/assets/aistudio/homem2_b16977f3.png',
    imageSrc: '/assets/aistudio/barber2_c26ef8c6.png',
  },
  {
    id: 'hist-4',
    shopName: 'Barbearia o Chefão',
    title: 'Barbearia o Chefão – Corte Social',
    address: 'Av Santos Dummont Aldeota',
    coordinates: { lat: -3.7351, lng: -38.5015 },
    rating: 4.5,
    reviewCount: 24,
    dateTimeLabel: 'Qua, 09 de Set - 09:30 AM',
    durationMinutes: 35,
    stage: 'finalizado',
    attendance: 'presente',
    services: [
      {
        id: 'srv-social',
        name: 'Corte Social Executivo',
        description: 'Tesoura, pente corrido e finalização matte',
        price: 20,
        imageSrc: '/assets/aistudio/barber4_7c28c795.png',
      },
    ],
    discount: 0,
    total: 20,
    paymentMethod: 'Dinheiro na Recepção',
    specialistName: 'André Walker',
    specialistRole: 'Master Barber',
    specialistAvatarSrc: '/assets/aistudio/homem1_4557f882.png',
    imageSrc: '/assets/aistudio/barber4_7c28c795.png',
  },
];

export const PRICING_TABLE_CATEGORIES: readonly {
  id: PricingServiceRow['category'];
  label: string;
}[] = [
  { id: 'cortes', label: 'Cortes & Estilo' },
  { id: 'barba', label: 'Barba & Navalha' },
  { id: 'colorimetria', label: 'Colorimetria & Luzes' },
  { id: 'tratamentos', label: 'Tratamentos & Combos' },
] as const;

export const PRICING_SERVICES: readonly PricingServiceRow[] = [
  {
    id: 'p-degrade',
    name: 'Corte Degradê Navalhado',
    description: 'Fade de precisão na zero/shaver com acabamento em navalha e lavagem',
    category: 'cortes',
    durationMinutes: 45,
    standardPrice: 20,
    vipPrice: 16,
    popular: true,
  },
  {
    id: 'p-social',
    name: 'Corte Social Executivo',
    description: 'Corte clássico na tesoura com visagismo e pomada finalizadora',
    category: 'cortes',
    durationMinutes: 35,
    standardPrice: 18,
    vipPrice: 14,
  },
  {
    id: 'p-infantil',
    name: 'Corte Infantil / Teen',
    description: 'Atendimento cuidadoso com estilização sob medida',
    category: 'cortes',
    durationMinutes: 30,
    standardPrice: 15,
    vipPrice: 12,
  },
  {
    id: 'p-barba-classica',
    name: 'Barba Terapia & Toalha Quente',
    description: 'Alinhamento geométrico, vapor de ozônio e balm hidratante',
    category: 'barba',
    durationMinutes: 30,
    standardPrice: 10,
    vipPrice: 8,
    popular: true,
  },
  {
    id: 'p-barba-desenhada',
    name: 'Acabamento Express & Sobrancelha',
    description: 'Contorno rápido de pezinho, costeletas e design na navalha',
    category: 'barba',
    durationMinutes: 20,
    standardPrice: 8,
    vipPrice: 6,
  },
  {
    id: 'p-luzes',
    name: 'Luzes Platinadas & Matização',
    description: 'Descoloração controlada com proteção pós-química dos fios',
    category: 'colorimetria',
    durationMinutes: 70,
    standardPrice: 30,
    vipPrice: 24,
    popular: true,
  },
  {
    id: 'p-camuflagem',
    name: 'Camuflagem de Fios Brancos',
    description: 'Tonalização natural de barba ou cabelo sem efeito artificial',
    category: 'colorimetria',
    durationMinutes: 35,
    standardPrice: 22,
    vipPrice: 17,
  },
  {
    id: 'p-combo-chefao',
    name: 'Combo o Chefão (Corte + Barba)',
    description: 'Corte Degradê completo + Barba com toalha quente e bebida cortesia',
    category: 'tratamentos',
    durationMinutes: 50,
    standardPrice: 25,
    vipPrice: 20,
    popular: true,
  },
  {
    id: 'p-botox',
    name: 'Botox Capilar & Hidratação Deep',
    description: 'Alinhamento térmico e nutrição profunda para fios secos',
    category: 'tratamentos',
    durationMinutes: 40,
    standardPrice: 28,
    vipPrice: 22,
  },
];

export const BARBER_PROFILES: readonly BarberProfile[] = [
  {
    id: 'prof-marcos',
    name: 'Marcos Vinicius',
    shopName: 'Barbearia o Chefão · Aldeota',
    specialty: 'Degradê & Visagismo',
    category: 'cortes',
    neighborhood: 'Aldeota',
    address: 'Av. Santos Dumont, 345 — Aldeota, Fortaleza',
    coordinates: { lat: -3.7351, lng: -38.5015 },
    rating: 5.0,
    reviewCount: 184,
    attendanceRate: 99,
    startingPrice: 20,
    nextAvailableSlot: 'Hoje · 14:30',
    avatarSrc: '/assets/aistudio/homem1_4557f882.png',
    tags: ['Degradê Navalhado', 'Corte Social', 'Presença 99%'],
    availableNow: true,
  },
  {
    id: 'prof-nathan',
    name: 'Nathan Patel',
    shopName: 'Barbearia o Chefão · Meireles',
    specialty: 'Barba & Toalha Quente',
    category: 'barba',
    neighborhood: 'Meireles',
    address: 'Av. Dom Luís, 880 — Meireles, Fortaleza',
    coordinates: { lat: -3.7324, lng: -38.4962 },
    rating: 4.9,
    reviewCount: 142,
    attendanceRate: 98,
    startingPrice: 10,
    nextAvailableSlot: 'Hoje · 15:00',
    avatarSrc: '/assets/aistudio/homem2_b16977f3.png',
    tags: ['Barba Terapia', 'Navalha Clássica', 'Ozônio'],
    availableNow: true,
  },
  {
    id: 'prof-bruno',
    name: 'Bruno Cruz',
    shopName: 'NextCut Studio · Cocó',
    specialty: 'Colorimetria & Luzes',
    category: 'colorimetria',
    neighborhood: 'Cocó',
    address: 'Rua Vilebaldo Aguiar, 1200 — Cocó, Fortaleza',
    coordinates: { lat: -3.7495, lng: -38.4811 },
    rating: 4.9,
    reviewCount: 118,
    attendanceRate: 97,
    startingPrice: 30,
    nextAvailableSlot: 'Hoje · 16:30',
    avatarSrc: '/assets/aistudio/homem3_5f1ea4b5.png',
    tags: ['Platinado', 'Camuflagem', 'Matização'],
    availableNow: false,
  },
  {
    id: 'prof-rafael',
    name: 'Rafael Silva',
    shopName: 'NextCut Prime · Maracanaú',
    specialty: 'Botox & Hidratação',
    category: 'tratamentos',
    neighborhood: 'Centro Maracanaú',
    address: 'Av. III, 412 — Jereissati, Maracanaú',
    coordinates: { lat: -3.8768, lng: -38.6256 },
    rating: 4.8,
    reviewCount: 96,
    attendanceRate: 98,
    startingPrice: 25,
    nextAvailableSlot: 'Amanhã · 09:30',
    avatarSrc: '/assets/aistudio/barber4_7c28c795.png',
    tags: ['Botox Capilar', 'Combo VIP', 'Spa Facial'],
    availableNow: true,
  },
];

export function advanceReservationStage(
  stage: ReservationStage
): ReservationStage {
  const index = STAGE_ORDER.indexOf(stage);
  if (index === -1 || index >= STAGE_ORDER.length - 1) {
    return 'finalizado';
  }
  return STAGE_ORDER[index + 1];
}

export function getStageAttendanceStatus(
  stage: ReservationStage
): AttendanceStatus {
  if (stage === 'aguardo' || stage === 'processo') return 'em_andamento';
  if (stage === 'finalizado') return 'presente';
  return 'agendado';
}

export function getStageStatusSummary(stage: ReservationStage): {
  badgeLabel: string;
  isCutDone: boolean;
  isCutInProgress: boolean;
} {
  if (stage === 'finalizado') {
    return {
      badgeLabel: 'Corte Concluído',
      isCutDone: true,
      isCutInProgress: false,
    };
  }
  if (stage === 'processo') {
    return {
      badgeLabel: 'Corte em Andamento',
      isCutDone: false,
      isCutInProgress: true,
    };
  }
  if (stage === 'aguardo') {
    return {
      badgeLabel: 'Aguardando na Barbearia',
      isCutDone: false,
      isCutInProgress: false,
    };
  }
  return {
    badgeLabel: 'Reservado · Confirmado',
    isCutDone: false,
    isCutInProgress: false,
  };
}

export function toggleFeedbackTag(
  selectedTags: readonly string[],
  tag: string
): string[] {
  if (selectedTags.includes(tag)) {
    return selectedTags.filter((item) => item !== tag);
  }
  return [...selectedTags, tag];
}

export function submitReservationReview(
  history: readonly ReservationItem[],
  reservationId: string,
  rating: number,
  tags: readonly string[],
  comment: string
): ReservationItem[] {
  const clampedRating = Math.min(5, Math.max(1, Number(rating.toFixed(1))));
  return history.map((item) => {
    if (item.id !== reservationId) return item;
    return {
      ...item,
      rating: clampedRating,
      userReview: {
        rating: clampedRating,
        tags: [...tags],
        comment: comment.trim(),
        submittedAt: 'Avaliado agora',
      },
    };
  });
}

export function filterPricingServices(
  services: readonly PricingServiceRow[],
  category: PricingServiceRow['category'] | 'all',
  query = ''
): PricingServiceRow[] {
  const q = query.trim().toLowerCase();
  return services.filter((srv) => {
    if (category !== 'all' && srv.category !== category) return false;
    if (!q) return true;
    return (
      srv.name.toLowerCase().includes(q) ||
      srv.description.toLowerCase().includes(q)
    );
  });
}

export function filterBarberProfiles<T extends BarberProfile>(
  profiles: readonly T[],
  query = '',
  category: BarberProfile['category'] | 'all' = 'all'
): T[] {
  const q = query.trim().toLowerCase();
  return profiles.filter((p) => {
    if (category !== 'all' && p.category !== category) return false;
    if (!q) return true;
    return (
      p.name.toLowerCase().includes(q) ||
      p.shopName.toLowerCase().includes(q) ||
      p.specialty.toLowerCase().includes(q) ||
      p.neighborhood.toLowerCase().includes(q) ||
      p.tags.some((t) => t.toLowerCase().includes(q))
    );
  });
}

export function calculateAttendanceSummary(history: readonly ReservationItem[]): {
  totalVisits: number;
  presentCount: number;
  missedOrCanceledCount: number;
  attendanceRatePercent: number;
  totalSpent: number;
} {
  const totalVisits = history.length;
  const presentCount = history.filter((h) => h.attendance === 'presente').length;
  const missedOrCanceledCount = history.filter(
    (h) => h.attendance === 'falta' || h.attendance === 'cancelado'
  ).length;
  const attendanceRatePercent =
    totalVisits > 0 ? Math.round((presentCount / totalVisits) * 100) : 100;
  const totalSpent = history
    .filter((h) => h.attendance === 'presente')
    .reduce((acc, item) => acc + item.total, 0);

  return {
    totalVisits,
    presentCount,
    missedOrCanceledCount,
    attendanceRatePercent,
    totalSpent,
  };
}
