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
      'Encontre a melhor experiência de barbearia e estilo na sua cidade com apenas um toque! Reserve seu horário com especialistas premiados.',
    ctaLabel: 'Vamos Começar',
    imageSrc: '/assets/aistudio/imagem1introdu__o_563e6409.png',
    imageAlt: 'Barbeiro profissional sorridente segurando tesoura na barbearia',
    portraitAlign: 'center',
  },
  {
    id: 'slide-2',
    index: 1,
    title: 'Procurando um Serviço?',
    description:
      'Encontre a barbearia ideal em segundos, selecione serviços exclusivos, utilize cupons e tenha pagamentos e agendamentos simplificados.',
    ctaLabel: 'Vamos Começar',
    imageSrc: '/assets/aistudio/imagem2introducao_8929af2c.png',
    imageAlt: 'Barbeiro especialista com máquina de acabamento e cartão NextCut',
    portraitAlign: 'center',
  },
  {
    id: 'slide-3',
    index: 2,
    title: 'Tudo nas suas mãos',
    description:
      'Acompanhe sua cadeira em tempo real, veja a rota no mapa, converse com seu barbeiro e garanta sempre sua melhor versão.',
    ctaLabel: 'Vamos Começar',
    imageSrc: '/assets/aistudio/imagem3introducao_a64effdf.png',
    imageAlt: 'Barbeiro animado apontando para o smartphone com catálogo de serviços',
    portraitAlign: 'center',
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
