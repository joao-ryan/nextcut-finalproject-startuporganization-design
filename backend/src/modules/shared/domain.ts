export type WorkspaceMode = "client" | "saas";
export type SaasSectionId = "overview" | "schedule" | "clients" | "catalog" | "team" | "finance" | "shop";
export type PaymentMethodId = "pix" | "credit_card" | "club_vip" | "pay_at_shop";
export type AppointmentStatus = "waiting" | "scheduled" | "canceled";
export type ServiceCategoryId = "all" | "cortes" | "tinturas" | "lavagem" | "mais";
export type MemberTierId = "silver" | "gold" | "platinum" | "diamond";
export type AttendanceStatus = "presente" | "em_andamento" | "agendado" | "falta" | "cancelado";
export type ReservationStage = "reservado" | "aguardo" | "processo" | "finalizado";
export type BarberShiftStatus = "available" | "busy" | "off";
export type TransactionStatus = "paid" | "pending" | "refunded";

export interface ShopSettings { id: string; name: string; tagline: string; address: string; cityState: string; phone: string; openHoursLabel: string; rating: number; reviewCount: number; coordinates: { lat: number; lng: number }; heroImageSrc: string; }
export interface ShopSettingsInput { name: string; tagline: string; address: string; cityState: string; phone: string; openHoursLabel: string; coordinates?: { lat: number; lng: number }; }

export interface PricingServiceRow { id: string; name: string; description: string; category: "cortes" | "barba" | "colorimetria" | "tratamentos"; durationMinutes: number; standardPrice: number; vipPrice: number; popular?: boolean; }
export interface CatalogServiceRecord extends PricingServiceRow { shortName: string; imageSrc: string; active: boolean; bookingCategory: Exclude<ServiceCategoryId, "all">; }

export interface CouponRecord { id: string; code: string; type: "fixed" | "percent"; value: number; label: string; active: boolean; usageCount: number; expiresAtLabel: string; }

export interface BarberProfile { id: string; name: string; shopName: string; specialty: string; category: "cortes" | "barba" | "colorimetria" | "tratamentos"; neighborhood: string; address: string; coordinates: { lat: number; lng: number }; rating: number; reviewCount: number; attendanceRate: number; startingPrice: number; nextAvailableSlot: string; avatarSrc: string; tags: string[]; availableNow: boolean; }
export interface BarberMemberRecord extends BarberProfile { shortName: string; avatarBg: string; bio: string; experienceYears: number; workingHoursLabel: string; instagramHandle?: string; commissionPercent: number; status: BarberShiftStatus; completedCutsMonth: number; }

export interface ClientCustomerRecord { id: string; name: string; email: string; phone: string; neighborhood: string; memberLevel: MemberTierId; points: number; totalVisits: number; noShowCount: number; totalSpent: number; lastVisitLabel: string; notes?: string; }

export interface TransactionRecord { id: string; reservationId: string; clientName: string; barberName: string; serviceSummary: string; method: PaymentMethodId; grossAmount: number; discountAmount: number; netAmount: number; commissionAmount: number; status: TransactionStatus; dateLabel: string; weekdayIndex: number; }

export interface NotificationRecord { id: string; title: string; message: string; timeLabel: string; read: boolean; targetTab: "home" | "details" | "appointments" | "messages" | "account"; }

export interface ChatMessageRecord { id: string; sender: "shop" | "user"; text: string; timeLabel: string; }
export interface ChatThreadRecord { id: string; barberId?: string; participantName: string; shopName: string; roleLabel: string; avatarSrc: string; online: boolean; unreadCount: number; bookingContextLabel?: string; messages: ChatMessageRecord[]; }

export interface ReservationServiceLine { id: string; name: string; description: string; price: number; imageSrc: string; }
export interface ReservationItem { id: string; shopName: string; title: string; address: string; coordinates: { lat: number; lng: number }; rating: number; reviewCount: number; dateTimeLabel: string; durationMinutes: number; stage: ReservationStage; attendance: AttendanceStatus; services: ReservationServiceLine[]; discount: number; total: number; paymentMethod: string; specialistName: string; specialistRole: string; specialistAvatarSrc: string; imageSrc: string; userReview?: { rating: number; tags: string[]; comment: string; submittedAt: string; }; }

export interface AppointmentItem { id: string; title: string; clientName: string; address: string; servicesLabel: string; dateLabel: string; timeLabel: string; status: AppointmentStatus; reminderEnabled: boolean; imageSrc: string; specialistName: string; category: Exclude<ServiceCategoryId, "all">; }

export interface NextCutDatabaseState { version: number; shop: ShopSettings; services: CatalogServiceRecord[]; coupons: CouponRecord[]; barbers: BarberMemberRecord[]; clients: ClientCustomerRecord[]; blockedTimeSlots: string[]; activeReservation: ReservationItem | null; reservationsHistory: ReservationItem[]; appointments: AppointmentItem[]; transactions: TransactionRecord[]; notifications: NotificationRecord[]; chatThreads: ChatThreadRecord[]; lastUpdatedIso: string; }

export interface CreateUnifiedBookingInput { clientName: string; clientEmail?: string; serviceIds: string[]; barberId: string; dateLabel: string; shortDateTimeLabel: string; timeLabel: string; couponCode?: string; paymentMethod: PaymentMethodId; source: "client_app" | "saas_counter"; }
export interface UpsertServiceInput { id?: string; name: string; shortName: string; description: string; category: PricingServiceRow["category"]; durationMinutes: number; standardPrice: number; vipPrice: number; popular?: boolean; active?: boolean; }
export interface UpsertCouponInput { id?: string; code: string; type: "fixed" | "percent"; value: number; label: string; expiresAtLabel?: string; }
export interface UpsertClientInput { id?: string; name: string; email: string; phone: string; neighborhood: string; memberLevel: MemberTierId; points?: number; notes?: string; }
export interface UpsertBarberInput { id?: string; name: string; shopName: string; specialty: string; category: BarberProfile["category"]; neighborhood: string; bio?: string; experienceYears?: number; workingHoursLabel?: string; instagramHandle?: string; avatarSrc?: string; tags?: string[]; commissionPercent: number; startingPrice: number; nextAvailableSlot: string; status: BarberShiftStatus; }
