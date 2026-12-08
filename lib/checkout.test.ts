import test from 'node:test';
import assert from 'node:assert/strict';
import {
  CHECKOUT_SERVICES,
  DEFAULT_TIME_SLOTS,
  calculateCheckoutSummary,
  formatAppointmentDateLabel,
  generateCalendarDays,
  validateAndApplyCoupon,
} from './checkout';

test('CHECKOUT_SERVICES catalog contains all services from prototype', () => {
  assert.equal(CHECKOUT_SERVICES.length >= 4, true);
  const degrade = CHECKOUT_SERVICES.find((s) => s.id === 'degrade');
  const barba = CHECKOUT_SERVICES.find((s) => s.id === 'barba');
  assert.ok(degrade);
  assert.ok(barba);
  assert.equal(degrade.price, 20);
  assert.equal(barba.price, 10);
});

test('calculateCheckoutSummary computes subtotal and prototype default total accurately', () => {
  // Prototype shows Corte Degradê ($20) + Barba ($10) = $30
  const summary = calculateCheckoutSummary(['degrade', 'barba']);
  assert.equal(summary.subtotal, 30);
  assert.equal(summary.discount, 0);
  assert.equal(summary.total, 30);
  assert.equal(summary.items.length, 2);
});

test('calculateCheckoutSummary applies DISC20PERCEN coupon discount of -$5', () => {
  // Prototype Detail & Invoice show: Corte Degradê ($20) + Barba ($10) - Cupom de Desconto ($5) = $25
  const summary = calculateCheckoutSummary(['degrade', 'barba'], 'DISC20PERCEN');
  assert.equal(summary.subtotal, 30);
  assert.equal(summary.discount, 5);
  assert.equal(summary.total, 25);
  assert.ok(summary.appliedCoupon);
  assert.equal(summary.appliedCoupon.code, 'DISC20PERCEN');
});

test('validateAndApplyCoupon handles invalid, blank, and case-insensitive coupons', () => {
  assert.equal(validateAndApplyCoupon('', 30), null);
  assert.equal(validateAndApplyCoupon('INVALIDCODE', 30), null);
  const lower = validateAndApplyCoupon('disc20percen', 30);
  assert.ok(lower);
  assert.equal(lower.code, 'DISC20PERCEN');
  assert.equal(lower.value, 5);
});

test('generateCalendarDays produces valid days for October 2026', () => {
  const days = generateCalendarDays(2026, 9);
  assert.equal(days.length >= 35, true);
  const currentMonthDays = days.filter((d) => d.isCurrentMonth);
  assert.equal(currentMonthDays.length, 31);
  assert.equal(currentMonthDays[0].day, 1);
  assert.equal(currentMonthDays[14].day, 15);
});

test('formatAppointmentDateLabel produces clean human-readable date and time', () => {
  const label = formatAppointmentDateLabel(15, '10:50', 'Outubro', 2026);
  assert.ok(label.includes('15 de Outubro'));
  assert.ok(label.includes('10:50'));
});

test('DEFAULT_TIME_SLOTS contains active and disabled slots matching prototype', () => {
  assert.equal(DEFAULT_TIME_SLOTS.length, 12);
  const slot0800 = DEFAULT_TIME_SLOTS.find((s) => s.time === '08:00');
  const slot0900 = DEFAULT_TIME_SLOTS.find((s) => s.time === '09:00');
  assert.equal(slot0800?.available, true);
  assert.equal(slot0900?.available, false);
});
