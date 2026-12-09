import type {
  AppointmentItem,
  AppointmentStatus,
  ServiceCategoryId,
} from '@/lib/booking';
import type { CouponDiscount } from '@/lib/checkout';
import type { MemberTierId } from '@/lib/profile';
import type {
  AttendanceStatus,
  BarberProfile,
  PricingServiceRow,
  ReservationItem,
  ReservationStage,
} from '@/lib/reservations';

export type WorkspaceMode = 'client' | 'saas';

export type SaasSectionId =
  | 'overview'
  | 'schedule'
  | 'clients'
  | 'catalog'
  | 'team'
  | 'finance'
  | 'shop';

export type PaymentMethodId =
  | 'pix'
  | 'credit_card'
  | 'club_vip'
  | 'pay_at_shop';

export interface ShopSettings {
  id: string;
  name: string;
  tagline: string;
  address: string;
  cityState: string;
  phone: string;
  openHoursLabel: string;
  rating: number;
  reviewCount: number;
  coordinates: { lat: number; lng: number };
  heroImageSrc: string;
}

export interface ShopSettingsInput {
  name: string;
  tagline: string;
  address: string;
  cityState: string;
  phone: string;
  openHoursLabel: string;
  coordinates?: { lat: number; lng: number };
}

export interface CatalogServiceRecord extends PricingServiceRow {
  shortName: string;
  imageSrc: string;
  active: boolean;
  bookingCategory: Exclude<ServiceCategoryId, 'all'>;
}

export interface CouponRecord extends CouponDiscount {
  id: string;
  active: boolean;
  usageCount: number;
  expiresAtLabel: string;
}

export type BarberShiftStatus = 'available' | 'busy' | 'off';

export interface BarberMemberRecord extends BarberProfile {
  shortName: string;
  avatarBg: string;
  bio: string;
  experienceYears: number;
  workingHoursLabel: string;
  instagramHandle?: string;
  commissionPercent: number;
  status: BarberShiftStatus;
  completedCutsMonth: number;
}

export interface ClientCustomerRecord {
  id: string;
  name: string;
  email: string;
  phone: string;
  neighborhood: string;
  memberLevel: MemberTierId;
  points: number;
  totalVisits: number;
  noShowCount: number;
  totalSpent: number;
  lastVisitLabel: string;
  notes?: string;
}

export type TransactionStatus = 'paid' | 'pending' | 'refunded';

export interface TransactionRecord {
  id: string;
  reservationId: string;
  clientName: string;
  barberName: string;
  serviceSummary: string;
  method: PaymentMethodId;
  grossAmount: number;
  discountAmount: number;
  netAmount: number;
  commissionAmount: number;
  status: TransactionStatus;
  dateLabel: string;
  weekdayIndex: number; // 0 (Seg) .. 6 (Dom)
}

export interface NotificationRecord {
  id: string;
  title: string;
  message: string;
  timeLabel: string;
  read: boolean;
  targetTab: 'home' | 'details' | 'appointments' | 'messages' | 'account';
}

export interface ChatMessageRecord {
  id: string;
  sender: 'shop' | 'user';
  text: string;
  timeLabel: string;
}

export interface ChatThreadRecord {
  id: string;
  barberId?: string;
  participantName: string;
  shopName: string;
  roleLabel: string;
  avatarSrc: string;
  online: boolean;
  unreadCount: number;
  bookingContextLabel?: string;
  messages: ChatMessageRecord[];
}

export interface BookingDraftPreselection {
  serviceIds?: string[];
  specialistId?: string;
  step?: 'book' | 'detail' | 'invoice';
}

export interface NextCutDatabaseState {
  version: number;
  shop: ShopSettings;
  services: CatalogServiceRecord[];
  coupons: CouponRecord[];
  barbers: BarberMemberRecord[];
  clients: ClientCustomerRecord[];
  blockedTimeSlots: string[];
  activeReservation: ReservationItem | null;
  reservationsHistory: ReservationItem[];
  appointments: AppointmentItem[];
  transactions: TransactionRecord[];
  notifications: NotificationRecord[];
  chatThreads: ChatThreadRecord[];
  lastUpdatedIso: string;
}

export interface CreateUnifiedBookingInput {
  clientName: string;
  clientEmail?: string;
  serviceIds: string[];
  barberId: string;
  dateLabel: string;
  shortDateTimeLabel: string;
  timeLabel: string;
  couponCode?: string;
  paymentMethod: PaymentMethodId;
  source: 'client_app' | 'saas_counter';
}

export interface UpsertServiceInput {
  id?: string;
  name: string;
  shortName: string;
  description: string;
  category: PricingServiceRow['category'];
  durationMinutes: number;
  standardPrice: number;
  vipPrice: number;
  popular?: boolean;
  active?: boolean;
}

export interface UpsertCouponInput {
  id?: string;
  code: string;
  type: 'fixed' | 'percent';
  value: number;
  label: string;
  expiresAtLabel?: string;
}

export interface UpsertClientInput {
  id?: string;
  name: string;
  email: string;
  phone: string;
  neighborhood: string;
  memberLevel: MemberTierId;
  points?: number;
  notes?: string;
}

export interface UpsertBarberInput {
  id?: string;
  name: string;
  shopName: string;
  specialty: string;
  category: BarberProfile['category'];
  neighborhood: string;
  bio?: string;
  experienceYears?: number;
  workingHoursLabel?: string;
  instagramHandle?: string;
  avatarSrc?: string;
  tags?: string[];
  commissionPercent: number;
  startingPrice: number;
  nextAvailableSlot: string;
  status: BarberShiftStatus;
}

export type {
  AppointmentItem,
  AppointmentStatus,
  AttendanceStatus,
  BarberProfile,
  MemberTierId,
  PricingServiceRow,
  ReservationItem,
  ReservationStage,
  ServiceCategoryId,
};
