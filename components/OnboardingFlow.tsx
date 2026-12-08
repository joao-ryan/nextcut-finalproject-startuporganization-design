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
                {!failedImages['/assets/aistudio/logonextcut_3d470926.png'] ? (
                  <Image
                    src="/assets/aistudio/logonextcut_3d470926.png"
                    alt="NextCut — Agendamento Inteligente"
                    width={260}
                    height={260}
                    priority
                    referrerPolicy="no-referrer"
                    onError={() =>
                      handleImageError('/assets/aistudio/logonextcut_3d470926.png')
                    }
                    className="w-48 h-48 lg:w-56 lg:h-56 object-contain drop-shadow-[0_20px_40px_rgba(0,0,0,0.5)] transition-transform duration-200 group-hover:scale-[1.03] group-active:scale-[0.98]"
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
              className="lg:hidden h-[100dvh] w-full flex flex-col justify-between bg-[#080C1E] overflow-hidden relative select-none touch-pan-y"
            >
              <div className="relative z-20 flex items-center justify-between px-3 pt-3">
                {currentSlide.index > 0 ? (
                  <button
                    type="button"
                    onClick={handleBack}
                    aria-label="Voltar para etapa anterior"
                    className="min-w-[44px] min-h-[44px] flex items-center justify-center rounded-xl text-white/80 hover:text-white hover:bg-white/10 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#2478E6]"
                  >
                    <ChevronLeft className="w-5 h-5" aria-hidden="true" />
                  </button>
                ) : (
                  <div className="w-[44px] h-[44px]" aria-hidden="true" />
                )}

                <button
                  type="button"
                  onClick={handleSkip}
                  className="min-h-[44px] px-3 text-xs font-medium text-white/70 hover:text-white transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#2478E6] rounded-lg"
                >
                  Pular
                </button>
              </div>

              <div className="relative flex-1 flex items-center justify-center overflow-hidden p-3">
                <AnimatePresence mode="wait" initial={false}>
                  <motion.div
                    key={currentSlide.id}
                    initial={{ opacity: 0, scale: 0.94 }}
                    animate={{ opacity: 1, scale: 1 }}
                    exit={{ opacity: 0, scale: 0.94 }}
                    transition={{ duration: 0.22, ease: [0.16, 1, 0.3, 1] }}
                    className="w-full h-full flex items-center justify-center"
                  >
                    {!failedImages[currentSlide.imageSrc] ? (
                      <Image
                        src={currentSlide.imageSrc}
                        alt={currentSlide.imageAlt}
                        width={480}
                        height={540}
                        priority
                        referrerPolicy="no-referrer"
                        onError={() => handleImageError(currentSlide.imageSrc)}
                        className="h-full max-h-[50vh] w-auto object-contain drop-shadow-[0_18px_40px_rgba(0,0,0,0.65)] pointer-events-none select-none"
                      />
                    ) : (
                      <div className="w-64 h-80 mx-auto rounded-3xl bg-white/5 border border-white/10 flex flex-col items-center justify-center gap-3 text-white/60">
                        <Scissors className="w-10 h-10 text-[#3B95FF]" />
                        <span className="text-xs font-medium text-center px-4">
                          {currentSlide.imageAlt}
                        </span>
                      </div>
                    )}
                  </motion.div>
                </AnimatePresence>
              </div>

              <div className="relative z-10 mx-3 rounded-[24px] bg-[#101633]/95 border border-white/10 px-5 pt-5 pb-4 text-white shadow-2xl mb-3 backdrop-blur-md">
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
                    <p className="mt-2 text-[13px] leading-[1.5] text-white/80">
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
                              : 'w-1.5 bg-white/80 hover:bg-white'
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

                <div className="w-28 h-1 rounded-full bg-white/80 mx-auto mt-4" />
              </div>
            </section>

            {/* Desktop SaaS Web Viewport (>= 1024px) */}
            <section
              aria-label={`Introdução NextCut etapa ${currentSlide.index + 1} de 3`}
              className="hidden lg:grid lg:grid-cols-12 min-h-screen w-full"
            >
              <div className="lg:col-span-5 bg-[#0D132A] text-white flex flex-col justify-between px-12 py-10 xl:px-16 xl:py-12 border-r border-white/8">
                <div className="flex items-center justify-between gap-4">
                  <button
                    type="button"
                    onClick={handleRestart}
                    aria-label="Voltar para tela inicial NextCut"
                    className="flex items-center gap-3 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#2D8AF8] rounded-lg"
                  >
                    <Image
                      src="/assets/aistudio/logonextcut_3d470926.png"
                      alt="NextCut"
                      width={44}
                      height={44}
                      priority
                      referrerPolicy="no-referrer"
                      className="w-11 h-11 object-contain drop-shadow-sm"
                    />
                    <div className="text-left">
                      <span className="font-display text-xl font-bold tracking-tight text-white block leading-none">
                        Next<span className="text-[#3B95FF]">Cut</span>
                      </span>
                      <span className="text-[10px] text-white/70 block mt-0.5">
                        Agendamento Inteligente
                      </span>
                    </div>
                  </button>

                  <button
                    type="button"
                    onClick={handleSkip}
                    className="min-h-[44px] px-3 text-sm font-medium text-white/70 hover:text-white transition-colors cursor-pointer whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#2D8AF8] rounded-lg"
                  >
                    Pular introdução
                  </button>
                </div>

                <div className="my-auto py-8">
                  <div className="text-xs font-semibold tracking-wider text-[#6BA8FF] tabular-nums uppercase">
                    Etapa 0{currentSlide.index + 1} de 03
                  </div>

                  <AnimatePresence mode="wait" initial={false}>
                    <motion.div
                      key={`${currentSlide.id}-desktop-copy`}
                      initial={{ opacity: 0, y: 8 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, y: -8 }}
                      transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
                    >
                      <h1 className="mt-3 font-display text-[clamp(2.1rem,2.8vw,2.8rem)] font-bold leading-[1.14] tracking-[-0.02em] text-white text-balance">
                        {currentSlide.title}
                      </h1>
                      <p className="mt-4 text-base leading-[1.65] text-white/80 max-w-md">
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
                                : 'w-2 bg-white/70 hover:bg-white'
                            }`}
                          />
                        </button>
                      );
                    })}
                  </div>

                  <div className="mt-6 flex items-center gap-3">
                    {currentSlide.index > 0 && (
                      <button
                        type="button"
                        onClick={handleBack}
                        className="h-12 px-5 rounded-[10px] border border-white/20 text-sm font-medium text-white/90 hover:text-white hover:bg-white/10 transition-colors cursor-pointer whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#2D8AF8]"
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
                  <span className="text-xs text-white/70">
                    NextCut · Web SaaS &amp; Aplicativo Android
                  </span>
                  <PWAInstallButton variant="dark" compact />
                </div>
              </div>

              {/* Seamless Dark Studio Stage without gray box */}
              <div
                className="lg:col-span-7 relative flex items-center justify-center p-8 xl:p-14 overflow-hidden"
                style={{
                  background:
                    'radial-gradient(circle at 50% 50%, #151D48 0%, #0B1028 50%, #060918 100%)',
                }}
              >
                {/* Subtle ambient lighting */}
                <div className="absolute w-[520px] h-[520px] rounded-full bg-[#1E5AF2]/15 blur-3xl pointer-events-none" />

                <div className="relative z-10 w-full h-full max-h-[82vh] flex items-center justify-center">
                  <AnimatePresence mode="wait" initial={false}>
                    <motion.div
                      key={`${currentSlide.id}-desktop-visual`}
                      initial={{ opacity: 0, scale: 0.95 }}
                      animate={{ opacity: 1, scale: 1 }}
                      exit={{ opacity: 0, scale: 0.95 }}
                      transition={{ duration: 0.22, ease: [0.16, 1, 0.3, 1] }}
                      className="w-full h-full flex items-center justify-center"
                    >
                      {!failedImages[currentSlide.imageSrc] ? (
                        <Image
                          src={currentSlide.imageSrc}
                          alt={currentSlide.imageAlt}
                          width={720}
                          height={720}
                          priority
                          referrerPolicy="no-referrer"
                          onError={() =>
                            handleImageError(currentSlide.imageSrc)
                          }
                          className="max-h-[78vh] w-auto max-w-full object-contain drop-shadow-[0_24px_50px_rgba(0,0,0,0.65)] pointer-events-none select-none"
                        />
                      ) : (
                        <div className="w-80 h-96 mx-auto rounded-3xl bg-white/5 border border-white/10 flex flex-col items-center justify-center gap-3 text-white/60">
                          <Scissors className="w-12 h-12 text-[#3B95FF]" />
                          <span className="text-sm font-medium text-center px-6">
                            {currentSlide.imageAlt}
                          </span>
                        </div>
                      )}
                    </motion.div>
                  </AnimatePresence>
                </div>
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
                src="/assets/aistudio/logonextcut_3d470926.png"
                alt="NextCut"
                width={56}
                height={56}
                referrerPolicy="no-referrer"
                className="w-12 h-12 object-contain drop-shadow-md"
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
