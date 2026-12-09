import test from 'node:test';
import assert from 'node:assert/strict';
import {
  BARBER_PROFILES,
  INITIAL_ACTIVE_RESERVATION,
  INITIAL_RESERVATION_HISTORY,
  PRICING_SERVICES,
  advanceReservationStage,
  calculateAttendanceSummary,
  filterBarberProfiles,
  filterPricingServices,
  getStageAttendanceStatus,
  getStageStatusSummary,
  submitReservationReview,
  toggleFeedbackTag,
} from './reservations';

test('advanceReservationStage steps sequentially through all 4 prototype stages', () => {
  assert.equal(advanceReservationStage('reservado'), 'aguardo');
  assert.equal(advanceReservationStage('aguardo'), 'processo');
  assert.equal(advanceReservationStage('processo'), 'finalizado');
  assert.equal(advanceReservationStage('finalizado'), 'finalizado');
});

test('getStageStatusSummary identifies in-progress vs finished haircut accurately', () => {
  const inProgress = getStageStatusSummary('processo');
  assert.equal(inProgress.isCutInProgress, true);
  assert.equal(inProgress.isCutDone, false);

  const finished = getStageStatusSummary('finalizado');
  assert.equal(finished.isCutInProgress, false);
  assert.equal(finished.isCutDone, true);

  assert.equal(getStageAttendanceStatus('processo'), 'em_andamento');
  assert.equal(getStageAttendanceStatus('finalizado'), 'presente');
});

test('toggleFeedbackTag and submitReservationReview persist rating and tags cleanly', () => {
  const added = toggleFeedbackTag(['Maravilhoso'], 'Ótimo Serviço');
  assert.deepEqual(added, ['Maravilhoso', 'Ótimo Serviço']);

  const removed = toggleFeedbackTag(added, 'Maravilhoso');
  assert.deepEqual(removed, ['Ótimo Serviço']);

  const updated = submitReservationReview(
    INITIAL_RESERVATION_HISTORY,
    'hist-1',
    5,
    ['Maravilhoso', 'Recomendo'],
    'Corte impecável e atendimento pontual.'
  );
  const reviewed = updated.find((item) => item.id === 'hist-1');
  assert.ok(reviewed?.userReview);
  assert.equal(reviewed?.rating, 5);
  assert.deepEqual(reviewed?.userReview?.tags, ['Maravilhoso', 'Recomendo']);
});

test('filterPricingServices and filterBarberProfiles filter by category and query', () => {
  const barbaPricing = filterPricingServices(PRICING_SERVICES, 'barba');
  assert.equal(barbaPricing.length >= 2, true);
  assert.equal(
    barbaPricing.every((item) => item.category === 'barba'),
    true
  );

  const marcosSearch = filterBarberProfiles(BARBER_PROFILES, 'Marcos');
  assert.equal(marcosSearch.length, 1);
  assert.equal(marcosSearch[0].name, 'Marcos Vinicius');
});

test('calculateAttendanceSummary computes presence rate and total spent across history', () => {
  const summary = calculateAttendanceSummary(INITIAL_RESERVATION_HISTORY);
  assert.equal(summary.totalVisits, 4);
  assert.equal(summary.presentCount, 4);
  assert.equal(summary.attendanceRatePercent, 100);
  assert.equal(summary.totalSpent, 25 + 45 + 30 + 20);
  assert.equal(INITIAL_ACTIVE_RESERVATION.total, 25);
});
