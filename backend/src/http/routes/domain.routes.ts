import { Router } from "express";
import { requireAuth } from "../middlewares/auth.js";
import { requireTenantContext, requireRole } from "../middlewares/tenant.js";
import { validateBody, validateParams } from "../middlewares/validate.js";
import { loadBootstrapState } from "../../modules/bootstrap/bootstrap.repository.js";
import { supabaseAdmin } from "../../infra/supabase/client.js";
import { shopSettingsInputSchema, createBookingSchema, stageSchema, reviewSchema, appointmentStatusSchema, upsertServiceSchema, upsertCouponSchema, upsertClientSchema, upsertBarberSchema, barberStatusSchema, scheduleToggleSchema, txStatusSchema, threadCreateSchema, messageSchema, idParamSchema } from "../../modules/shared/validators.js";
import { calculateCheckout, resolveMemberTierByPoints } from "../../modules/shared/rules/business.js";
import { badRequest, notFound, conflict } from "../errors.js";

export const domainRouter = Router();
domainRouter.use(requireAuth, requireTenantContext);

async function getState(shopId: string) { return loadBootstrapState(shopId); }
function ok(res: any, data: any, status = 200) { return res.status(status).json(data); }
const pad = (n:number)=> String(n).padStart(2,"0");
const nowLabel = () => { const d=new Date(); return `${pad(d.getDate())}/${pad(d.getMonth()+1)}/${d.getFullYear()} ${pad(d.getHours())}:${pad(d.getMinutes())}`; };

domainRouter.get("/bootstrap", async (req, res, next) => { try { ok(res, await getState(req.context!.shopId)); } catch (e) { next(e); } });
domainRouter.post("/bootstrap/reset", requireRole("owner","admin"), async (req, res, next) => {
  try {
    const shopId = req.context!.shopId;
    const tables = ["chat_messages","chat_threads","notifications","transactions","reservation_services","reservations","appointments","blocked_time_slots","loyalty_ledger","idempotency_keys","clients","coupons","services","barbers"];
    for (const t of tables) { const { error } = await supabaseAdmin.from(t).delete().eq("shop_id", shopId); if (error) throw error; }
    await supabaseAdmin.from("shops").update({ rating: 0, review_count: 0, name: "Minha Barbearia" }).eq("id", shopId);
    ok(res, await getState(shopId));
  } catch (e) { next(e); }
});
domainRouter.post("/bootstrap/demo", requireRole("owner","admin"), async (_req, res) => {
  return res.status(501).json({ error: { code: "NOT_IMPLEMENTED", message: "Demo seed not implemented on backend. Use frontend local demo." } });
});
domainRouter.put("/bootstrap", requireRole("owner","admin"), async (_req, res) => {
  return res.status(501).json({ error: { code: "NOT_IMPLEMENTED", message: "Snapshot import disabled for safety." } });
});

domainRouter.patch("/shop", requireRole("owner","admin"), validateBody(shopSettingsInputSchema), async (req, res, next) => {
  try {
    const shopId = req.context!.shopId; const b: any = req.body;
    const patch: any = { name: b.name, tagline: b.tagline, address: b.address, city_state: b.cityState, phone: b.phone, open_hours_label: b.openHoursLabel };
    if (b.coordinates) { patch.lat = b.coordinates.lat; patch.lng = b.coordinates.lng; }
    const { error } = await supabaseAdmin.from("shops").update(patch).eq("id", shopId); if (error) throw error;
    await supabaseAdmin.from("barbers").update({ shop_name: b.name, address: b.address, ...(b.coordinates ? { lat: b.coordinates.lat, lng: b.coordinates.lng } : {}) }).eq("shop_id", shopId);
    ok(res, await getState(shopId));
  } catch (e) { next(e); }
});

// Services
domainRouter.post("/services", requireRole("owner","admin"), validateBody(upsertServiceSchema), async (req, res, next) => {
  try {
    const shopId = req.context!.shopId; const b: any = req.body;
    const row: any = { shop_id: shopId, name: b.name, short_name: b.shortName || b.name.slice(0,14), description: b.description || "", category: b.category, duration_minutes: b.durationMinutes, standard_price: b.standardPrice, vip_price: b.vipPrice, popular: !!b.popular, active: b.active ?? true, image_src: `/assets/aistudio/barber1_d11200ba.png`, booking_category: b.category === "tratamentos" ? "lavagem" : b.category === "colorimetria" ? "tinturas" : "cortes" };
    const q = b.id ? supabaseAdmin.from("services").update(row).eq("id", b.id).eq("shop_id", shopId) : supabaseAdmin.from("services").insert(row);
    const { error } = await q; if (error) throw error; ok(res, await getState(shopId));
  } catch (e) { next(e); }
});
domainRouter.patch("/services/:id/toggle", requireRole("owner","admin"), validateParams(idParamSchema), async (req, res, next) => {
  try { const { id } = req.params as any; const shopId=req.context!.shopId; const { data, error } = await supabaseAdmin.from("services").select("active").eq("id", id).eq("shop_id", shopId).single(); if (error || !data) return next(notFound("Service not found"));
    const { error: e2 } = await supabaseAdmin.from("services").update({ active: !data.active }).eq("id", id).eq("shop_id", shopId); if (e2) throw e2; ok(res, await getState(shopId)); } catch (e) { next(e); }
});
domainRouter.delete("/services/:id", requireRole("owner","admin"), validateParams(idParamSchema), async (req, res, next) => {
  try { const { error } = await supabaseAdmin.from("services").delete().eq("id", req.params.id).eq("shop_id", req.context!.shopId); if (error) throw error; ok(res, await getState(req.context!.shopId)); } catch (e) { next(e); }
});

// Coupons
domainRouter.post("/coupons", requireRole("owner","admin"), validateBody(upsertCouponSchema), async (req, res, next) => {
  try { const shopId=req.context!.shopId; const b:any=req.body; const row:any={ shop_id:shopId, code:b.code.trim().toUpperCase(), type:b.type, value:b.value, label:b.label||`Cupom ${b.code}`, expires_at_label:b.expiresAtLabel||"31/12/2026", active:true };
    const q = b.id ? supabaseAdmin.from("coupons").update(row).eq("id", b.id).eq("shop_id", shopId) : supabaseAdmin.from("coupons").insert(row);
    const { error } = await q; if (error) throw error; ok(res, await getState(shopId)); } catch (e) { next(e); }
});
domainRouter.patch("/coupons/:id/toggle", requireRole("owner","admin"), validateParams(idParamSchema), async (req, res, next) => {
  try { const shopId=req.context!.shopId; const { id } = req.params as any; const { data, error } = await supabaseAdmin.from("coupons").select("active").eq("id",id).eq("shop_id",shopId).single(); if(error||!data) return next(notFound("Coupon not found"));
    const { error: e2 } = await supabaseAdmin.from("coupons").update({ active: !data.active }).eq("id",id).eq("shop_id",shopId); if(e2) throw e2; ok(res, await getState(shopId)); } catch(e){ next(e); }
});
domainRouter.delete("/coupons/:id", requireRole("owner","admin"), validateParams(idParamSchema), async (req, res, next) => {
  try { const { error } = await supabaseAdmin.from("coupons").delete().eq("id", req.params.id).eq("shop_id", req.context!.shopId); if (error) throw error; ok(res, await getState(req.context!.shopId)); } catch (e) { next(e); }
});

// Clients
domainRouter.post("/clients", requireRole("owner","admin","barber"), validateBody(upsertClientSchema), async (req, res, next) => {
  try { const shopId=req.context!.shopId; const b:any=req.body; const row:any={ shop_id:shopId, name:b.name, email:b.email||"", phone:b.phone||"", neighborhood:b.neighborhood||"", member_level:b.memberLevel, points:b.points ?? 0, notes:b.notes ?? null };
    if (b.id) { const { error } = await supabaseAdmin.from("clients").update(row).eq("id", b.id).eq("shop_id", shopId); if (error) throw error; }
    else { row.last_visit_label = "Novo cadastro"; const { error } = await supabaseAdmin.from("clients").insert(row); if (error) throw error; }
    ok(res, await getState(shopId)); } catch(e){ next(e); }
});
domainRouter.delete("/clients/:id", requireRole("owner","admin"), validateParams(idParamSchema), async (req, res, next) => {
  try { const { error } = await supabaseAdmin.from("clients").delete().eq("id", req.params.id).eq("shop_id", req.context!.shopId); if (error) throw error; ok(res, await getState(req.context!.shopId)); } catch (e) { next(e); }
});

// Barbers
domainRouter.post("/barbers", requireRole("owner","admin"), validateBody(upsertBarberSchema), async (req, res, next) => {
  try { const shopId=req.context!.shopId; const b:any=req.body; const parts=String(b.name).trim().split(/\s+/); const shortName = parts.length>=2 ? `${parts[0][0]}. ${parts[parts.length-1]}` : b.name;
    const shop = (await supabaseAdmin.from("shops").select("*").eq("id",shopId).single()).data;
    const row:any={ shop_id:shopId, name:b.name, short_name:shortName, shop_name:b.shopName||shop?.name||"", specialty:b.specialty||"", category:b.category, neighborhood:b.neighborhood||"", address: shop?.address||"", lat: shop?.lat ?? 0, lng: shop?.lng ?? 0, avatar_src:b.avatarSrc||"/assets/aistudio/homem1_4557f882.png", bio:b.bio||"", experience_years:b.experienceYears??0, working_hours_label:b.workingHoursLabel||shop?.open_hours_label||"", instagram_handle:b.instagramHandle||null, tags:b.tags||[], commission_percent:b.commissionPercent??50, starting_price:b.startingPrice??0, next_available_slot:b.nextAvailableSlot||"", status:b.status, available_now:b.status==="available" };
    const q = b.id ? supabaseAdmin.from("barbers").update(row).eq("id",b.id).eq("shop_id",shopId) : supabaseAdmin.from("barbers").insert({ ...row, rating:5, review_count:0, attendance_rate:100, avatar_bg:"#DCE8FA", completed_cuts_month:0 });
    const { error } = await q; if (error) throw error; ok(res, await getState(shopId)); } catch(e){ next(e); }
});
domainRouter.patch("/barbers/:id/status", requireRole("owner","admin"), validateParams(idParamSchema), validateBody(barberStatusSchema), async (req, res, next) => {
  try { const { status } = req.body as any; const { error } = await supabaseAdmin.from("barbers").update({ status, available_now: status==="available" }).eq("id", req.params.id).eq("shop_id", req.context!.shopId); if(error) throw error; ok(res, await getState(req.context!.shopId)); } catch(e){ next(e); }
});
domainRouter.delete("/barbers/:id", requireRole("owner","admin"), validateParams(idParamSchema), async (req, res, next) => {
  try { const { error } = await supabaseAdmin.from("barbers").delete().eq("id", req.params.id).eq("shop_id", req.context!.shopId); if (error) throw error; ok(res, await getState(req.context!.shopId)); } catch (e) { next(e); }
});

// Schedule
domainRouter.post("/schedule/slots/toggle", requireRole("owner","admin"), validateBody(scheduleToggleSchema), async (req, res, next) => {
  try { const shopId=req.context!.shopId; const { time } = req.body as any;
    const { data } = await supabaseAdmin.from("blocked_time_slots").select("id").eq("shop_id",shopId).eq("time_label",time).maybeSingle();
    if (data) { const { error } = await supabaseAdmin.from("blocked_time_slots").delete().eq("id", data.id); if(error) throw error; }
    else { const { error } = await supabaseAdmin.from("blocked_time_slots").insert({ shop_id:shopId, time_label: time }); if(error) throw error; }
    ok(res, await getState(shopId));
  } catch(e){ next(e); }
});

// Bookings (core)
domainRouter.post("/bookings", validateBody(createBookingSchema), async (req, res, next) => {
  try {
    const shopId=req.context!.shopId; const b:any=req.body;
    const [{ data: shop, error: shopErr }, { data: services, error: sErr }, { data: barber, error: bErr }, { data: coupons, error: cErr }] = await Promise.all([
      supabaseAdmin.from("shops").select("*").eq("id",shopId).single(),
      supabaseAdmin.from("services").select("*").eq("shop_id",shopId).in("id", b.serviceIds),
      supabaseAdmin.from("barbers").select("*").eq("id", b.barberId).eq("shop_id",shopId).single(),
      b.couponCode ? supabaseAdmin.from("coupons").select("*").eq("shop_id",shopId).ilike("code", b.couponCode) : Promise.resolve({ data: [], error: null } as any),
    ]);
    if (shopErr || !shop) throw shopErr || notFound("Shop not found");
    if (bErr || !barber) return next(notFound("Barber not found"));
    if (sErr) throw sErr;
    const chosen = (services ?? []).filter((s:any)=>s.active);
    if (chosen.length === 0) return next(badRequest("No valid services selected"));

    // conflict check: same barber/date/time not canceled
    const { data: conflicts } = await supabaseAdmin.from("appointments").select("id").eq("shop_id",shopId).eq("barber_id", b.barberId).eq("date_label", b.dateLabel).eq("time_label", b.timeLabel).neq("status","canceled").limit(1);
    if (conflicts && conflicts.length > 0) return next(conflict("Horário indisponível para este barbeiro."));

    const coupon = (coupons?.[0] && coupons[0].active) ? coupons[0] : null;
    const calc = calculateCheckout(chosen.map((s:any)=>({id:s.id, standardPrice:s.standard_price, active:s.active})), b.serviceIds, coupon ? {type:coupon.type, value:coupon.value, active:coupon.active} : null);
    const subtotal = calc.subtotal;
    const discount = calc.discount;
    const total = calc.total;
    const serviceSummary = chosen.map((s:any)=>s.name).join(" + ");
    const durationMinutes = chosen.reduce((a:number,s:any)=>a+s.duration_minutes,0);
    const now = new Date();
    const dateLabel = `${pad(now.getDate())}/${pad(now.getMonth()+1)} ${pad(now.getHours())}:${pad(now.getMinutes())}`;
    const weekdayIndex = now.getDay() === 0 ? 6 : now.getDay() - 1;

    // deactivate previous active reservation for shop (single active chair)
    await supabaseAdmin.from("reservations").update({ is_active: false }).eq("shop_id", shopId).eq("is_active", true);

    const { data: reservation, error: rErr } = await supabaseAdmin.from("reservations").insert({
      shop_id: shopId, barber_id: barber.id, shop_name: shop.name, title: `${shop.name} – ${serviceSummary}`, address: shop.address,
      lat: shop.lat, lng: shop.lng, rating: shop.rating || 5, review_count: shop.review_count || 0, date_time_label: b.shortDateTimeLabel,
      duration_minutes: durationMinutes, stage: "reservado", attendance: "agendado", discount, total,
      payment_method: `${b.paymentMethod} · auto`, specialist_name: barber.name, specialist_role: barber.specialty || "Barbeiro",
      specialist_avatar_src: barber.avatar_src || "", image_src: chosen[0].image_src || "", is_active: true,
    }).select("*").single();
    if (rErr || !reservation) throw rErr;

    const serviceRows = chosen.map((s:any, idx:number)=>({ reservation_id: reservation.id, shop_id: shopId, service_id: s.id, name: s.name, description: s.description || "", price: s.standard_price, image_src: s.image_src || "", sort_order: idx }));
    if (serviceRows.length) { const { error } = await supabaseAdmin.from("reservation_services").insert(serviceRows); if (error) throw error; }

    const { error: apptErr } = await supabaseAdmin.from("appointments").insert({ shop_id: shopId, barber_id: barber.id, title: serviceSummary, client_name: b.clientName, address: shop.address, services_label: `${serviceSummary} · ${barber.short_name || barber.name}`, date_label: b.dateLabel, time_label: b.timeLabel, status: "scheduled", reminder_enabled: true, image_src: chosen[0].image_src || "", specialist_name: barber.short_name || barber.name, category: chosen[0].booking_category || "cortes" }); if (apptErr) throw apptErr;

    const commissionAmount = Math.round((total * Number(barber.commission_percent ?? 50)) / 100);
    const txStatus = b.paymentMethod === "pay_at_shop" ? "pending" : "paid";
    const { error: txErr } = await supabaseAdmin.from("transactions").insert({ shop_id: shopId, reservation_id: reservation.id, client_name: b.clientName, barber_name: barber.name, service_summary: serviceSummary, method: b.paymentMethod, gross_amount: subtotal, discount_amount: discount, net_amount: total, commission_amount: commissionAmount, status: txStatus, date_label: dateLabel, weekday_index: weekdayIndex }); if (txErr) throw txErr;

    if (coupon) { await supabaseAdmin.from("coupons").update({ usage_count: Number(coupon.usage_count || 0) + 1 }).eq("id", coupon.id).eq("shop_id", shopId); }

    // client upsert + loyalty
    let existingClient: any = null;
    if (b.clientEmail) {
      const { data } = await supabaseAdmin.from("clients").select("*").eq("shop_id", shopId).ilike("email", b.clientEmail).limit(1).maybeSingle();
      existingClient = data ?? null;
    }
    if (!existingClient) {
      const { data } = await supabaseAdmin.from("clients").select("*").eq("shop_id", shopId).ilike("name", b.clientName).limit(1).maybeSingle();
      existingClient = data ?? null;
    }
    if (existingClient) {
      const newPoints = Number(existingClient.points || 0) + 50;
      await supabaseAdmin.from("clients").update({ total_visits: Number(existingClient.total_visits||0)+1, total_spent: Number(existingClient.total_spent||0)+total, points: newPoints, member_level: resolveMemberTierByPoints(newPoints), last_visit_label: b.dateLabel }).eq("id", existingClient.id).eq("shop_id", shopId);
      await supabaseAdmin.from("loyalty_ledger").insert({ shop_id: shopId, client_id: existingClient.id, reservation_id: reservation.id, points_delta: 50, reason: "booking" });
    } else {
      const { data: newClient } = await supabaseAdmin.from("clients").insert({ shop_id: shopId, name: b.clientName, email: b.clientEmail || "cliente@nextcut.app", phone: "", neighborhood: shop.city_state || "", member_level: resolveMemberTierByPoints(50), points: 50, total_visits: 1, no_show_count: 0, total_spent: total, last_visit_label: b.dateLabel }).select("id").single();
      if (newClient) await supabaseAdmin.from("loyalty_ledger").insert({ shop_id: shopId, client_id: newClient.id, reservation_id: reservation.id, points_delta: 50, reason: "booking" });
    }

    await supabaseAdmin.from("notifications").insert({ shop_id: shopId, title: b.source === "saas_counter" ? `Novo encaixe: ${b.clientName}` : `Agendamento confirmado (${serviceSummary})`, message: `${b.dateLabel} às ${b.timeLabel} com ${barber.name}.`, time_label: "Agora", read: false, target_tab: "appointments" });

    ok(res, await getState(shopId), 201);
  } catch(e){ next(e); }
});
// Reservations
domainRouter.patch("/reservations/active/stage", requireRole("owner","admin","barber"), validateBody(stageSchema), async (req, res, next) => {
  try { const shopId=req.context!.shopId; const b:any=req.body; const { data: active, error } = await supabaseAdmin.from("reservations").select("*").eq("shop_id",shopId).eq("is_active", true).maybeSingle();
    if (error) throw error; if (!active) return next(notFound("No active reservation"));
    const order = ["reservado","aguardo","processo","finalizado"];
    const nextStage = b.nextStage || order[Math.min(order.length-1, order.indexOf(active.stage)+1)];
    const attendance = nextStage === "finalizado" ? "presente" : nextStage === "processo" || nextStage === "aguardo" ? "em_andamento" : "agendado";
    const patch:any = { stage: nextStage, attendance, is_active: nextStage !== "finalizado" ? true : true }; // keep as active record but stage finalizado; history is all non-active? we'll mark finished as not active for history
    if (nextStage === "finalizado") patch.is_active = false;
    const { error: e2 } = await supabaseAdmin.from("reservations").update(patch).eq("id", active.id).eq("shop_id", shopId); if (e2) throw e2;
    await supabaseAdmin.from("notifications").insert({ shop_id: shopId, title: nextStage === "processo" ? "Corte em andamento" : nextStage === "finalizado" ? "Serviço finalizado" : nextStage === "aguardo" ? "Check-in confirmado" : "Reserva confirmada", message: `${active.shop_name} · ${active.specialist_name}`, time_label: "Agora", read:false, target_tab:"appointments" });
    ok(res, await getState(shopId));
  } catch(e){ next(e); }
});

domainRouter.post("/reservations/active/cancel", requireRole("owner","admin","barber"), async (req, res, next) => {
  try { const shopId=req.context!.shopId; const { data: active } = await supabaseAdmin.from("reservations").select("*").eq("shop_id",shopId).eq("is_active", true).maybeSingle();
    if (!active) return next(notFound("No active reservation"));
    const { error } = await supabaseAdmin.from("reservations").update({ stage:"finalizado", attendance:"cancelado", is_active:false }).eq("id", active.id).eq("shop_id", shopId); if (error) throw error;
    ok(res, await getState(shopId));
  } catch(e){ next(e); }
});

domainRouter.post("/reservations/:id/review", validateParams(idParamSchema), validateBody(reviewSchema), async (req, res, next) => {
  try { const shopId=req.context!.shopId; const { id } = req.params as any; const b:any=req.body;
    const { data: reservation, error } = await supabaseAdmin.from("reservations").select("id").eq("id",id).eq("shop_id",shopId).single();
    if (error || !reservation) return next(notFound("Reservation not found"));
    const rating = Math.max(1, Math.min(5, Number(b.rating)));
    const { error: e2 } = await supabaseAdmin.from("reservations").update({ review_rating: rating, review_tags: b.tags||[], review_comment: b.comment||"" }).eq("id",id).eq("shop_id",shopId); if (e2) throw e2;
    // recalc shop rating
    const { data: reviewed } = await supabaseAdmin.from("reservations").select("review_rating").eq("shop_id",shopId).not("review_rating","is", null);
    if (reviewed && reviewed.length > 0) {
      const avg = reviewed.reduce((a:any,r:any)=>a+Number(r.review_rating||0),0)/reviewed.length;
      await supabaseAdmin.from("shops").update({ rating: Number(avg.toFixed(1)), review_count: reviewed.length }).eq("id", shopId);
    }
    ok(res, await getState(shopId));
  } catch(e){ next(e); }
});

// Appointments
domainRouter.patch("/appointments/:id/reminder", validateParams(idParamSchema), async (req, res, next) => {
  try { const shopId=req.context!.shopId; const { id } = req.params as any; const { data, error } = await supabaseAdmin.from("appointments").select("reminder_enabled").eq("id",id).eq("shop_id",shopId).single(); if(error||!data) return next(notFound());
    const { error: e2 } = await supabaseAdmin.from("appointments").update({ reminder_enabled: !data.reminder_enabled }).eq("id",id).eq("shop_id",shopId); if(e2) throw e2; ok(res, await getState(shopId));
  } catch(e){ next(e); }
});
domainRouter.patch("/appointments/:id/status", requireRole("owner","admin","barber"), validateParams(idParamSchema), validateBody(appointmentStatusSchema), async (req, res, next) => {
  try { const shopId=req.context!.shopId; const { id } = req.params as any; const { status } = req.body as any; const { error } = await supabaseAdmin.from("appointments").update({ status }).eq("id",id).eq("shop_id",shopId); if(error) throw error; ok(res, await getState(shopId)); } catch(e){ next(e); }
});
domainRouter.post("/appointments/:id/promote", requireRole("owner","admin","barber"), validateParams(idParamSchema), async (req, res, next) => {
  try { const shopId=req.context!.shopId; const { id } = req.params as any;
    const { data: appt, error } = await supabaseAdmin.from("appointments").select("*").eq("id",id).eq("shop_id",shopId).single(); if(error||!appt) return next(notFound("Appointment not found"));
    const { data: shop } = await supabaseAdmin.from("shops").select("*").eq("id",shopId).single();
    const { data: barber } = await supabaseAdmin.from("barbers").select("*").eq("shop_id",shopId).or(`short_name.ilike.${appt.specialist_name},name.ilike.%${appt.specialist_name}%`).limit(1).maybeSingle();
    const { data: service } = await supabaseAdmin.from("services").select("*").eq("shop_id",shopId).ilike("name", `%${appt.title.split("+")[0].trim()}%`).limit(1).maybeSingle();
    await supabaseAdmin.from("reservations").update({ is_active:false }).eq("shop_id",shopId).eq("is_active",true);
    const { data: reservation, error: rErr } = await supabaseAdmin.from("reservations").insert({
      shop_id: shopId, barber_id: barber?.id ?? null, appointment_id: appt.id, shop_name: shop?.name ?? "", title: `${shop?.name ?? "NextCut"} – ${appt.title}`, address: appt.address || shop?.address || "", lat: shop?.lat ?? 0, lng: shop?.lng ?? 0, rating: shop?.rating || 5, review_count: shop?.review_count || 0, date_time_label: `${appt.date_label} - ${appt.time_label}`, duration_minutes: service?.duration_minutes ?? 40, stage:"aguardo", attendance:"em_andamento", discount:0, total: service?.standard_price ?? 25, payment_method:"Gerenciado no Painel", specialist_name: barber?.name || appt.specialist_name, specialist_role: barber?.specialty || "Barbeiro Especialista", specialist_avatar_src: barber?.avatar_src || "/assets/aistudio/homem1_4557f882.png", image_src: appt.image_src || service?.image_src || "", is_active:true,
    }).select("id").single(); if(rErr) throw rErr;
    await supabaseAdmin.from("reservation_services").insert({ reservation_id: reservation.id, shop_id: shopId, service_id: service?.id ?? null, name: appt.title, description: appt.services_label || "", price: service?.standard_price ?? 25, image_src: appt.image_src || "", sort_order: 0 });
    ok(res, await getState(shopId));
  } catch(e){ next(e); }
});
domainRouter.delete("/appointments/:id", requireRole("owner","admin"), validateParams(idParamSchema), async (req, res, next) => {
  try { const { error } = await supabaseAdmin.from("appointments").delete().eq("id", req.params.id).eq("shop_id", req.context!.shopId); if (error) throw error; ok(res, await getState(req.context!.shopId)); } catch (e) { next(e); }
});
// Finance / Transactions
domainRouter.patch("/finance/transactions/:id", requireRole("owner","admin"), validateParams(idParamSchema), validateBody(txStatusSchema), async (req, res, next) => {
  try { const { status } = req.body as any; const { error } = await supabaseAdmin.from("transactions").update({ status }).eq("id", req.params.id).eq("shop_id", req.context!.shopId); if (error) throw error; ok(res, await getState(req.context!.shopId)); } catch(e){ next(e); }
});
domainRouter.delete("/finance/transactions/:id", requireRole("owner","admin"), validateParams(idParamSchema), async (req, res, next) => {
  try { const { error } = await supabaseAdmin.from("transactions").delete().eq("id", req.params.id).eq("shop_id", req.context!.shopId); if (error) throw error; ok(res, await getState(req.context!.shopId)); } catch(e){ next(e); }
});

// Messages
domainRouter.post("/messages/threads", validateBody(threadCreateSchema), async (req, res, next) => {
  try { const shopId=req.context!.shopId; const b:any=req.body;
    const { data: existing } = await supabaseAdmin.from("chat_threads").select("id").eq("shop_id",shopId).eq("barber_id", b.barberId).maybeSingle();
    if (existing) { return ok(res, { state: await getState(shopId), threadId: existing.id }); }
    const { data: barber } = await supabaseAdmin.from("barbers").select("*").eq("id", b.barberId).eq("shop_id", shopId).single();
    if (!barber) return next(notFound("Barber not found"));
    const { data: thread, error } = await supabaseAdmin.from("chat_threads").insert({ shop_id:shopId, barber_id: barber.id, participant_name: barber.name, shop_name: barber.shop_name, role_label: barber.specialty || "Barbeiro", avatar_src: barber.avatar_src || "", online: !!barber.available_now, unread_count: 0, booking_context_label: b.contextLabel || `Atendimento · ${barber.working_hours_label || ""}` }).select("id").single();
    if (error || !thread) throw error;
    await supabaseAdmin.from("chat_messages").insert({ shop_id:shopId, thread_id: thread.id, sender:"shop", text:`Olá! Aqui é ${barber.name}. Como posso ajudar?`, time_label:"Agora" });
    ok(res, { state: await getState(shopId), threadId: thread.id }, 201);
  } catch(e){ next(e); }
});
domainRouter.post("/messages/threads/:id", validateParams(idParamSchema), validateBody(messageSchema), async (req, res, next) => {
  try { const shopId=req.context!.shopId; const { id } = req.params as any; const b:any=req.body;
    const { data: thread } = await supabaseAdmin.from("chat_threads").select("id").eq("id",id).eq("shop_id",shopId).single(); if(!thread) return next(notFound("Thread not found"));
    const { error } = await supabaseAdmin.from("chat_messages").insert({ shop_id:shopId, thread_id:id, sender:b.sender||"user", text:b.text, time_label:"Agora" }); if(error) throw error;
    await supabaseAdmin.from("chat_threads").update({ unread_count: b.sender === "shop" ? 1 : 0 }).eq("id",id).eq("shop_id",shopId);
    ok(res, await getState(shopId));
  } catch(e){ next(e); }
});
domainRouter.patch("/messages/threads/:id/read", validateParams(idParamSchema), async (req, res, next) => {
  try { const { error } = await supabaseAdmin.from("chat_threads").update({ unread_count: 0 }).eq("id", req.params.id).eq("shop_id", req.context!.shopId); if(error) throw error; ok(res, await getState(req.context!.shopId)); } catch(e){ next(e); }
});

// Notifications
domainRouter.post("/notifications/read-all", async (req, res, next) => {
  try { const { error } = await supabaseAdmin.from("notifications").update({ read: true }).eq("shop_id", req.context!.shopId); if(error) throw error; ok(res, await getState(req.context!.shopId)); } catch(e){ next(e); }
});
domainRouter.delete("/notifications", requireRole("owner","admin"), async (req, res, next) => {
  try { const { error } = await supabaseAdmin.from("notifications").delete().eq("shop_id", req.context!.shopId); if(error) throw error; ok(res, await getState(req.context!.shopId)); } catch(e){ next(e); }
});
