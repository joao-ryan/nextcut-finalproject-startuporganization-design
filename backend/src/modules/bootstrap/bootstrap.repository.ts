import { supabaseAdmin } from "../../infra/supabase/client.js";
import type { NextCutDatabaseState, CatalogServiceRecord, CouponRecord, BarberMemberRecord, ClientCustomerRecord, TransactionRecord, NotificationRecord, ChatThreadRecord, ReservationItem, AppointmentItem, ShopSettings } from "../shared/domain.js";

const VERSION = 2;

function mapShop(row: any): ShopSettings {
  return {
    id: row.id,
    name: row.name,
    tagline: row.tagline ?? "",
    address: row.address ?? "",
    cityState: row.city_state ?? "",
    phone: row.phone ?? "",
    openHoursLabel: row.open_hours_label ?? "",
    rating: Number(row.rating ?? 0),
    reviewCount: Number(row.review_count ?? 0),
    coordinates: { lat: Number(row.lat ?? 0), lng: Number(row.lng ?? 0) },
    heroImageSrc: row.hero_image_src ?? "",
  };
}

export async function loadBootstrapState(shopId: string): Promise<NextCutDatabaseState> {
  const [shopRes, servicesRes, couponsRes, barbersRes, clientsRes, blockedRes, reservationsRes, apptsRes, txRes, notifRes, threadsRes] = await Promise.all([
    supabaseAdmin.from("shops").select("*").eq("id", shopId).single(),
    supabaseAdmin.from("services").select("*").eq("shop_id", shopId).order("created_at", { ascending: false }),
    supabaseAdmin.from("coupons").select("*").eq("shop_id", shopId).order("created_at", { ascending: false }),
    supabaseAdmin.from("barbers").select("*").eq("shop_id", shopId).order("created_at", { ascending: false }),
    supabaseAdmin.from("clients").select("*").eq("shop_id", shopId).order("created_at", { ascending: false }),
    supabaseAdmin.from("blocked_time_slots").select("time_label").eq("shop_id", shopId),
    supabaseAdmin.from("reservations").select("*, reservation_services(*)").eq("shop_id", shopId).order("created_at", { ascending: false }),
    supabaseAdmin.from("appointments").select("*").eq("shop_id", shopId).order("created_at", { ascending: false }),
    supabaseAdmin.from("transactions").select("*").eq("shop_id", shopId).order("created_at", { ascending: false }),
    supabaseAdmin.from("notifications").select("*").eq("shop_id", shopId).order("created_at", { ascending: false }).limit(100),
    supabaseAdmin.from("chat_threads").select("*, chat_messages(*)").eq("shop_id", shopId).order("updated_at", { ascending: false }),
  ]);

  if (shopRes.error) throw shopRes.error;
  for (const r of [servicesRes,couponsRes,barbersRes,clientsRes,blockedRes,reservationsRes,apptsRes,txRes,notifRes,threadsRes]) {
    if (r.error) throw r.error;
  }

  const services: CatalogServiceRecord[] = (servicesRes.data ?? []).map((s: any) => ({
    id: s.id, name: s.name, shortName: s.short_name, description: s.description ?? "", category: s.category,
    durationMinutes: s.duration_minutes, standardPrice: s.standard_price, vipPrice: s.vip_price,
    popular: !!s.popular, imageSrc: s.image_src ?? "", active: !!s.active, bookingCategory: s.booking_category,
  }));
  const coupons: CouponRecord[] = (couponsRes.data ?? []).map((c: any) => ({ id: c.id, code: c.code, type: c.type, value: c.value, label: c.label ?? "", active: !!c.active, usageCount: c.usage_count ?? 0, expiresAtLabel: c.expires_at_label ?? "" }));
  const barbers: BarberMemberRecord[] = (barbersRes.data ?? []).map((b: any) => ({
    id: b.id, name: b.name, shortName: b.short_name, shopName: b.shop_name, specialty: b.specialty ?? "", category: b.category,
    neighborhood: b.neighborhood ?? "", address: b.address ?? "", coordinates: { lat: Number(b.lat ?? 0), lng: Number(b.lng ?? 0) },
    rating: Number(b.rating ?? 5), reviewCount: Number(b.review_count ?? 0), attendanceRate: Number(b.attendance_rate ?? 100),
    startingPrice: Number(b.starting_price ?? 0), nextAvailableSlot: b.next_available_slot ?? "", avatarSrc: b.avatar_src ?? "",
    tags: Array.isArray(b.tags) ? b.tags : [], availableNow: !!b.available_now, avatarBg: b.avatar_bg ?? "#DCE8FA",
    bio: b.bio ?? "", experienceYears: Number(b.experience_years ?? 0), workingHoursLabel: b.working_hours_label ?? "",
    instagramHandle: b.instagram_handle ?? undefined, commissionPercent: Number(b.commission_percent ?? 50), status: b.status,
    completedCutsMonth: Number(b.completed_cuts_month ?? 0),
  }));
  const clients: ClientCustomerRecord[] = (clientsRes.data ?? []).map((c: any) => ({
    id: c.id, name: c.name, email: c.email ?? "", phone: c.phone ?? "", neighborhood: c.neighborhood ?? "",
    memberLevel: c.member_level, points: c.points ?? 0, totalVisits: c.total_visits ?? 0, noShowCount: c.no_show_count ?? 0,
    totalSpent: c.total_spent ?? 0, lastVisitLabel: c.last_visit_label ?? "", notes: c.notes ?? undefined,
  }));
  const blockedTimeSlots = (blockedRes.data ?? []).map((b: any) => b.time_label as string);

  const mapReservation = (r: any): ReservationItem => ({
    id: r.id, shopName: r.shop_name ?? "", title: r.title ?? "", address: r.address ?? "",
    coordinates: { lat: Number(r.lat ?? 0), lng: Number(r.lng ?? 0) }, rating: Number(r.rating ?? 5), reviewCount: Number(r.review_count ?? 0),
    dateTimeLabel: r.date_time_label ?? "", durationMinutes: Number(r.duration_minutes ?? 0), stage: r.stage, attendance: r.attendance,
    services: (r.reservation_services ?? []).sort((a:any,b:any)=> (a.sort_order??0)-(b.sort_order??0)).map((s:any)=>({id:s.service_id ?? s.id, name:s.name, description:s.description ?? "", price:Number(s.price ?? 0), imageSrc:s.image_src ?? ""})),
    discount: Number(r.discount ?? 0), total: Number(r.total ?? 0), paymentMethod: r.payment_method ?? "",
    specialistName: r.specialist_name ?? "", specialistRole: r.specialist_role ?? "", specialistAvatarSrc: r.specialist_avatar_src ?? "", imageSrc: r.image_src ?? "",
    userReview: r.review_rating != null ? { rating: Number(r.review_rating), tags: Array.isArray(r.review_tags) ? r.review_tags : [], comment: r.review_comment ?? "", submittedAt: "Avaliado" } : undefined,
  });

  const reservations = (reservationsRes.data ?? []).map(mapReservation);
  const activeReservation = reservations.find((r: any) => r.stage && (reservationsRes.data ?? []).find((x:any)=>x.id===r.id)?.is_active) ?? null;
  // Ensure activeReservation is the one marked is_active
  const activeRow = (reservationsRes.data ?? []).find((r: any) => r.is_active);
  const activeReservationMapped = activeRow ? mapReservation(activeRow) : null;
  const reservationsHistory = (reservationsRes.data ?? []).filter((r:any)=>!r.is_active).map(mapReservation);

  const appointments: AppointmentItem[] = (apptsRes.data ?? []).map((a: any) => ({
    id: a.id, title: a.title, clientName: a.client_name ?? "", address: a.address ?? "", servicesLabel: a.services_label ?? "",
    dateLabel: a.date_label ?? "", timeLabel: a.time_label ?? "", status: a.status, reminderEnabled: !!a.reminder_enabled,
    imageSrc: a.image_src ?? "", specialistName: a.specialist_name ?? "", category: a.category ?? "cortes",
  }));
  const transactions: TransactionRecord[] = (txRes.data ?? []).map((t: any) => ({
    id: t.id, reservationId: t.reservation_id ?? "", clientName: t.client_name, barberName: t.barber_name, serviceSummary: t.service_summary ?? "",
    method: t.method, grossAmount: t.gross_amount ?? 0, discountAmount: t.discount_amount ?? 0, netAmount: t.net_amount ?? 0,
    commissionAmount: t.commission_amount ?? 0, status: t.status, dateLabel: t.date_label ?? "", weekdayIndex: t.weekday_index ?? 0,
  }));
  const notifications: NotificationRecord[] = (notifRes.data ?? []).map((n: any) => ({
    id: n.id, title: n.title, message: n.message, timeLabel: n.time_label ?? "", read: !!n.read, targetTab: n.target_tab ?? "appointments",
  }));
  const chatThreads: ChatThreadRecord[] = (threadsRes.data ?? []).map((th: any) => ({
    id: th.id, barberId: th.barber_id ?? undefined, participantName: th.participant_name, shopName: th.shop_name ?? "",
    roleLabel: th.role_label ?? "", avatarSrc: th.avatar_src ?? "", online: !!th.online, unreadCount: th.unread_count ?? 0,
    bookingContextLabel: th.booking_context_label ?? undefined,
    messages: (th.chat_messages ?? []).sort((a:any,b:any)=> new Date(a.created_at).getTime()-new Date(b.created_at).getTime()).map((m:any)=>({ id:m.id, sender:m.sender, text:m.text, timeLabel:m.time_label ?? "" })),
  }));

  return {
    version: VERSION,
    shop: mapShop(shopRes.data),
    services, coupons, barbers, clients, blockedTimeSlots,
    activeReservation: activeReservationMapped,
    reservationsHistory,
    appointments, transactions, notifications, chatThreads,
    lastUpdatedIso: new Date().toISOString(),
  };
}
