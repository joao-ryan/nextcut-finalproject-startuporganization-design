export type AppTab =
  | 'home'
  | 'details'
  | 'appointments'
  | 'messages'
  | 'account';

export type AppointmentStatus = 'waiting' | 'scheduled' | 'canceled';

export type ServiceCategoryId =
  | 'all'
  | 'cortes'
  | 'tinturas'
  | 'lavagem'
  | 'mais';

export interface BarberBannerSlide {
  id: string;
  imageSrc: string;
  imageAlt: string;
  caption: string;
}

export interface PromoBannerItem {
  id: string;
  badge: string;
  title: string;
  highlight: string;
  description: string;
  theme: 'blue' | 'amber' | 'navy';
  imageSrc: string;
}

export interface Specialist {
  id: string;
  shortName: string;
  fullName: string;
  role: string;
  avatarSrc: string;
  avatarBg: string;
  rating: string;
}

export interface ServiceOption {
  id: string;
  name: string;
  duration: string;
  price: string;
  category: Exclude<ServiceCategoryId, 'all'>;
}

export interface AppointmentItem {
  id: string;
  title: string;
  clientName: string;
  address: string;
  servicesLabel: string;
  dateLabel: string;
  timeLabel: string;
  status: AppointmentStatus;
  reminderEnabled: boolean;
  imageSrc: string;
  specialistName: string;
  category: Exclude<ServiceCategoryId, 'all'>;
}

export const BARBER_BANNER_SLIDES: readonly BarberBannerSlide[] = [
  {
    id: 'barber-1',
    imageSrc: '/assets/aistudio/barber1_d11200ba.png',
    imageAlt: 'Barbeiro finalizando acabamento de barba com máquina profissional',
    caption: 'Acabamento de Barba & Contorno',
  },
  {
    id: 'barber-2',
    imageSrc: '/assets/aistudio/barber2_c26ef8c6.png',
    imageAlt: 'Barbeiro realizando barbear clássico com navalha e toalha quente',
    caption: 'Barba Clássica na Navalha',
  },
  {
    id: 'barber-3',
    imageSrc: '/assets/aistudio/barber3_83e461f0.png',
    imageAlt: 'Barbeiro executando corte degradê na tesoura e pente',
    caption: 'Corte Degradê na Tesoura',
  },
  {
    id: 'barber-4',
    imageSrc: '/assets/aistudio/barber4_7c28c795.png',
    imageAlt: 'Especialista analisando visagismo e corte masculino',
    caption: 'Visagismo & Estilo Masculino',
  },
  {
    id: 'barber-5',
    imageSrc: '/assets/aistudio/barber5_9c9f52de.png',
    imageAlt: 'Ambiente completo da barbearia NextCut durante atendimento',
    caption: 'Estrutura Premium Aldeota',
  },
] as const;

export const PROMO_BANNERS: readonly PromoBannerItem[] = [
  {
    id: 'promo-1',
    badge: '50% OFF',
    title: 'Promoção Especial',
    highlight: '30%',
    description:
      'Use pontos acumulativos para ter Acesso a promoções dos nossos serviços',
    theme: 'blue',
    imageSrc: '/assets/aistudio/barber1_d11200ba.png',
  },
  {
    id: 'promo-2',
    badge: 'COMBO VIP',
    title: 'Terça do Degradê',
    highlight: '25%',
    description:
      'Garanta corte degradê + barba alinhada com desconto exclusivo no app',
    theme: 'amber',
    imageSrc: '/assets/aistudio/barber3_83e461f0.png',
  },
  {
    id: 'promo-3',
    badge: 'CLUBE NEXTCUT',
    title: 'Plano Mensal',
    highlight: '4x',
    description:
      'Cortes ilimitados e hidratação capilar agendados em segundos',
    theme: 'navy',
    imageSrc: '/assets/aistudio/barber5_9c9f52de.png',
  },
] as const;

export const SPECIALISTS: readonly Specialist[] = [
  {
    id: 'spec-walker',
    shortName: 'A. Walker',
    fullName: 'André Walker',
    role: 'Mestre em Degradê',
    avatarSrc: '/assets/aistudio/homem1_4557f882.png',
    avatarBg: '#DCE6DF',
    rating: '4.9',
  },
  {
    id: 'spec-patel',
    shortName: 'N. Patel',
    fullName: 'Nathan Patel',
    role: 'Barba & Navalha',
    avatarSrc: '/assets/aistudio/homem2_b16977f3.png',
    avatarBg: '#D8F1E5',
    rating: '4.8',
  },
  {
    id: 'spec-cruz',
    shortName: 'B. Cruz',
    fullName: 'Bruno Cruz',
    role: 'Visagismo & Tintura',
    avatarSrc: '/assets/aistudio/homem3_5f1ea4b5.png',
    avatarBg: '#DCE8FA',
    rating: '4.9',
  },
  {
    id: 'spec-silva',
    shortName: 'R. Silva',
    fullName: 'Rafael Silva',
    role: 'Botox & Hidratação',
    avatarSrc: '/assets/aistudio/barber4_7c28c795.png',
    avatarBg: '#E6E9EF',
    rating: '4.7',
  },
] as const;

export const SERVICE_OPTIONS: readonly ServiceOption[] = [
  {
    id: 'srv-degrade',
    name: 'Corte Degradê - Clássico',
    duration: '45 min',
    price: 'R$ 55,00',
    category: 'cortes',
  },
  {
    id: 'srv-combo',
    name: 'Corte Degradê + Barba',
    duration: '60 min',
    price: 'R$ 85,00',
    category: 'cortes',
  },
  {
    id: 'srv-tintura',
    name: 'Camuflagem & Tintura',
    duration: '40 min',
    price: 'R$ 65,00',
    category: 'tinturas',
  },
  {
    id: 'srv-lavagem',
    name: 'Lavagem, Hidratação e Botox',
    duration: '35 min',
    price: 'R$ 70,00',
    category: 'lavagem',
  },
  {
    id: 'srv-kit',
    name: 'Combo Produtos + Acabamento',
    duration: '30 min',
    price: 'R$ 95,00',
    category: 'mais',
  },
] as const;

export const AVAILABLE_TIME_SLOTS: readonly string[] = [
  '09:00',
  '10:00',
  '11:30',
  '14:00',
  '15:30',
  '17:00',
  '18:30',
] as const;

export const INITIAL_APPOINTMENTS: AppointmentItem[] = [
  {
    id: 'apt-1',
    title: 'Corte Degradê + Barba',
    clientName: 'João Ryan',
    address: 'Fortaleza - CE, Aldeota Av Santos Dummont N 345',
    servicesLabel: 'Corte Degradê, Barba na Navalha, Acabamento',
    dateLabel: '23 de Outubro, 2026',
    timeLabel: '10:00',
    status: 'scheduled',
    reminderEnabled: true,
    imageSrc: '/assets/aistudio/barber1_d11200ba.png',
    specialistName: 'A. Walker',
    category: 'cortes',
  },
  {
    id: 'apt-2',
    title: 'Corte Social & Hidratação',
    clientName: 'João Ryan',
    address: 'Av Santos Dummont, Aldeota Fortaleza',
    servicesLabel: 'Corte Social, Hidratação e Botox Capilar',
    dateLabel: '23 de Outubro, 2026',
    timeLabel: '14:00',
    status: 'scheduled',
    reminderEnabled: true,
    imageSrc: '/assets/aistudio/barber3_83e461f0.png',
    specialistName: 'N. Patel',
    category: 'lavagem',
  },
  {
    id: 'apt-3',
    title: 'Camuflagem de Barba',
    clientName: 'João Ryan',
    address: 'Av Santos Dummont, Aldeota Fortaleza',
    servicesLabel: 'Tintura de Barba, Toalha Quente',
    dateLabel: '26 de Outubro, 2026',
    timeLabel: '16:00',
    status: 'waiting',
    reminderEnabled: false,
    imageSrc: '/assets/aistudio/barber2_c26ef8c6.png',
    specialistName: 'B. Cruz',
    category: 'tinturas',
  },
  {
    id: 'apt-4',
    title: 'Corte Executivo',
    clientName: 'João Ryan',
    address: 'Av Santos Dummont, Aldeota Fortaleza',
    servicesLabel: 'Corte na Tesoura, Finalização Matte',
    dateLabel: '15 de Outubro, 2026',
    timeLabel: '11:30',
    status: 'canceled',
    reminderEnabled: false,
    imageSrc: '/assets/aistudio/barber5_9c9f52de.png',
    specialistName: 'R. Silva',
    category: 'cortes',
  },
];

export function cycleCarouselIndex(
  current: number,
  length: number,
  delta: number
): number {
  if (length <= 0) return 0;
  return (((current + delta) % length) + length) % length;
}

export function filterAppointmentsByStatus(
  items: readonly AppointmentItem[],
  status: AppointmentStatus,
  searchQuery = ''
): AppointmentItem[] {
  const q = searchQuery.trim().toLowerCase();
  return items.filter((item) => {
    if (item.status !== status) return false;
    if (!q) return true;
    return (
      item.title.toLowerCase().includes(q) ||
      item.servicesLabel.toLowerCase().includes(q) ||
      item.address.toLowerCase().includes(q) ||
      item.specialistName.toLowerCase().includes(q) ||
      item.clientName.toLowerCase().includes(q)
    );
  });
}

export function filterHomeAppointments(
  items: readonly AppointmentItem[],
  category: ServiceCategoryId,
  searchQuery = ''
): AppointmentItem[] {
  const q = searchQuery.trim().toLowerCase();
  return items.filter((item) => {
    if (item.status === 'canceled') return false;
    if (category !== 'all' && item.category !== category) return false;
    if (!q) return true;
    return (
      item.title.toLowerCase().includes(q) ||
      item.servicesLabel.toLowerCase().includes(q) ||
      item.address.toLowerCase().includes(q) ||
      item.specialistName.toLowerCase().includes(q)
    );
  });
}

export function toggleAppointmentReminder(
  items: readonly AppointmentItem[],
  id: string
): AppointmentItem[] {
  return items.map((item) =>
    item.id === id
      ? { ...item, reminderEnabled: !item.reminderEnabled }
      : item
  );
}

export function updateAppointmentStatus(
  items: readonly AppointmentItem[],
  id: string,
  nextStatus: AppointmentStatus
): AppointmentItem[] {
  return items.map((item) =>
    item.id === id ? { ...item, status: nextStatus } : item
  );
}

export interface CreateAppointmentInput {
  serviceName: string;
  specialistName: string;
  dateLabel: string;
  timeLabel: string;
  category: Exclude<ServiceCategoryId, 'all'>;
  imageSrc: string;
}

export function createAppointment(
  items: readonly AppointmentItem[],
  input: CreateAppointmentInput
): AppointmentItem[] {
  const nextItem: AppointmentItem = {
    id: `apt-${Date.now()}`,
    title: input.serviceName,
    clientName: 'João Ryan',
    address: 'Fortaleza - CE, Aldeota Av Santos Dummont N 345',
    servicesLabel: `${input.serviceName} · Especialista ${input.specialistName}`,
    dateLabel: input.dateLabel,
    timeLabel: input.timeLabel,
    status: 'scheduled',
    reminderEnabled: true,
    imageSrc: input.imageSrc,
    specialistName: input.specialistName,
    category: input.category,
  };
  return [nextItem, ...items];
}
