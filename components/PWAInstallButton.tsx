'use client';

import { useState } from 'react';
import { Download, Smartphone, X } from 'lucide-react';
import { usePWAInstall } from '@/hooks/usePWAInstall';

interface PWAInstallButtonProps {
  variant?: 'dark' | 'light';
  compact?: boolean;
  iconOnly?: boolean;
}

export default function PWAInstallButton({
  variant = 'dark',
  compact = false,
  iconOnly = false,
}: PWAInstallButtonProps) {
  const { isInstallable, isInstalled, isIOS, install } = usePWAInstall();
  const [showGuide, setShowGuide] = useState(false);

  if (isInstalled) {
    return null;
  }

  const handleClick = async () => {
    if (isInstallable) {
      const accepted = await install();
      if (!accepted) {
        setShowGuide(true);
      }
      return;
    }
    setShowGuide(true);
  };

  const buttonClasses = iconOnly
    ? variant === 'light'
      ? 'w-11 h-11 mx-auto flex items-center justify-center rounded-xl border border-[#E5E7EB] bg-white text-[#4B5563] hover:text-[#1E5AF2] hover:bg-[#EEF4FF] hover:border-[#BFDBFE] transition-colors shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#2478E6]'
      : 'w-11 h-11 mx-auto flex items-center justify-center rounded-xl border border-white/15 bg-white/5 text-white hover:bg-white/15 transition-colors shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#2D8AF8]'
    : variant === 'light'
      ? 'w-full inline-flex items-center justify-center gap-2 min-h-[44px] px-4 py-2 rounded-[10px] border border-[#262B35]/15 bg-white/80 text-[#262B35] text-sm font-medium hover:bg-white transition-colors whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#2478E6]'
      : 'w-full inline-flex items-center justify-center gap-2 min-h-[44px] px-4 py-2 rounded-[10px] border border-white/15 bg-white/5 text-white text-sm font-medium hover:bg-white/10 transition-colors whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#2D8AF8]';

  return (
    <>
      <button
        type="button"
        onClick={handleClick}
        className={buttonClasses}
        aria-label="Instalar aplicativo NextCut no celular"
        title="Instalar aplicativo NextCut no celular"
      >
        <Download className="w-4 h-4 shrink-0" aria-hidden="true" />
        {!iconOnly && (
          <span>{compact ? 'Instalar App' : 'Instalar no Celular'}</span>
        )}
      </button>

      {showGuide && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/65 backdrop-blur-sm p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="pwa-guide-title"
        >
          <div className="w-full max-w-sm rounded-3xl bg-[#262B35] text-white p-6 shadow-2xl border border-white/10">
            <div className="flex items-start justify-between gap-4">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-[#2478E6]/20 text-[#3B95FF] flex items-center justify-center shrink-0">
                  <Smartphone className="w-5 h-5" aria-hidden="true" />
                </div>
                <h2
                  id="pwa-guide-title"
                  className="text-lg font-bold leading-snug"
                >
                  Instalar NextCut
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setShowGuide(false)}
                aria-label="Fechar instruções de instalação"
                className="min-w-[44px] min-h-[44px] -mr-2 -mt-2 flex items-center justify-center rounded-xl text-[#C7CDD7] hover:text-white hover:bg-white/10 transition-colors"
              >
                <X className="w-5 h-5" aria-hidden="true" />
              </button>
            </div>

            {isIOS ? (
              <ol className="mt-4 space-y-2.5 text-sm text-[#C7CDD7] leading-relaxed">
                <li>1. Toque no botão Compartilhar na barra do Safari.</li>
                <li>
                  2. Role para baixo e selecione{' '}
                  <strong className="text-white font-semibold">
                    Adicionar à Tela de Início
                  </strong>
                  .
                </li>
                <li>3. Confirme tocando em Adicionar no topo da tela.</li>
              </ol>
            ) : (
              <ol className="mt-4 space-y-2.5 text-sm text-[#C7CDD7] leading-relaxed">
                <li>1. Abra este link no Chrome do seu celular Android.</li>
                <li>
                  2. Toque no menu{' '}
                  <strong className="text-white font-semibold">⋮</strong> no
                  canto superior direito.
                </li>
                <li>
                  3. Selecione{' '}
                  <strong className="text-white font-semibold">
                    Instalar aplicativo
                  </strong>{' '}
                  ou{' '}
                  <strong className="text-white font-semibold">
                    Adicionar à tela inicial
                  </strong>
                  .
                </li>
              </ol>
            )}

            <button
              type="button"
              onClick={() => setShowGuide(false)}
              className="mt-6 w-full h-12 rounded-[10px] font-semibold text-sm text-white transition-transform active:scale-[0.985]"
              style={{
                background: 'linear-gradient(180deg, #2D8AF8 0%, #164DA8 100%)',
              }}
            >
              Entendi
            </button>
          </div>
        </div>
      )}
    </>
  );
}
