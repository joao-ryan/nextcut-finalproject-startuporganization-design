'use client';

import { useEffect, useRef, useState } from 'react';
import Image from 'next/image';
import { AnimatePresence, MotionConfig, motion } from 'motion/react';
import {
  ArrowRight,
  CheckCircle2,
  ChevronLeft,
  RotateCcw,
  Scissors,
} from 'lucide-react';
import {
  ONBOARDING_SLIDES,
  ONBOARDING_STORAGE_KEY,
  OnboardingStage,
  advanceOnboardingStage,
  getInitialStage,
  getSlideByStage,
  goToSlideIndex,
  resolveSwipeDirection,
  retreatOnboardingStage,
} from '@/lib/onboarding';
import PWAInstallButton from '@/components/PWAInstallButton';

interface OnboardingFlowProps {
  initialAutostart?: boolean;
  onComplete?: () => void;
}

const SPLASH_DURATION_MS = 2800;

export default function OnboardingFlow({
  initialAutostart = false,
  onComplete,
}: OnboardingFlowProps) {
  const [stage, setStage] = useState<OnboardingStage>(() =>
    getInitialStage(initialAutostart, false)
  );
  const [direction, setDirection] = useState<1 | -1>(1);
  const [failedImages, setFailedImages] = useState<Record<string, boolean>>({});
  const pointerStartX = useRef<number | null>(null);

  useEffect(() => {
    if (stage !== 'splash' || initialAutostart) {
      return;
    }
    const timer = window.setTimeout(() => {
      setDirection(1);
      setStage('slide-1');
    }, SPLASH_DURATION_MS);

    return () => window.clearTimeout(timer);
  }, [stage, initialAutostart]);

  const markCompleted = () => {
    try {
      window.localStorage.setItem(ONBOARDING_STORAGE_KEY, 'true');
    } catch {
      // Ignore storage failures in restricted contexts
    }
  };

  const handleNext = () => {
    setDirection(1);
    const next = advanceOnboardingStage(stage);
    if (next === 'complete') {
      markCompleted();
      if (onComplete) {
        onComplete();
        return;
      }
    }
    setStage(next);
  };

  const handleBack = () => {
    setDirection(-1);
    setStage((prev) => retreatOnboardingStage(prev));
  };

  const handleSkip = () => {
    setDirection(1);
    markCompleted();
    if (onComplete) {
      onComplete();
      return;
    }
    setStage('complete');
  };

  const handleRestart = () => {
    try {
      window.localStorage.removeItem(ONBOARDING_STORAGE_KEY);
    } catch {
      // Ignore storage failures
    }
    setDirection(-1);
    setStage('splash');
  };

  const handleSelectSlide = (index: number) => {
    const currentSlide = getSlideByStage(stage);
    if (currentSlide) {
      setDirection(index >= currentSlide.index ? 1 : -1);
    } else {
      setDirection(1);
    }
    setStage(goToSlideIndex(index));
  };

  const handlePointerDown = (e: React.PointerEvent<HTMLElement>) => {
    pointerStartX.current = e.clientX;
  };

  const handlePointerUp = (e: React.PointerEvent<HTMLElement>) => {
    if (pointerStartX.current === null) return;
    const deltaX = e.clientX - pointerStartX.current;
    pointerStartX.current = null;
    const swipe = resolveSwipeDirection(deltaX);
    if (swipe === 'next') {
      handleNext();
    } else if (swipe === 'prev') {
      handleBack();
    }
  };

  const handleImageError = (src: string) => {
    setFailedImages((prev) => ({ ...prev, [src]: true }));
  };

  const currentSlide = getSlideByStage(stage);

  return (
    <MotionConfig reducedMotion="user">
      <main
        className="min-h-[100dvh] w-full overflow-x-hidden"
        data-stage={stage}
      >
        {stage === 'splash' && (
          <section
            aria-label="Tela inicial NextCut"
            className="min-h-[100dvh] w-full flex flex-col items-center justify-between px-6 py-10 relative overflow-hidden"
            style={{
              background:
                'radial-gradient(circle at 50% 44%, #1A247E 0%, #10165C 48%, #080B2E 100%)',
            }}
          >
            <div className="w-full max-w-6xl flex items-center justify-end">
              <div className="hidden lg:block">
                <PWAInstallButton variant="dark" compact />
              </div>
            </div>

            <motion.div
              initial={{ opacity: 0, scale: 0.96 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ duration: 0.35, ease: [0.16, 1, 0.3, 1] }}
              className="flex flex-col items-center text-center max-w-xl"
            >
              <button
                type="button"
                onClick={handleNext}
                aria-label="Iniciar NextCut"
                className="group flex flex-col items-center focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#2D8AF8] rounded-3xl p-4 cursor-pointer"
              >
                {!failedImages['/assets/aistudio/Group_1194_155cb884.png'] ? (
                  <Image
                    src="/assets/aistudio/Group_1194_155cb884.png"
                    alt="NextCut — Agendamento Inteligente"
                    width={260}
                    height={260}
                    priority
                    referrerPolicy="no-referrer"
                    onError={() =>
                      handleImageError('/assets/aistudio/Group_1194_155cb884.png')
                    }
                    className="w-52 h-52 lg:w-64 lg:h-64 object-contain transition-transform duration-200 group-hover:scale-[1.03] group-active:scale-[0.98]"
                  />
                ) : (
                  <div className="w-52 h-52 rounded-3xl bg-white/5 border border-white/10 flex flex-col items-center justify-center gap-3">
                    <Scissors className="w-12 h-12 text-[#2D8AF8]" />
                    <span className="font-display text-2xl font-bold text-white">
                      NextCut
                    </span>
                  </div>
                )}
              </button>

              <div className="hidden lg:flex flex-col items-center mt-2">
                <h1 className="font-display text-2xl font-bold text-white text-balance">
                  Agendamento inteligente para barbearias e beleza
                </h1>
                <p className="mt-2.5 text-sm text-[#C7CDD7] max-w-md leading-relaxed">
                  Experiência integrada para navegador web e aplicativo Android.
                </p>
                <button
                  type="button"
                  onClick={handleNext}
                  className="mt-7 inline-flex items-center justify-center gap-2 h-12 px-8 rounded-[10px] font-semibold text-[15px] text-white shadow-[0_8px_24px_rgba(22,77,168,0.4)] hover:brightness-110 active:scale-[0.985] transition-all cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white"
                  style={{
                    background:
                      'linear-gradient(180deg, #2D8AF8 0%, #164DA8 100%)',
                  }}
                >
                  <span>Iniciar Apresentação</span>
                  <ArrowRight className="w-4 h-4" aria-hidden="true" />
                </button>
              </div>
            </motion.div>

            <div className="flex flex-col items-center gap-3 w-full">
              <div className="lg:hidden w-28 h-1 rounded-full bg-white/85" />
            </div>
          </section>
        )}

        {currentSlide && (
          <>
            {/* Mobile / Android PWA Viewport (< 1024px) */}
            <section
              aria-label={`Etapa ${currentSlide.index + 1} de 3: ${currentSlide.title}`}
              onPointerDown={handlePointerDown}
              onPointerUp={handlePointerUp}
              className="lg:hidden h-[100dvh] w-full flex flex-col justify-between bg-[#ECEFF3] overflow-hidden relative select-none touch-pan-y"
            >
              <div className="relative z-20 flex items-center justify-between px-3 pt-3">
                {currentSlide.index > 0 ? (
                  <button
                    type="button"
                    onClick={handleBack}
                    aria-label="Voltar para etapa anterior"
                    className="min-w-[44px] min-h-[44px] flex items-center justify-center rounded-xl text-[#262B35]/75 hover:text-[#262B35] hover:bg-black/5 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#2478E6]"
                  >
                    <ChevronLeft className="w-5 h-5" aria-hidden="true" />
                  </button>
                ) : (
                  <div className="w-[44px] h-[44px]" aria-hidden="true" />
                )}

                <button
                  type="button"
                  onClick={handleSkip}
                  className="min-h-[44px] px-3 text-xs font-medium text-[#262B35]/70 hover:text-[#262B35] transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#2478E6] rounded-lg"
                >
                  Pular
                </button>
              </div>

              <div className="relative flex-1 flex items-end justify-center overflow-hidden -mb-8">
                <AnimatePresence mode="wait" initial={false}>
                  <motion.div
                    key={currentSlide.id}
                    initial={{ opacity: 0, x: direction * 28 }}
                    animate={{ opacity: 1, x: 0 }}
                    exit={{ opacity: 0, x: direction * -28 }}
                    transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
                    className={`w-full h-full flex items-end ${
                      currentSlide.portraitAlign === 'right'
                        ? 'justify-end'
                        : 'justify-center'
                    }`}
                  >
                    {!failedImages[currentSlide.imageSrc] ? (
                      <Image
                        src={currentSlide.imageSrc}
                        alt={currentSlide.imageAlt}
                        width={412}
                        height={580}
                        priority
                        referrerPolicy="no-referrer"
                        onError={() => handleImageError(currentSlide.imageSrc)}
                        className="h-full max-h-[590px] w-auto object-contain object-bottom pointer-events-none select-none"
                      />
                    ) : (
                      <div className="w-64 h-80 mb-10 mx-auto rounded-3xl bg-[#DFE4EC] flex flex-col items-center justify-center gap-3 text-[#262B35]/60">
                        <Scissors className="w-10 h-10" />
                        <span className="text-xs font-medium text-center px-4">
                          {currentSlide.imageAlt}
                        </span>
                      </div>
                    )}
                  </motion.div>
                </AnimatePresence>
              </div>

              <div className="relative z-10 mx-3.5 rounded-t-[26px] bg-[#262B35] px-6 pt-6 pb-4 text-white shadow-[0_-10px_28px_rgba(15,23,42,0.14)]">
                <AnimatePresence mode="wait" initial={false}>
                  <motion.div
                    key={`${currentSlide.id}-copy`}
                    initial={{ opacity: 0, y: 6 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -6 }}
                    transition={{ duration: 0.18, ease: [0.16, 1, 0.3, 1] }}
                  >
                    <h1 className="font-display text-[22px] leading-[1.2] font-bold tracking-[-0.01em] text-white text-balance">
                      {currentSlide.title}
                    </h1>
                    <p className="mt-2.5 text-[13px] leading-[1.52] text-[#C7CDD7]">
                      {currentSlide.description}
                    </p>
                  </motion.div>
                </AnimatePresence>

                <div
                  className="mt-3 flex items-center justify-center gap-1"
                  role="tablist"
                  aria-label="Progresso da introdução"
                >
                  {ONBOARDING_SLIDES.map((item) => {
                    const isActive = item.id === currentSlide.id;
                    return (
                      <button
                        key={item.id}
                        type="button"
                        role="tab"
                        aria-selected={isActive}
                        aria-label={`Etapa ${item.index + 1}: ${item.title}`}
                        onClick={() => handleSelectSlide(item.index)}
                        className="min-h-[44px] px-1.5 flex items-center justify-center cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#2D8AF8] rounded-md"
                      >
                        <span
                          className={`block h-1.5 rounded-full transition-all duration-200 ${
                            isActive
                              ? 'w-6 bg-[#2478E6]'
                              : 'w-1.5 bg-white/90 hover:bg-white'
                          }`}
                        />
                      </button>
                    );
                  })}
                </div>

                <button
                  type="button"
                  onClick={handleNext}
                  className="mt-1 w-full h-12 rounded-[10px] font-display font-semibold text-[15px] text-white flex items-center justify-center shadow-[0_6px_18px_rgba(22,77,168,0.35)] active:scale-[0.985] transition-transform cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white"
                  style={{
                    background:
                      'linear-gradient(180deg, #2D8AF8 0%, #164DA8 100%)',
                  }}
                >
                  {currentSlide.ctaLabel}
                </button>

                <div className="w-28 h-1 rounded-full bg-white/85 mx-auto mt-4" />
              </div>
            </section>

            {/* Desktop SaaS Web Viewport (>= 1024px) */}
            <section
              aria-label={`Introdução NextCut etapa ${currentSlide.index + 1} de 3`}
              className="hidden lg:grid lg:grid-cols-12 min-h-screen w-full"
            >
              <div className="lg:col-span-5 bg-[#262B35] text-white flex flex-col justify-between px-12 py-10 xl:px-16 xl:py-12">
                <div className="flex items-center justify-between gap-4">
                  <button
                    type="button"
                    onClick={handleRestart}
                    aria-label="Voltar para tela inicial NextCut"
                    className="flex items-center cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#2D8AF8] rounded-lg overflow-hidden h-16"
                  >
                    <Image
                      src="/assets/aistudio/Group_1194_155cb884.png"
                      alt="NextCut"
                      width={128}
                      height={128}
                      referrerPolicy="no-referrer"
                      className="h-24 w-auto object-contain -ml-2"
                    />
                  </button>

                  <button
                    type="button"
                    onClick={handleSkip}
                    className="min-h-[44px] px-3 text-sm font-medium text-[#C7CDD7] hover:text-white transition-colors cursor-pointer whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#2D8AF8] rounded-lg"
                  >
                    Pular introdução
                  </button>
                </div>

                <div className="my-auto py-8">
                  <div className="text-xs font-medium tracking-wider text-[#6BA8FF] tabular-nums">
                    0{currentSlide.index + 1} / 03
                  </div>

                  <AnimatePresence mode="wait" initial={false}>
                    <motion.div
                      key={`${currentSlide.id}-desktop-copy`}
                      initial={{ opacity: 0, y: 8 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, y: -8 }}
                      transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
                    >
                      <h1 className="mt-3 font-display text-[clamp(2rem,2.7vw,2.65rem)] font-bold leading-[1.15] tracking-[-0.02em] text-white text-balance">
                        {currentSlide.title}
                      </h1>
                      <p className="mt-4 text-base leading-[1.65] text-[#C7CDD7] max-w-md">
                        {currentSlide.description}
                      </p>
                    </motion.div>
                  </AnimatePresence>

                  <div
                    className="mt-7 flex items-center gap-2"
                    role="tablist"
                    aria-label="Selecionar etapa da introdução"
                  >
                    {ONBOARDING_SLIDES.map((item) => {
                      const isActive = item.id === currentSlide.id;
                      return (
                        <button
                          key={item.id}
                          type="button"
                          role="tab"
                          aria-selected={isActive}
                          aria-label={`Etapa ${item.index + 1}: ${item.title}`}
                          onClick={() => handleSelectSlide(item.index)}
                          className="min-h-[44px] px-1 flex items-center justify-center cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#2D8AF8] rounded-md"
                        >
                          <span
                            className={`block h-1.5 rounded-full transition-all duration-200 ${
                              isActive
                                ? 'w-8 bg-[#2478E6]'
                                : 'w-2 bg-white/80 hover:bg-white'
                            }`}
                          />
                        </button>
                      );
                    })}
                  </div>

                  <div className="mt-5 flex items-center gap-3">
                    {currentSlide.index > 0 && (
                      <button
                        type="button"
                        onClick={handleBack}
                        className="h-12 px-5 rounded-[10px] border border-white/15 text-sm font-medium text-[#C7CDD7] hover:text-white hover:bg-white/5 transition-colors cursor-pointer whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#2D8AF8]"
                      >
                        Voltar
                      </button>
                    )}

                    <button
                      type="button"
                      onClick={handleNext}
                      className="h-12 px-8 flex-1 max-w-xs rounded-[10px] font-display font-semibold text-[15px] text-white flex items-center justify-center shadow-[0_8px_24px_rgba(22,77,168,0.35)] hover:brightness-110 active:scale-[0.985] transition-all cursor-pointer whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white"
                      style={{
                        background:
                          'linear-gradient(180deg, #2D8AF8 0%, #164DA8 100%)',
                      }}
                    >
                      {currentSlide.ctaLabel}
                    </button>
                  </div>
                </div>

                <div className="pt-6 border-t border-white/10 flex items-center justify-between gap-4">
                  <span className="text-xs text-[#C7CDD7]">
                    Web SaaS · Aplicativo Android
                  </span>
                  <PWAInstallButton variant="dark" compact />
                </div>
              </div>

              <div
                className="lg:col-span-7 relative flex flex-col justify-end items-center overflow-hidden"
                style={{
                  background:
                    'radial-gradient(circle at 50% 45%, #F6F8FB 0%, #ECEFF3 68%, #DFE4EC 100%)',
                }}
              >
                <div className="w-full flex-1 flex items-end justify-center pt-10 px-10 overflow-hidden">
                  <div className="w-full max-w-[460px] h-[82vh] max-h-[680px] rounded-t-[36px] bg-[#E6EAF0] border-x border-t border-[#262B35]/8 shadow-[0_12px_40px_rgba(15,23,42,0.06)] flex items-end overflow-hidden">
                    <AnimatePresence mode="wait" initial={false}>
                      <motion.div
                        key={`${currentSlide.id}-desktop-visual`}
                        initial={{ opacity: 0, x: direction * 32 }}
                        animate={{ opacity: 1, x: 0 }}
                        exit={{ opacity: 0, x: direction * -32 }}
                        transition={{ duration: 0.22, ease: [0.16, 1, 0.3, 1] }}
                        className={`w-full h-full flex items-end ${
                          currentSlide.portraitAlign === 'right'
                            ? 'justify-end'
                            : 'justify-center'
                        }`}
                      >
                        {!failedImages[currentSlide.imageSrc] ? (
                          <Image
                            src={currentSlide.imageSrc}
                            alt={currentSlide.imageAlt}
                            width={480}
                            height={680}
                            priority
                            referrerPolicy="no-referrer"
                            onError={() =>
                              handleImageError(currentSlide.imageSrc)
                            }
                            className="h-[92%] w-auto object-contain object-bottom pointer-events-none select-none"
                          />
                        ) : (
                          <div className="w-80 h-96 mb-16 mx-auto rounded-3xl bg-[#DFE4EC] flex flex-col items-center justify-center gap-3 text-[#262B35]/60">
                            <Scissors className="w-12 h-12" />
                            <span className="text-sm font-medium text-center px-6">
                              {currentSlide.imageAlt}
                            </span>
                          </div>
                        )}
                      </motion.div>
                    </AnimatePresence>
                  </div>
                </div>
                <div className="w-full h-3 bg-[#262B35]" aria-hidden="true" />
              </div>
            </section>
          </>
        )}

        {stage === 'complete' && (
          <section
            aria-label="Introdução concluída"
            className="min-h-[100dvh] w-full flex flex-col items-center justify-between px-6 py-10 text-white"
            style={{
              background:
                'radial-gradient(circle at 50% 38%, #1A247E 0%, #10165C 48%, #080B2E 100%)',
            }}
          >
            <div className="w-full max-w-5xl flex items-center justify-between gap-4">
              <Image
                src="/assets/aistudio/Group_1194_155cb884.png"
                alt="NextCut"
                width={96}
                height={96}
                referrerPolicy="no-referrer"
                className="h-14 w-auto object-contain"
              />
              <PWAInstallButton variant="dark" compact />
            </div>

            <motion.div
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.25, ease: [0.16, 1, 0.3, 1] }}
              className="w-full max-w-lg rounded-3xl bg-[#262B35] border border-white/10 p-8 sm:p-10 shadow-2xl text-center"
            >
              <div className="w-12 h-12 rounded-2xl bg-[#2478E6]/20 text-[#3B95FF] flex items-center justify-center mx-auto">
                <CheckCircle2 className="w-6 h-6" aria-hidden="true" />
              </div>

              <h1 className="mt-5 font-display text-2xl sm:text-3xl font-bold text-white text-balance">
                Tudo pronto no NextCut
              </h1>

              <p className="mt-3 text-sm sm:text-base leading-relaxed text-[#C7CDD7]">
                As telas de apresentação foram concluídas. Seu ambiente de
                entrada já está pronto para receber o fluxo de acesso e
                agendamentos na web e no aplicativo Android.
              </p>

              <div className="mt-7 flex flex-col sm:flex-row items-center justify-center gap-3">
                <button
                  type="button"
                  onClick={handleRestart}
                  className="w-full sm:w-auto inline-flex items-center justify-center gap-2 h-12 px-6 rounded-[10px] font-display font-semibold text-sm text-white shadow-[0_6px_18px_rgba(22,77,168,0.35)] hover:brightness-110 active:scale-[0.985] transition-all cursor-pointer whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white"
                  style={{
                    background:
                      'linear-gradient(180deg, #2D8AF8 0%, #164DA8 100%)',
                  }}
                >
                  <RotateCcw className="w-4 h-4" aria-hidden="true" />
                  <span>Rever Introdução</span>
                </button>

                <PWAInstallButton variant="dark" />
              </div>
            </motion.div>

            <p className="text-xs text-[#C7CDD7]/80">
              NextCut · Agendamento Inteligente
            </p>
          </section>
        )}
      </main>
    </MotionConfig>
  );
}
