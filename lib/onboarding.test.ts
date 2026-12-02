import test from 'node:test';
import assert from 'node:assert/strict';
import {
  ONBOARDING_SLIDES,
  advanceOnboardingStage,
  getInitialStage,
  getSlideByStage,
  getSlideIndex,
  goToSlideIndex,
  resolveSwipeDirection,
  retreatOnboardingStage,
} from './onboarding';

test('getInitialStage respects autostart and stored completion', () => {
  assert.equal(getInitialStage(false, false), 'splash');
  assert.equal(getInitialStage(true, false), 'complete');
  assert.equal(getInitialStage(false, true), 'complete');
});

test('advanceOnboardingStage progresses sequentially through all 4 onboarding screens', () => {
  let stage = getInitialStage(false);
  assert.equal(stage, 'splash');

  stage = advanceOnboardingStage(stage);
  assert.equal(stage, 'slide-1');

  stage = advanceOnboardingStage(stage);
  assert.equal(stage, 'slide-2');

  stage = advanceOnboardingStage(stage);
  assert.equal(stage, 'slide-3');

  stage = advanceOnboardingStage(stage);
  assert.equal(stage, 'complete');

  stage = advanceOnboardingStage(stage);
  assert.equal(stage, 'complete');
});

test('retreatOnboardingStage navigates backward cleanly without returning to splash', () => {
  assert.equal(retreatOnboardingStage('slide-3'), 'slide-2');
  assert.equal(retreatOnboardingStage('slide-2'), 'slide-1');
  assert.equal(retreatOnboardingStage('slide-1'), 'slide-1');
  assert.equal(retreatOnboardingStage('splash'), 'splash');
  assert.equal(retreatOnboardingStage('complete'), 'slide-3');
});

test('goToSlideIndex clamps bounds and resolves matching slide data', () => {
  assert.equal(goToSlideIndex(-2), 'slide-1');
  assert.equal(goToSlideIndex(0), 'slide-1');
  assert.equal(goToSlideIndex(1), 'slide-2');
  assert.equal(goToSlideIndex(2), 'slide-3');
  assert.equal(goToSlideIndex(9), 'slide-3');

  assert.equal(ONBOARDING_SLIDES.length, 3);
  assert.equal(getSlideIndex('splash'), -1);
  assert.equal(getSlideIndex('slide-2'), 1);
  assert.equal(getSlideByStage('slide-1')?.title, 'Bem-Vindo ao Sistema');
  assert.equal(getSlideByStage('slide-2')?.title, 'Procurando um Serviço?');
  assert.equal(getSlideByStage('slide-3')?.title, 'Tudo nas suas mãos');
});

test('resolveSwipeDirection detects horizontal swipe thresholds', () => {
  assert.equal(resolveSwipeDirection(-60), 'next');
  assert.equal(resolveSwipeDirection(60), 'prev');
  assert.equal(resolveSwipeDirection(-20), null);
  assert.equal(resolveSwipeDirection(20), null);
});
