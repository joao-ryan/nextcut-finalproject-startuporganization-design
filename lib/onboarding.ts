export type OnboardingStage =
  | 'splash'
  | 'slide-1'
  | 'slide-2'
  | 'slide-3'
  | 'complete';

export interface OnboardingSlide {
  id: 'slide-1' | 'slide-2' | 'slide-3';
  index: number;
  title: string;
  description: string;
  ctaLabel: string;
  imageSrc: string;
  imageAlt: string;
  portraitAlign: 'center' | 'right';
}

export const ONBOARDING_STORAGE_KEY = 'nextcut_onboarding_completed';

export const ONBOARDING_SLIDES: readonly OnboardingSlide[] = [
  {
    id: 'slide-1',
    index: 0,
    title: 'Bem-Vindo ao Sistema',
    description:
      'Encontre a melhor experiência de higiene na sua cidade com apenas um toque! Não perca o corte de cabelo ou o tratamento dos seus sonhos. Vamos começar agora!',
    ctaLabel: 'Vamos Começar',
    imageSrc: '/assets/aistudio/homem1_4557f882.png',
    imageAlt: 'Barbeiro sorrindo segurando tesoura profissional',
    portraitAlign: 'right',
  },
  {
    id: 'slide-2',
    index: 1,
    title: 'Procurando um Serviço?',
    description:
      'Encontre a melhor barbearia ao seu redor em segundos, marque uma consulta e desfrute da melhor experiência de higiene.',
    ctaLabel: 'Vamos Começar',
    imageSrc: '/assets/aistudio/homem2_b16977f3.png',
    imageAlt: 'Barbeiro pensativo segurando máquina de corte e cartão',
    portraitAlign: 'center',
  },
  {
    id: 'slide-3',
    index: 2,
    title: 'Tudo nas suas mãos',
    description:
      'Com NextCut, encontre barbearias de alta qualidade, veja avaliações e marque consultas facilmente. Consiga uma aparência confiante!',
    ctaLabel: 'Vamos Começar',
    imageSrc: '/assets/aistudio/homem3_5f1ea4b5.png',
    imageAlt: 'Barbeiro barbudo sorrindo e apontando para smartphone',
    portraitAlign: 'right',
  },
] as const;

const STAGE_ORDER: readonly OnboardingStage[] = [
  'splash',
  'slide-1',
  'slide-2',
  'slide-3',
  'complete',
];

export function getInitialStage(
  autostart: boolean,
  alreadyCompleted = false
): OnboardingStage {
  if (autostart || alreadyCompleted) {
    return 'complete';
  }
  return 'splash';
}

export function advanceOnboardingStage(
  current: OnboardingStage
): OnboardingStage {
  const idx = STAGE_ORDER.indexOf(current);
  if (idx === -1 || idx >= STAGE_ORDER.length - 1) {
    return 'complete';
  }
  return STAGE_ORDER[idx + 1];
}

export function retreatOnboardingStage(
  current: OnboardingStage
): OnboardingStage {
  if (current === 'splash' || current === 'slide-1') {
    return current;
  }
  if (current === 'complete') {
    return 'slide-3';
  }
  const idx = STAGE_ORDER.indexOf(current);
  return idx > 1 ? STAGE_ORDER[idx - 1] : 'slide-1';
}

export function goToSlideIndex(index: number): OnboardingStage {
  const clamped = Math.max(0, Math.min(ONBOARDING_SLIDES.length - 1, index));
  return ONBOARDING_SLIDES[clamped].id;
}

export function getSlideByStage(
  stage: OnboardingStage
): OnboardingSlide | null {
  return ONBOARDING_SLIDES.find((slide) => slide.id === stage) ?? null;
}

export function getSlideIndex(stage: OnboardingStage): number {
  const slide = getSlideByStage(stage);
  return slide ? slide.index : -1;
}

export function resolveSwipeDirection(
  deltaX: number,
  threshold = 48
): 'next' | 'prev' | null {
  if (deltaX <= -threshold) {
    return 'next';
  }
  if (deltaX >= threshold) {
    return 'prev';
  }
  return null;
}
