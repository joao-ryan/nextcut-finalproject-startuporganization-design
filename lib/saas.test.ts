import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import {
  calculateBarberCommissions,
  calculateDynamicCheckout,
  calculateSaasKpis,
  calculateWeeklyRevenueSeries,
  clearNotificationsInState,
  createDemoSeedState,
  createInitialSeedState,
  createUnifiedBookingInState,
  deleteAppointmentInState,
  deleteBarberInState,
  deleteClientInState,
  deleteCouponInState,
  deleteServiceInState,
  deleteTransactionInState,
  filterClientsCrm,
  filterTransactions,
  generateFinancialCsv,
  promoteAppointmentToChairInState,
  sendMessageInThreadInState,
  setReservationStageInState,
  startBarberThreadInState,
  toggleBlockedSlotInState,
  updateShopSettingsInState,
  upsertBarberInState,
  upsertClientInState,
  upsertCouponInState,
  upsertServiceInState,
} from './saas';

describe('NextCut SaaS zero-start & full CRUD domain logic', () => {
  it('starts 100% zeroed with empty collections, null active reservation, and $0 / 0% KPIs', () => {
    const zero = createInitialSeedState();
    assert.equal(zero.services.length, 0);
    assert.equal(zero.barbers.length, 0);
    assert.equal(zero.clients.length, 0);
    assert.equal(zero.coupons.length, 0);
    assert.equal(zero.appointments.length, 0);
    assert.equal(zero.transactions.length, 0);
    assert.equal(zero.notifications.length, 0);
    assert.equal(zero.chatThreads.length, 0);
    assert.equal(zero.activeReservation, null);
    assert.equal(zero.shop.rating, 0);
    assert.equal(zero.shop.reviewCount, 0);

    const kpis = calculateSaasKpis(zero);
    assert.equal(kpis.totalRevenue, 0);
    assert.equal(kpis.activeAppointmentsCount, 0);
    assert.equal(kpis.averageTicket, 0);
    assert.equal(kpis.occupancyRatePercent, 0);
    assert.equal(kpis.attendanceRatePercent, 0);

    const series = calculateWeeklyRevenueSeries(zero.transactions);
    assert.equal(series.length, 7);
    assert.ok(series.every((pt) => pt.amount === 0));
  });

  it('builds complete optional demo dataset via createDemoSeedState', () => {
    const demo = createDemoSeedState();
    assert.ok(demo.services.length >= 6);
    assert.ok(demo.barbers.length >= 4);
    assert.ok(demo.clients.length >= 5);
    assert.ok(demo.coupons.length >= 3);
    assert.ok(demo.chatThreads.length >= 2);
    assert.equal(demo.activeReservation?.stage, 'reservado');
  });

  it('updates shop profile settings and cascades shopName/address to barbers', () => {
    let state = createInitialSeedState();
    state = upsertBarberInState(state, {
      name: 'Carlos Mendes',
      shopName: state.shop.name,
      specialty: 'Degradê & Navalha',
      category: 'degrade',
      neighborhood: 'Centro',
      commissionPercent: 50,
      startingPrice: 30,
      nextAvailableSlot: 'Hoje · 10:00',
      status: 'available',
    });

    state = updateShopSettingsInState(state, {
      name: 'Barbearia Real Studio',
      tagline: 'Estilo clássico e moderno sob medida',
      address: 'Av. Brasil, 1200',
      cityState: 'São Paulo, SP',
      phone: '(11) 99999-1111',
      openHoursLabel: 'Seg–Sáb · 09:00 às 21:00',
      coordinates: { lat: -23.5505, lng: -46.6333 },
    });

    assert.equal(state.shop.name, 'Barbearia Real Studio');
    assert.equal(state.shop.address, 'Av. Brasil, 1200');
    assert.equal(state.barbers[0].shopName, 'Barbearia Real Studio');
    assert.equal(state.barbers[0].address, 'Av. Brasil, 1200');
  });

  it('supports full create, edit, and delete CRUD for services, coupons, clients, and barbers', () => {
    let state = createInitialSeedState();

    // Service CRUD
    state = upsertServiceInState(state, {
      name: 'Corte Blindado',
      shortName: 'Blindado',
      description: 'Acabamento geométrico',
      category: 'cortes',
      durationMinutes: 45,
      standardPrice: 40,
      vipPrice: 32,
      popular: true,
    });
    assert.equal(state.services.length, 1);
    const serviceId = state.services[0].id;

    state = upsertServiceInState(state, {
      id: serviceId,
      name: 'Corte Blindado Elite',
      shortName: 'Blindado Elite',
      description: 'Acabamento geométrico + hidratação',
      category: 'cortes',
      durationMinutes: 50,
      standardPrice: 45,
      vipPrice: 35,
      popular: true,
    });
    assert.equal(state.services[0].name, 'Corte Blindado Elite');
    assert.equal(state.services[0].standardPrice, 45);

    // Coupon CRUD
    state = upsertCouponInState(state, {
      code: 'BEMVINDO20',
      type: 'percent',
      value: 20,
      label: '20% OFF na primeira visita',
    });
    assert.equal(state.coupons.length, 1);
    const couponId = state.coupons[0].id;
    state = upsertCouponInState(state, {
      id: couponId,
      code: 'BEMVINDO25',
      type: 'percent',
      value: 25,
      label: '25% OFF',
    });
    assert.equal(state.coupons[0].code, 'BEMVINDO25');

    // Client CRUD
    state = upsertClientInState(state, {
      name: 'Rafael Moraes',
      email: 'rafael@nextcut.app',
      phone: '(85) 99811-0022',
      neighborhood: 'Aldeota',
      memberLevel: 'gold',
      points: 600,
      notes: 'Prefere máquina 1 nas laterais',
    });
    assert.equal(state.clients.length, 1);
    assert.equal(state.clients[0].points, 600);
    const clientId = state.clients[0].id;
    state = upsertClientInState(state, {
      id: clientId,
      name: 'Rafael Moraes Neto',
      email: 'rafael@nextcut.app',
      phone: '(85) 99811-0022',
      neighborhood: 'Meireles',
      memberLevel: 'platinum',
      points: 1600,
    });
    assert.equal(state.clients[0].name, 'Rafael Moraes Neto');
    assert.equal(state.clients[0].memberLevel, 'platinum');

    // Barber CRUD (refined profile fields)
    state = upsertBarberInState(state, {
      name: 'Diego Torres',
      shopName: 'Barbearia Real',
      specialty: 'Visagismo & Navalha',
      category: 'barba',
      neighborhood: 'Meireles',
      bio: 'Especialista em visagismo masculino e navalha clássica.',
      experienceYears: 7,
      workingHoursLabel: 'Ter–Sáb · 09:00 às 19:00',
      instagramHandle: '@diegotorres.barber',
      tags: ['Visagismo', 'Barba Terapia'],
      commissionPercent: 55,
      startingPrice: 30,
      nextAvailableSlot: 'Hoje · 17:00',
      status: 'available',
    });
    assert.equal(state.barbers.length, 1);
    assert.equal(state.barbers[0].experienceYears, 7);
    assert.equal(state.barbers[0].instagramHandle, '@diegotorres.barber');
    assert.deepEqual(state.barbers[0].tags, ['Visagismo', 'Barba Terapia']);

    // Delete CRUD checks
    state = deleteCouponInState(state, couponId);
    assert.equal(state.coupons.length, 0);
    state = deleteClientInState(state, clientId);
    assert.equal(state.clients.length, 0);
    state = deleteServiceInState(state, serviceId);
    assert.equal(state.services.length, 0);
    state = deleteBarberInState(state, state.barbers[0].id);
    assert.equal(state.barbers.length, 0);
  });

  it('builds a complete booking from zero state and updates CRM, active chair, appointments, and transactions', () => {
    let state = createInitialSeedState();

    state = upsertServiceInState(state, {
      name: 'Corte Degradê',
      shortName: 'Degrade',
      description: 'Degradê na zero + acabamento',
      category: 'cortes',
      durationMinutes: 40,
      standardPrice: 30,
      vipPrice: 24,
      popular: true,
    });
    state = upsertCouponInState(state, {
      code: 'ESTREAMENOR',
      type: 'fixed',
      value: 5,
      label: '-$5 de Boas-Vindas',
    });
    state = upsertBarberInState(state, {
      name: 'Marcos Vinicius',
      shopName: state.shop.name,
      specialty: 'Corte Degradê & Texturização',
      category: 'degrade',
      neighborhood: 'Centro',
      commissionPercent: 50,
      startingPrice: 30,
      nextAvailableSlot: 'Hoje · 14:00',
      status: 'available',
    });

    const summary = calculateDynamicCheckout(
      state.services,
      [state.services[0].id],
      'estreamenor',
      state.coupons
    );
    assert.equal(summary.subtotal, 30);
    assert.equal(summary.discount, 5);
    assert.equal(summary.total, 25);

    state = createUnifiedBookingInState(state, {
      clientName: 'Ana Paula',
      clientEmail: 'ana@nextcut.app',
      serviceIds: [state.services[0].id],
      barberId: state.barbers[0].id,
      dateLabel: '25 de Outubro, 2026',
      shortDateTimeLabel: '25 de Out - 14:30',
      timeLabel: '14:30',
      couponCode: 'ESTREAMENOR',
      paymentMethod: 'pix',
      source: 'client_app',
    });

    assert.equal(state.appointments.length, 1);
    assert.equal(state.transactions.length, 1);
    assert.equal(state.clients.length, 1);
    assert.equal(state.clients[0].points, 50);
    assert.equal(state.clients[0].memberLevel, 'silver');
    assert.equal(state.activeReservation?.stage, 'reservado');
    assert.equal(state.transactions[0].netAmount, 25);
    assert.equal(state.transactions[0].commissionAmount, 13);

    // Promote appointment -> active chair & finish
    const aptId = state.appointments[0].id;
    state = promoteAppointmentToChairInState(state, aptId);
    assert.equal(state.activeReservation?.stage, 'aguardo');

    state = setReservationStageInState(state, 'finalizado');
    assert.equal(state.activeReservation?.stage, 'finalizado');
    assert.equal(state.activeReservation?.attendance, 'presente');
    assert.equal(state.reservationsHistory.length, 1);

    // Clear notifications, delete appointment & transaction
    state = clearNotificationsInState(state);
    assert.equal(state.notifications.length, 0);
    state = deleteAppointmentInState(state, aptId);
    assert.equal(state.appointments.length, 0);
    state = deleteTransactionInState(state, state.transactions[0].id);
    assert.equal(state.transactions.length, 0);
  });

  it('starts barber chat threads from zero and supports bidirectional messages, slots, KPIs, and CSV', () => {
    let state = createDemoSeedState();
    const kpis = calculateSaasKpis(state);
    assert.ok(kpis.totalRevenue > 0);
    assert.ok(kpis.averageTicket > 0);

    const commissions = calculateBarberCommissions(
      state.transactions,
      state.barbers
    );
    assert.equal(commissions.length, state.barbers.length);

    const diamondClients = filterClientsCrm(state.clients, '', 'diamond');
    assert.equal(diamondClients.length, 1);

    const pixTxs = filterTransactions(state.transactions, 'pix', 'paid', '');
    assert.ok(pixTxs.length >= 1);

    const csv = generateFinancialCsv(state.transactions);
    assert.ok(csv.startsWith('"ID"') || csv.startsWith('ID,Cliente'));

    state = toggleBlockedSlotInState(state, '11:00');
    assert.ok(state.blockedTimeSlots.includes('11:00'));

    // Start new barber thread & send messages from both user and shop
    state = { ...state, chatThreads: [] };
    const started = startBarberThreadInState(state, state.barbers[0].id);
    state = started.state;
    assert.equal(state.chatThreads.length, 1);

    state = sendMessageInThreadInState(
      state,
      started.threadId,
      'Chego em 5 minutos!',
      'user'
    );
    state = sendMessageInThreadInState(
      state,
      started.threadId,
      'Combinado, aguardamos você!',
      'shop'
    );
    assert.equal(state.chatThreads[0].messages.length, 3);
    assert.equal(state.chatThreads[0].messages[1].sender, 'user');
    assert.equal(state.chatThreads[0].messages[2].sender, 'shop');
  });
});
