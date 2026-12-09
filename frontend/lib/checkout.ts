export type CheckoutStep = 'book' | 'detail' | 'invoice';

export interface CheckoutServiceItem {
  id: string;
  name: string;
  shortName: string;
  price: number;
  description: string;
  imageSrc: string;
}

export interface TimeSlotOption {
  time: string;
  available: boolean;
}

export interface CouponDiscount {
  code: string;
  type: 'fixed' | 'percent';
  value: number;
  label: string;
}

export interface CheckoutSummary {
  subtotal: number;
  discount: number;
  total: number;
  appliedCoupon: CouponDiscount | null;
  items: CheckoutServiceItem[];
}

export const CHECKOUT_SERVICES: readonly CheckoutServiceItem[] = [
  {
    id: 'corte-social',
    name: 'Corte Social',
    shortName: 'Corte Social',
    price: 20,
    description: 'Corte tradicional alinhado na tesoura e acabamento',
    imageSrc: '/assets/aistudio/barber4_7c28c795.png',
  },
  {
    id: 'degrade',
    name: 'Corte Degradê',
    shortName: 'Degrade',
    price: 20,
    description: 'Corte na tesoura + Degrade',
    imageSrc: '/assets/aistudio/barber1_d11200ba.png',
  },
  {
    id: 'barba',
    name: 'Barba',
    shortName: 'Barba',
    price: 10,
    description: 'Alinhamento da barba',
    imageSrc: '/assets/aistudio/barber2_c26ef8c6.png',
  },
  {
    id: 'coloracao',
    name: 'Coloração/Luzes',
    shortName: 'Coloração/Luzes',
    price: 30,
    description: 'Luzes ou tintura capilar com proteção dos fios',
    imageSrc: '/assets/aistudio/barber3_83e461f0.png',
  },
] as const;

export const DEFAULT_TIME_SLOTS: readonly TimeSlotOption[] = [
  { time: '08:00', available: true },
  { time: '08:30', available: true },
  { time: '09:00', available: false },
  { time: '09:30', available: true },
  { time: '10:00', available: true },
  { time: '10:30', available: true },
  { time: '11:30', available: true },
  { time: '13:00', available: true },
  { time: '15:30', available: true },
  { time: '16:00', available: false },
  { time: '17:00', available: true },
  { time: '17:30', available: true },
] as const;

export const VALID_COUPONS: readonly CouponDiscount[] = [
  {
    code: 'DISC20PERCEN',
    type: 'fixed',
    value: 5,
    label: 'Desconto Promocional Protótipo (-$5)',
  },
  {
    code: 'NEXTCUT10',
    type: 'fixed',
    value: 10,
    label: 'Cupom Especial NextCut (-$10)',
  },
  {
    code: 'CLIENTEVIP',
    type: 'percent',
    value: 20,
    label: 'Clube VIP 20% OFF',
  },
] as const;

export interface ShopInfo {
  name: string;
  address: string;
  rating: number;
  reviewCount: number;
  imageSrc: string;
  categoryLabel: string;
}

export const DEFAULT_SHOP_INFO: ShopInfo = {
  name: 'Barbearia o Chefão',
  address: 'Av Santos Dummont Aldeota',
  rating: 5.0,
  reviewCount: 24,
  imageSrc: '/assets/aistudio/barber1_d11200ba.png',
  categoryLabel: 'Basic haircut , Message',
};

export function validateAndApplyCoupon(
  code: string,
  subtotal: number
): CouponDiscount | null {
  const normalized = code.trim().toUpperCase();
  if (!normalized) return null;
  const match = VALID_COUPONS.find((c) => c.code === normalized);
  if (!match) return null;
  return match;
}

export function calculateCheckoutSummary(
  selectedIds: string[],
  couponCode = ''
): CheckoutSummary {
  const items = CHECKOUT_SERVICES.filter((s) => selectedIds.includes(s.id));
  const subtotal = items.reduce((acc, curr) => acc + curr.price, 0);

  const appliedCoupon = validateAndApplyCoupon(couponCode, subtotal);
  let discount = 0;
  if (appliedCoupon) {
    if (appliedCoupon.type === 'fixed') {
      discount = Math.min(subtotal, appliedCoupon.value);
    } else {
      discount = Math.round((subtotal * appliedCoupon.value) / 100);
    }
  }

  const total = Math.max(0, subtotal - discount);

  return {
    subtotal,
    discount,
    total,
    appliedCoupon,
    items,
  };
}

export interface CalendarDayInfo {
  day: number;
  formatted: string;
  isCurrentMonth: boolean;
  dateKey: string;
}

export function generateCalendarDays(year = 2026, monthIndex = 9): CalendarDayInfo[] {
  // monthIndex 9 = October (0-indexed)
  const firstDay = new Date(year, monthIndex, 1);
  const startDayOfWeek = firstDay.getDay(); // 0 is Sunday
  const daysInMonth = new Date(year, monthIndex + 1, 0).getDate(); // 31 days in Oct
  const daysInPrevMonth = new Date(year, monthIndex, 0).getDate();

  const days: CalendarDayInfo[] = [];

  // Previous month trailing days
  for (let i = startDayOfWeek - 1; i >= 0; i--) {
    const d = daysInPrevMonth - i;
    days.push({
      day: d,
      formatted: String(d).padStart(2, '0'),
      isCurrentMonth: false,
      dateKey: `${year}-${String(monthIndex).padStart(2, '0')}-${String(d).padStart(2, '0')}`,
    });
  }

  // Current month days
  for (let d = 1; d <= daysInMonth; d++) {
    days.push({
      day: d,
      formatted: String(d).padStart(2, '0'),
      isCurrentMonth: true,
      dateKey: `${year}-${String(monthIndex + 1).padStart(2, '0')}-${String(d).padStart(2, '0')}`,
    });
  }

  // Next month leading days to complete full weeks (up to 35 days)
  let nextMonthDay = 1;
  while (days.length % 7 !== 0 || days.length < 35) {
    days.push({
      day: nextMonthDay,
      formatted: String(nextMonthDay).padStart(2, '0'),
      isCurrentMonth: false,
      dateKey: `${year}-${String(monthIndex + 2).padStart(2, '0')}-${String(nextMonthDay).padStart(2, '0')}`,
    });
    nextMonthDay++;
  }

  return days;
}

export function formatAppointmentDateLabel(
  day: number,
  time: string,
  monthName = 'Outubro',
  year = 2026
): string {
  const weekdayNames = [
    'Domingo',
    'Segunda-feira',
    'Terça-feira',
    'Quarta-feira',
    'Quinta-feira',
    'Sexta-feira',
    'Sábado',
  ];
  const dateObj = new Date(year, 9, day);
  const weekday = weekdayNames[dateObj.getDay()] || 'Quinta-feira';
  const cleanWeekday = weekday.replace('-feira', '');
  return `${cleanWeekday}, ${day} de ${monthName}, ${time}`;
}
