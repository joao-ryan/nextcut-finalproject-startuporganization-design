import test from 'node:test';
import assert from 'node:assert/strict';
import {
  BARBER_BANNER_SLIDES,
  INITIAL_APPOINTMENTS,
  PROMO_BANNERS,
  createAppointment,
  cycleCarouselIndex,
  filterAppointmentsByStatus,
  filterHomeAppointments,
  toggleAppointmentReminder,
  updateAppointmentStatus,
} from './booking';

test('barber and promo banner collections have complete assets', () => {
  assert.equal(BARBER_BANNER_SLIDES.length, 5);
  assert.equal(PROMO_BANNERS.length, 3);
  assert.equal(
    BARBER_BANNER_SLIDES[0].imageSrc,
    '/assets/aistudio/barber1_d11200ba.png'
  );
});

test('cycleCarouselIndex wraps forward and backward safely', () => {
  assert.equal(cycleCarouselIndex(0, 5, 1), 1);
  assert.equal(cycleCarouselIndex(4, 5, 1), 0);
  assert.equal(cycleCarouselIndex(0, 5, -1), 4);
  assert.equal(cycleCarouselIndex(2, 5, -1), 1);
});

test('filterAppointmentsByStatus filters by tab status and search query', () => {
  const scheduled = filterAppointmentsByStatus(INITIAL_APPOINTMENTS, 'scheduled');
  assert.equal(scheduled.length, 2);

  const waiting = filterAppointmentsByStatus(INITIAL_APPOINTMENTS, 'waiting');
  assert.equal(waiting.length, 1);
  assert.equal(waiting[0].id, 'apt-3');

  const queryMatch = filterAppointmentsByStatus(
    INITIAL_APPOINTMENTS,
    'scheduled',
    'Hidratação'
  );
  assert.equal(queryMatch.length, 1);
  assert.equal(queryMatch[0].id, 'apt-2');
});

test('filterHomeAppointments excludes canceled items and filters by category', () => {
  const allActive = filterHomeAppointments(INITIAL_APPOINTMENTS, 'all');
  assert.equal(allActive.length, 3);

  const onlyCortes = filterHomeAppointments(INITIAL_APPOINTMENTS, 'cortes');
  assert.equal(onlyCortes.length, 1);
  assert.equal(onlyCortes[0].id, 'apt-1');
});

test('toggleAppointmentReminder, createAppointment, and updateAppointmentStatus mutate cleanly', () => {
  const toggled = toggleAppointmentReminder(INITIAL_APPOINTMENTS, 'apt-1');
  assert.equal(toggled.find((i) => i.id === 'apt-1')?.reminderEnabled, false);

  const created = createAppointment(toggled, {
    serviceName: 'Corte Degradê - Clássico',
    specialistName: 'A. Walker',
    dateLabel: '28 de Outubro, 2026',
    timeLabel: '15:30',
    category: 'cortes',
    imageSrc: '/assets/aistudio/barber2_c26ef8c6.png',
  });
  assert.equal(created.length, INITIAL_APPOINTMENTS.length + 1);
  assert.equal(created[0].status, 'scheduled');
  assert.equal(created[0].timeLabel, '15:30');

  const canceled = updateAppointmentStatus(created, created[0].id, 'canceled');
  assert.equal(canceled[0].status, 'canceled');
});
