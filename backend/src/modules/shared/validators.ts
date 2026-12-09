import { z } from "zod";

export const shopSettingsInputSchema = z.object({
  name: z.string().min(1).max(120),
  tagline: z.string().max(200).default(""),
  address: z.string().max(300).default(""),
  cityState: z.string().max(120).default(""),
  phone: z.string().max(40).default(""),
  openHoursLabel: z.string().max(120).default(""),
  coordinates: z.object({ lat: z.number(), lng: z.number() }).optional(),
});

export const createBookingSchema = z.object({
  clientName: z.string().min(1).max(120),
  clientEmail: z.string().email().optional().or(z.literal("")),
  serviceIds: z.array(z.string().min(1)).min(1),
  barberId: z.string().min(1),
  dateLabel: z.string().min(1),
  shortDateTimeLabel: z.string().min(1),
  timeLabel: z.string().min(1),
  couponCode: z.string().max(40).optional(),
  paymentMethod: z.enum(["pix", "credit_card", "club_vip", "pay_at_shop"]),
  source: z.enum(["client_app", "saas_counter"]),
});

export const stageSchema = z.object({
  nextStage: z.enum(["reservado", "aguardo", "processo", "finalizado"]).optional(),
});

export const reviewSchema = z.object({
  rating: z.number().min(1).max(5),
  tags: z.array(z.string().max(40)).max(20).default([]),
  comment: z.string().max(1000).default(""),
});

export const appointmentStatusSchema = z.object({
  status: z.enum(["waiting", "scheduled", "canceled"]),
});

export const upsertServiceSchema = z.object({
  id: z.string().optional(),
  name: z.string().min(1).max(120),
  shortName: z.string().max(40).default(""),
  description: z.string().max(500).default(""),
  category: z.enum(["cortes", "barba", "colorimetria", "tratamentos"]),
  durationMinutes: z.number().int().min(5).max(600),
  standardPrice: z.number().int().min(0),
  vipPrice: z.number().int().min(0),
  popular: z.boolean().optional(),
  active: z.boolean().optional(),
});

export const upsertCouponSchema = z.object({
  id: z.string().optional(),
  code: z.string().min(2).max(40),
  type: z.enum(["fixed", "percent"]),
  value: z.number().int().positive(),
  label: z.string().max(120).default(""),
  expiresAtLabel: z.string().max(40).optional(),
});

export const upsertClientSchema = z.object({
  id: z.string().optional(),
  name: z.string().min(1).max(120),
  email: z.string().email().or(z.literal("")).default(""),
  phone: z.string().max(40).default(""),
  neighborhood: z.string().max(120).default(""),
  memberLevel: z.enum(["silver", "gold", "platinum", "diamond"]),
  points: z.number().int().min(0).optional(),
  notes: z.string().max(1000).optional(),
});

export const upsertBarberSchema = z.object({
  id: z.string().optional(),
  name: z.string().min(1).max(120),
  shopName: z.string().max(120).default(""),
  specialty: z.string().max(120).default(""),
  category: z.enum(["cortes", "barba", "colorimetria", "tratamentos"]),
  neighborhood: z.string().max(120).default(""),
  bio: z.string().max(1000).optional(),
  experienceYears: z.number().int().min(0).max(80).optional(),
  workingHoursLabel: z.string().max(120).optional(),
  instagramHandle: z.string().max(80).optional(),
  avatarSrc: z.string().max(500).optional(),
  tags: z.array(z.string().max(40)).max(20).optional(),
  commissionPercent: z.number().int().min(0).max(100),
  startingPrice: z.number().int().min(0),
  nextAvailableSlot: z.string().max(80).default(""),
  status: z.enum(["available", "busy", "off"]),
});

export const barberStatusSchema = z.object({ status: z.enum(["available", "busy", "off"]) });
export const scheduleToggleSchema = z.object({ time: z.string().min(1).max(20) });
export const txStatusSchema = z.object({ status: z.enum(["paid", "pending", "refunded"]) });
export const threadCreateSchema = z.object({ barberId: z.string().min(1), contextLabel: z.string().max(200).optional() });
export const messageSchema = z.object({ text: z.string().min(1).max(2000), sender: z.enum(["user", "shop"]).default("user") });
export const idParamSchema = z.object({ id: z.string().min(1) });
