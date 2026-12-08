'use client';

import { useRef, useState } from 'react';
import Image from 'next/image';
import {
  ArrowLeft,
  Award,
  Camera,
  ChevronRight,
  Crown,
  Eye,
  EyeOff,
  Gem,
  HelpCircle,
  KeyRound,
  LogOut,
  Mail,
  MapPin,
  MessageSquare,
  Phone,
  RotateCcw,
  Scissors,
  ShieldCheck,
  SquarePen,
  Star,
  Trash2,
  User,
} from 'lucide-react';
import { AuthSessionProfile, formatPhoneDisplay } from '@/lib/auth';
import {
  MEMBER_TIERS,
  MemberTierId,
  ProfileSubView,
  ProfileUpdateInput,
  getMemberTierIndex,
  getMemberTierInfo,
  getMemberTierProgressPercent,
  getProfileInitials,
  isSafeAvatarUrl,
  resolveMemberTierByPoints,
  validateHelpRequestInput,
  validatePasswordChangeInput,
  validateProfileUpdateInput,
} from '@/lib/profile';
import PWAInstallButton from '@/components/PWAInstallButton';
import { useNextCutStore } from '@/components/NextCutStoreProvider';

interface ProfileViewProps {
  userProfile: AuthSessionProfile;
  isClerkLive: boolean;
  onUpdateProfile: (
    input: ProfileUpdateInput
  ) => Promise<{ ok: boolean; error?: string }>;
  onChangePassword: (input: {
    currentPassword: string;
    newPassword: string;
    confirmNewPassword: string;
  }) => Promise<{ ok: boolean; error?: string }>;
  onToggleNotifications: (enabled: boolean) => Promise<void>;
  onReplayOnboarding: () => void;
  onSignOut: () => Promise<void>;
  signingOut: boolean;
}

const BANNER_PATTERN_SRC = '/assets/aistudio/foto-banner-nextcut_57bc93a7.jpg';
const NEXTCUT_LOGO_SRC = '/assets/aistudio/logonextcut_3d470926.png';

async function resizeImageToDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('Falha ao ler a imagem.'));
    reader.onload = () => {
      const result = typeof reader.result === 'string' ? reader.result : '';
      if (!result) {
        reject(new Error('Imagem inválida.'));
        return;
      }

      const img = new window.Image();
      img.onerror = () => reject(new Error('Formato de imagem não suportado.'));
      img.onload = () => {
        const maxSide = 384;
        const scale = Math.min(1, maxSide / Math.max(img.width, img.height));
        const width = Math.max(1, Math.round(img.width * scale));
        const height = Math.max(1, Math.round(img.height * scale));
        const canvas = document.createElement('canvas');
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          resolve(result);
          return;
        }
        ctx.drawImage(img, 0, 0, width, height);
        const compressed = canvas.toDataURL('image/jpeg', 0.86);
        resolve(compressed);
      };
      img.src = result;
    };
    reader.readAsDataURL(file);
  });
}

function ProfileAvatar({
  src,
  name,
  sizeClass,
  textSizeClass = 'text-lg',
  ringClass = 'ring-2 ring-white/40',
}: {
  src?: string;
  name: string;
  sizeClass: string;
  textSizeClass?: string;
  ringClass?: string;
}) {
  const [failedSrc, setFailedSrc] = useState<string | null>(null);

  const safeSrc =
    src && isSafeAvatarUrl(src) && failedSrc !== src ? src : null;

  return (
    <div
      className={`${sizeClass} rounded-full overflow-hidden shrink-0 bg-[#EEF4FF] text-[#1E5AF2] flex items-center justify-center font-display font-bold ${ringClass} relative`}
    >
      {safeSrc ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img
          src={safeSrc}
          alt={`Foto de perfil de ${name}`}
          referrerPolicy="no-referrer"
          onError={() => setFailedSrc(safeSrc)}
          className="w-full h-full object-cover object-center"
        />
      ) : (
        <span className={textSizeClass}>{getProfileInitials(name)}</span>
      )}
    </div>
  );
}

function TierIcon({
  tierId,
  className = 'w-4 h-4',
}: {
  tierId: MemberTierId;
  className?: string;
}) {
  switch (tierId) {
    case 'silver':
      return <Star className={className} aria-hidden="true" />;
    case 'gold':
      return <Award className={className} aria-hidden="true" />;
    case 'platinum':
      return <Gem className={className} aria-hidden="true" />;
    case 'diamond':
      return <Crown className={className} aria-hidden="true" />;
  }
}

export default function ProfileView({
  userProfile,
  isClerkLive,
  onUpdateProfile,
  onChangePassword,
  onToggleNotifications,
  onReplayOnboarding,
  onSignOut,
  signingOut,
}: ProfileViewProps) {
  const { db } = useNextCutStore();
  const [subView, setSubView] = useState<ProfileSubView>('default');

  const displayName =
    userProfile.fullName || userProfile.firstName || 'Novo Cliente';
  const displayEmail = userProfile.email || 'cliente@nextcut.app';
  const displayLocation =
    userProfile.location || db.shop.cityState || 'Sua Cidade, UF';
  const displayPhone = userProfile.phone || '';
  const displayPreferredStyle = userProfile.preferredStyle || '';

  const matchedCrmClient = db.clients.find(
    (c) =>
      c.email.toLowerCase() === displayEmail.toLowerCase() ||
      c.name.toLowerCase() === displayName.toLowerCase()
  );
  const livePoints = matchedCrmClient?.points ?? userProfile.points ?? 0;
  const completedCutsCount =
    matchedCrmClient?.totalVisits ?? db.reservationsHistory.length;
  const activeBookingsCount = db.appointments.filter(
    (a) => a.status !== 'canceled'
  ).length;
  const currentTierId: MemberTierId = resolveMemberTierByPoints(livePoints);
  const notificationsEnabled = userProfile.notificationsEnabled ?? true;

  // Member level interactive preview
  const [previewTierId, setPreviewTierId] =
    useState<MemberTierId>(currentTierId);

  // Account edit state
  const [editFullName, setEditFullName] = useState(displayName);
  const [editEmail, setEditEmail] = useState(displayEmail);
  const [editLocation, setEditLocation] = useState(displayLocation);
  const [editPhone, setEditPhone] = useState(
    displayPhone ? formatPhoneDisplay(displayPhone) : ''
  );
  const [editPreferredStyle, setEditPreferredStyle] = useState(
    displayPreferredStyle
  );
  const [editAvatarUrl, setEditAvatarUrl] = useState<string>(
    userProfile.avatarUrl || ''
  );
  const [removeAvatar, setRemoveAvatar] = useState(false);
  const [accountErrors, setAccountErrors] = useState<Record<string, string>>({});
  const [accountSaving, setAccountSaving] = useState(false);
  const [accountFeedback, setAccountFeedback] = useState<{
    type: 'success' | 'error';
    text: string;
  } | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  // Security password change state
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmNewPassword, setConfirmNewPassword] = useState('');
  const [showCurrentPass, setShowCurrentPass] = useState(false);
  const [showNewPass, setShowNewPass] = useState(false);
  const [showConfirmPass, setShowConfirmPass] = useState(false);
  const [securityErrors, setSecurityErrors] = useState<Record<string, string>>(
    {}
  );
  const [securitySaving, setSecuritySaving] = useState(false);
  const [securityFeedback, setSecurityFeedback] = useState<{
    type: 'success' | 'error';
    text: string;
  } | null>(null);

  // Help form state
  const [helpName, setHelpName] = useState(displayName);
  const [helpEmail, setHelpEmail] = useState(displayEmail);
  const [helpDescription, setHelpDescription] = useState('');
  const [helpErrors, setHelpErrors] = useState<Record<string, string>>({});
  const [helpSending, setHelpSending] = useState(false);
  const [helpFeedback, setHelpFeedback] = useState<{
    type: 'success' | 'error';
    text: string;
  } | null>(null);

  // About App Rating interactive state
  const [showRatingForm, setShowRatingForm] = useState(false);
  const [appRating, setAppRating] = useState(5);
  const [ratingSubmitted, setRatingSubmitted] = useState(false);

  const navigateToSubView = (next: ProfileSubView) => {
    setAccountFeedback(null);
    setSecurityFeedback(null);
    setHelpFeedback(null);
    setAccountErrors({});
    setSecurityErrors({});
    setHelpErrors({});
    if (next === 'account') {
      setEditFullName(displayName);
      setEditEmail(displayEmail);
      setEditLocation(displayLocation);
      setEditPhone(displayPhone ? formatPhoneDisplay(displayPhone) : '');
      setEditPreferredStyle(displayPreferredStyle);
      setEditAvatarUrl(userProfile.avatarUrl || '');
      setRemoveAvatar(false);
    } else if (next === 'member-level') {
      setPreviewTierId(currentTierId);
    } else if (next === 'help') {
      setHelpName(displayName);
      setHelpEmail(displayEmail);
    }
    setSubView(next);
  };

  const handlePhotoFileChange = async (
    e: React.ChangeEvent<HTMLInputElement>
  ) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setAccountFeedback(null);

    if (!file.type.startsWith('image/')) {
      setAccountErrors((prev) => ({
        ...prev,
        avatarDataUrl: 'Selecione uma imagem PNG, JPG ou WEBP válida.',
      }));
      return;
    }

    try {
      const dataUrl = await resizeImageToDataUrl(file);
      if (!isSafeAvatarUrl(dataUrl)) {
        setAccountErrors((prev) => ({
          ...prev,
          avatarDataUrl: 'A imagem excede o limite de 2MB.',
        }));
        return;
      }
      setEditAvatarUrl(dataUrl);
      setRemoveAvatar(false);
      setAccountErrors((prev) => {
        const next = { ...prev };
        delete next.avatarDataUrl;
        return next;
      });
    } catch {
      setAccountErrors((prev) => ({
        ...prev,
        avatarDataUrl: 'Não foi possível processar essa foto.',
      }));
    } finally {
      e.target.value = '';
    }
  };

  const handleAccountSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setAccountFeedback(null);

    const payload: ProfileUpdateInput = {
      fullName: editFullName.trim(),
      email: editEmail.trim(),
      location: editLocation.trim(),
      phone: editPhone.trim(),
      preferredStyle: editPreferredStyle.trim(),
      avatarDataUrl: removeAvatar ? null : editAvatarUrl || undefined,
      removeAvatar,
    };

    const validation = validateProfileUpdateInput(payload);
    setAccountErrors(validation.errors as Record<string, string>);
    if (!validation.valid) return;

    setAccountSaving(true);
    try {
      const result = await onUpdateProfile(payload);
      if (result.ok) {
        setAccountFeedback({
          type: 'success',
          text: 'Perfil atualizado! Seu nome, foto e dados já aparecem no aplicativo.',
        });
      } else {
        setAccountFeedback({
          type: 'error',
          text:
            result.error ||
            'Não foi possível salvar as alterações. Tente novamente.',
        });
      }
    } finally {
      setAccountSaving(false);
    }
  };

  const handleSecuritySubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSecurityFeedback(null);

    const validation = validatePasswordChangeInput({
      currentPassword,
      newPassword,
      confirmNewPassword,
    });
    setSecurityErrors(validation.errors as Record<string, string>);
    if (!validation.valid) return;

    setSecuritySaving(true);
    try {
      const result = await onChangePassword({
        currentPassword,
        newPassword,
        confirmNewPassword,
      });
      if (result.ok) {
        setCurrentPassword('');
        setNewPassword('');
        setConfirmNewPassword('');
        setSecurityFeedback({
          type: 'success',
          text: 'Senha atualizada com segurança!',
        });
      } else {
        setSecurityFeedback({
          type: 'error',
          text:
            result.error || 'Não foi possível alterar a senha. Verifique os dados.',
        });
      }
    } finally {
      setSecuritySaving(false);
    }
  };

  const handleHelpSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setHelpFeedback(null);

    const payload = {
      name: helpName.trim(),
      email: helpEmail.trim(),
      description: helpDescription.trim(),
    };
    const validation = validateHelpRequestInput(payload);
    setHelpErrors(validation.errors as Record<string, string>);
    if (!validation.valid) return;

    setHelpSending(true);
    try {
      const res = await fetch('/api/account/help', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      const data = (await res.json()) as { message?: string; error?: string };
      if (!res.ok) {
        setHelpFeedback({
          type: 'error',
          text: data.error || 'Erro ao enviar solicitação.',
        });
        return;
      }
      setHelpDescription('');
      setHelpFeedback({
        type: 'success',
        text:
          data.message ||
          'Solicitação enviada! Nossa equipe responderá em breve.',
      });
    } catch {
      setHelpFeedback({
        type: 'error',
        text: 'Não foi possível enviar sua mensagem agora. Tente novamente.',
      });
    } finally {
      setHelpSending(false);
    }
  };

  const activeTierInfo = getMemberTierInfo(previewTierId);
  const activeTierIndex = getMemberTierIndex(previewTierId);
  const progressPercent = getMemberTierProgressPercent(previewTierId);
  const ownTierInfo = getMemberTierInfo(currentTierId);

  const renderPatternHeroBackground = () => (
    <>
      <Image
        src={BANNER_PATTERN_SRC}
        alt=""
        fill
        sizes="(max-width: 1024px) 100vw, 480px"
        referrerPolicy="no-referrer"
        className="object-cover object-center opacity-55"
      />
      <div
        aria-hidden="true"
        className="absolute inset-0"
        style={{
          background:
            'linear-gradient(180deg, rgba(16, 25, 96, 0.84) 0%, rgba(16, 25, 96, 0.72) 55%, rgba(12, 18, 72, 0.90) 100%)',
        }}
      />
    </>
  );

  // Screen 1: PROFILE - DEFAULT ("Perfil")
  const renderDefaultProfileScreen = () => (
    <div className="bg-white lg:rounded-[24px] lg:border lg:border-[#E5E7EB] lg:shadow-sm overflow-hidden">
      {/* Desktop Clean Card Header (avoids duplicating Profile Hero already shown in left rail) */}
      <div className="hidden lg:flex items-center justify-between px-6 pt-6 pb-4 border-b border-[#F1F5F9]">
        <div>
          <h1 className="font-display text-lg font-bold text-[#232B6B]">
            Perfil e Preferências
          </h1>
          <p className="text-xs text-[#64748B]">
            Gerencie notificações, dados pessoais, senha e suporte NextCut
          </p>
        </div>
        <button
          type="button"
          onClick={() => navigateToSubView('account')}
          className="h-9 px-3.5 rounded-lg bg-[#EEF4FF] hover:bg-[#DBEAFE] text-xs font-semibold text-[#1E5AF2] transition-colors cursor-pointer"
        >
          Editar Perfil
        </button>
      </div>

      {/* Mobile Navy Patterned Hero Banner (1:1 Prototype Match) */}
      <div className="lg:hidden relative bg-[#141E6B] text-white overflow-hidden">
        {renderPatternHeroBackground()}

        {/* Top Bar */}
        <div className="relative z-10 flex items-center justify-between px-5 pt-5 pb-3 border-b border-white/10">
          <h1 className="font-display text-[17px] font-bold tracking-tight text-white">
            Perfil
          </h1>
          <div className="flex items-center gap-1.5">
            <span className="w-6 h-6 rounded-full border border-white/35 bg-white/10 flex items-center justify-center">
              <Scissors className="w-3.5 h-3.5 text-white" aria-hidden="true" />
            </span>
            <span className="font-display text-sm font-bold tracking-tight text-white">
              NextCut
            </span>
          </div>
        </div>

        {/* Profile Identity Summary */}
        <div className="relative z-10 px-5 pt-4 pb-10">
          <div className="flex items-center justify-between gap-3">
            <div className="flex items-center gap-3.5 min-w-0">
              <button
                type="button"
                onClick={() => navigateToSubView('account')}
                aria-label="Editar foto de perfil"
                className="relative group cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white rounded-full"
              >
                <ProfileAvatar
                  src={userProfile.avatarUrl}
                  name={displayName}
                  sizeClass="w-16 h-16"
                  textSizeClass="text-lg"
                  ringClass="ring-2 ring-white/75"
                />
                <span
                  aria-hidden="true"
                  className="absolute -bottom-0.5 -right-0.5 w-6 h-6 rounded-full bg-[#1E5AF2] text-white border-2 border-[#141E6B] flex items-center justify-center shadow-sm"
                >
                  <Camera className="w-3 h-3" />
                </span>
              </button>

              <div className="min-w-0">
                <button
                  type="button"
                  onClick={() => navigateToSubView('member-level')}
                  aria-label={`Ver nível de membro ${ownTierInfo.label}`}
                  className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-[#F59E0B] hover:bg-[#D97706] text-white text-[11px] font-semibold transition-colors cursor-pointer"
                >
                  <TierIcon tierId={currentTierId} className="w-3 h-3" />
                  <span>{ownTierInfo.label}</span>
                </button>
                <p className="mt-1 font-display text-[19px] font-bold leading-tight text-white truncate">
                  {displayName}
                </p>
              </div>
            </div>

            <button
              type="button"
              onClick={() => navigateToSubView('account')}
              aria-label="Editar perfil"
              className="w-11 h-11 rounded-xl bg-white/10 hover:bg-white/20 text-white flex items-center justify-center shrink-0 transition-colors cursor-pointer"
            >
              <SquarePen className="w-[18px] h-[18px]" aria-hidden="true" />
            </button>
          </div>

          <div className="mt-4 space-y-1.5 text-[12.5px] text-white/90">
            <div className="flex items-center gap-2 min-w-0">
              <Mail
                className="w-3.5 h-3.5 text-white/80 shrink-0"
                aria-hidden="true"
              />
              <span className="truncate">{displayEmail}</span>
            </div>
            <div className="flex items-center gap-2 min-w-0">
              <MapPin
                className="w-3.5 h-3.5 text-white/80 shrink-0"
                aria-hidden="true"
              />
              <span className="truncate">{displayLocation}</span>
            </div>
          </div>
        </div>
      </div>

      {/* White Floating Sheet */}
      <div className="relative z-20 -mt-5 lg:mt-0 bg-white rounded-t-[26px] lg:rounded-t-none px-5 lg:px-6 pt-6 pb-8">
        {/* Live Client Activity Summary Strip */}
        <div className="grid grid-cols-3 gap-2.5 mb-5">
          <div className="rounded-xl border border-[#E5E7EB] bg-[#F8FAFC] p-3 text-center">
            <p className="font-display text-lg font-bold text-[#141E6B] tabular-nums">
              {completedCutsCount}
            </p>
            <p className="text-[11px] text-[#64748B] font-medium">
              Cortes concluídos
            </p>
          </div>
          <div className="rounded-xl border border-[#E5E7EB] bg-[#F8FAFC] p-3 text-center">
            <p className="font-display text-lg font-bold text-[#1E5AF2] tabular-nums">
              {activeBookingsCount}
            </p>
            <p className="text-[11px] text-[#64748B] font-medium">
              Agendados
            </p>
          </div>
          <button
            type="button"
            onClick={() => navigateToSubView('member-level')}
            className="rounded-xl border border-[#BFDBFE] bg-[#EFF6FF] p-3 text-center hover:bg-[#DBEAFE] transition-colors cursor-pointer"
          >
            <p className="font-display text-lg font-bold text-[#1E5AF2] tabular-nums">
              {livePoints}
            </p>
            <p className="text-[11px] text-[#141E6B] font-semibold">
              Pts · {ownTierInfo.label}
            </p>
          </button>
        </div>

        {displayPreferredStyle && (
          <div className="mb-4 rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] px-3.5 py-2.5 flex items-center justify-between gap-2 text-xs">
            <span className="text-[#475569]">
              <strong className="text-[#141E6B]">Estilo preferido:</strong>{' '}
              {displayPreferredStyle}
            </span>
            <button
              type="button"
              onClick={() => navigateToSubView('account')}
              className="font-semibold text-[#1E5AF2] hover:underline shrink-0 cursor-pointer"
            >
              Alterar
            </button>
          </div>
        )}

        <p className="text-[12px] font-medium text-[#9CA3AF]">Configurações</p>

        <div className="mt-2 divide-y divide-[#F1F5F9]">
          {/* Notificações Toggle */}
          <div className="py-3 flex items-center justify-between gap-4">
            <div>
              <span className="font-display text-[15px] font-semibold text-[#1E293B] block">
                Notificações
              </span>
              <span className="text-xs text-[#64748B]">
                Receba avisos quando sua cadeira estiver próxima ou o corte
                iniciar
              </span>
            </div>
            <button
              type="button"
              role="switch"
              aria-checked={notificationsEnabled}
              aria-label="Ativar notificações"
              onClick={() => onToggleNotifications(!notificationsEnabled)}
              className={`relative inline-flex h-6 w-11 shrink-0 items-center rounded-full transition-colors cursor-pointer ${
                notificationsEnabled ? 'bg-[#1E5AF2]' : 'bg-[#CBD5E1]'
              }`}
            >
              <span
                className={`inline-block h-4 w-4 transform rounded-full bg-white shadow-sm transition-transform ${
                  notificationsEnabled ? 'translate-x-6' : 'translate-x-1'
                }`}
              />
            </button>
          </div>

          {/* Conta */}
          <button
            type="button"
            onClick={() => navigateToSubView('account')}
            className="w-full py-3 flex items-center justify-between text-left hover:bg-[#F8FAFC] -mx-2 px-2 rounded-lg transition-colors cursor-pointer"
          >
            <div>
              <span className="font-display text-[15px] font-semibold text-[#1E293B] block">
                Conta
              </span>
              <span className="text-xs text-[#64748B]">
                Edite nome, foto, telefone, cidade e seu estilo de corte
                preferido
              </span>
            </div>
            <ChevronRight
              className="w-4 h-4 text-[#94A3B8] shrink-0"
              aria-hidden="true"
            />
          </button>

          {/* Segurança */}
          <button
            type="button"
            onClick={() => navigateToSubView('security')}
            className="w-full py-3 flex items-center justify-between text-left hover:bg-[#F8FAFC] -mx-2 px-2 rounded-lg transition-colors cursor-pointer"
          >
            <div>
              <span className="font-display text-[15px] font-semibold text-[#1E293B] block">
                Segurança
              </span>
              <span className="text-xs text-[#64748B]">
                Altere sua senha de acesso e mantenha sua conta protegida
              </span>
            </div>
            <ChevronRight
              className="w-4 h-4 text-[#94A3B8] shrink-0"
              aria-hidden="true"
            />
          </button>

          {/* Ajuda */}
          <button
            type="button"
            onClick={() => navigateToSubView('help')}
            className="w-full py-3 flex items-center justify-between text-left hover:bg-[#F8FAFC] -mx-2 px-2 rounded-lg transition-colors cursor-pointer"
          >
            <div>
              <span className="font-display text-[15px] font-semibold text-[#1E293B] block">
                Ajuda
              </span>
              <span className="text-xs text-[#64748B]">
                Envie dúvidas sobre horários, pagamentos ou atendimento à
                barbearia
              </span>
            </div>
            <ChevronRight
              className="w-4 h-4 text-[#94A3B8] shrink-0"
              aria-hidden="true"
            />
          </button>

          {/* Sobre */}
          <button
            type="button"
            onClick={() => navigateToSubView('about')}
            className="w-full py-3 flex items-center justify-between text-left hover:bg-[#F8FAFC] -mx-2 px-2 rounded-lg transition-colors cursor-pointer"
          >
            <div>
              <span className="font-display text-[15px] font-semibold text-[#1E293B] block">
                Sobre
              </span>
              <span className="text-xs text-[#64748B]">
                Detalhes do sistema NextCut, versão e avaliação do aplicativo
              </span>
            </div>
            <ChevronRight
              className="w-4 h-4 text-[#94A3B8] shrink-0"
              aria-hidden="true"
            />
          </button>
        </div>

        {/* Primary Sair Button matching mobile prototype (desktop already has Sair da conta in rail) */}
        <button
          type="button"
          onClick={onSignOut}
          disabled={signingOut}
          className="lg:hidden mt-6 w-full h-12 rounded-[10px] font-display font-semibold text-[15px] text-white shadow-[0_8px_20px_rgba(22,77,168,0.28)] hover:brightness-110 active:scale-[0.99] transition-all cursor-pointer disabled:opacity-60"
          style={{
            background: 'linear-gradient(180deg, #2D8AF8 0%, #164DA8 100%)',
          }}
        >
          {signingOut ? 'Saindo...' : 'Sair'}
        </button>

        {/* Secondary App Controls (Onboarding & PWA Install) */}
        <div className="mt-4 flex flex-wrap items-center justify-between gap-2 pt-3 border-t border-[#F1F5F9]">
          <button
            type="button"
            onClick={onReplayOnboarding}
            className="inline-flex items-center gap-1.5 h-10 px-3 rounded-lg text-xs font-medium text-[#64748B] hover:text-[#1E5AF2] hover:bg-[#F8FAFC] transition-colors cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Rever Introdução</span>
          </button>
          <PWAInstallButton variant="light" compact />
        </div>
      </div>
    </div>
  );

  // Screen 2: PROFILE - MEMBER LEVEL
  const renderMemberLevelScreen = () => (
    <div className="bg-white lg:rounded-[24px] lg:border lg:border-[#E5E7EB] lg:shadow-sm overflow-hidden">
      <div className="relative bg-[#141E6B] text-white overflow-hidden">
        {renderPatternHeroBackground()}

        {/* Top Header Bar */}
        <div className="relative z-10 flex items-center gap-3 px-4 pt-5 pb-3 border-b border-white/10">
          <button
            type="button"
            onClick={() => navigateToSubView('default')}
            aria-label="Voltar para Perfil"
            className="w-10 h-10 -ml-1 rounded-xl flex items-center justify-center text-white hover:bg-white/12 transition-colors cursor-pointer"
          >
            <ArrowLeft className="w-5 h-5" aria-hidden="true" />
          </button>
          <h1 className="font-display text-[17px] font-bold text-white">
            Member level
          </h1>
        </div>

        {/* Hero Heading & Progress Track Card */}
        <div className="relative z-10 px-5 pt-4 pb-11">
          <p className="font-display text-[19px] sm:text-[21px] font-bold text-white text-center text-balance">
            Você está no Nível{' '}
            <span className="text-[#3898FF]">{ownTierInfo.label}!</span>
          </p>
          {previewTierId !== currentTierId && (
            <p className="mt-1 text-center text-xs text-white/80">
              Visualizando benefícios do nível {activeTierInfo.label}
            </p>
          )}

          <div className="mt-4 rounded-[18px] bg-[#16237A]/80 border border-white/15 backdrop-blur-sm p-4 shadow-[0_12px_28px_rgba(6,10,48,0.35)]">
            {/* Milestone Icons */}
            <div className="grid grid-cols-4 gap-2 text-center">
              {MEMBER_TIERS.map((tier, idx) => {
                const unlocked = idx <= activeTierIndex;
                return (
                  <div
                    key={tier.id}
                    className={`flex items-center justify-center ${
                      unlocked ? 'text-white' : 'text-white/45'
                    }`}
                  >
                    <TierIcon tierId={tier.id} className="w-5 h-5" />
                  </div>
                );
              })}
            </div>

            {/* Orange Progress Bar with 4 Column-Centered Nodes */}
            <div className="relative mt-3 mb-3 mx-[11%]">
              <div className="h-1.5 w-full rounded-full bg-white/20 overflow-hidden">
                <div
                  className="h-full rounded-full bg-[#F59E0B] transition-all duration-200"
                  style={{ width: `${progressPercent}%` }}
                />
              </div>
              <div className="absolute inset-x-0 top-1/2 -translate-y-1/2 flex items-center justify-between">
                {MEMBER_TIERS.map((tier, idx) => {
                  const unlocked = idx <= activeTierIndex;
                  return (
                    <span
                      key={tier.id}
                      className={`w-3.5 h-3.5 rounded-full border-2 border-white transition-colors ${
                        unlocked ? 'bg-[#F59E0B]' : 'bg-[#3B4C9B]'
                      }`}
                    />
                  );
                })}
              </div>
            </div>

            {/* Tier Selector Buttons */}
            <div className="grid grid-cols-4 gap-2">
              {MEMBER_TIERS.map((tier, idx) => {
                const isSelected = previewTierId === tier.id;
                const unlocked = idx <= activeTierIndex;
                return (
                  <button
                    key={tier.id}
                    type="button"
                    onClick={() => setPreviewTierId(tier.id)}
                    className={`h-7 rounded-full text-[11px] font-semibold transition-all cursor-pointer whitespace-nowrap ${
                      isSelected
                        ? 'bg-[#F59E0B] text-white ring-2 ring-white/80 shadow-sm'
                        : unlocked
                          ? 'bg-[#F59E0B]/90 text-white hover:bg-[#F59E0B]'
                          : 'bg-white/15 text-white/80 hover:bg-white/25'
                    }`}
                  >
                    {tier.label}
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      </div>

      {/* White Sheet: Lista de Níveis */}
      <div className="relative z-20 -mt-5 bg-white rounded-t-[26px] lg:rounded-t-none px-5 pt-6 pb-8">
        <div className="flex items-center justify-between gap-2">
          <p className="text-[12px] font-medium text-[#9CA3AF]">
            Lista de Níveis
          </p>
          <span className="text-[12px] font-semibold text-[#1E5AF2] tabular-nums">
            {livePoints} pts acumulados
          </span>
        </div>

        <div className="mt-4 space-y-5">
          {MEMBER_TIERS.map((tier) => {
            const isCurrent = tier.id === currentTierId;
            return (
              <div
                key={tier.id}
                className={`rounded-2xl p-3.5 transition-colors ${
                  previewTierId === tier.id
                    ? 'bg-[#F4F8FF] border border-[#DBEAFE]'
                    : 'border border-transparent'
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <span className="w-7 h-7 rounded-lg bg-[#EEF4FF] text-[#1E5AF2] flex items-center justify-center shrink-0">
                      <TierIcon tierId={tier.id} className="w-4 h-4" />
                    </span>
                    <span className="font-display text-[15px] font-bold text-[#1E5AF2]">
                      {tier.label}
                    </span>
                    {isCurrent && (
                      <span className="text-[11px] font-semibold text-[#D97706]">
                        · Seu nível atual
                      </span>
                    )}
                  </div>
                  <span className="text-[11px] font-medium text-[#64748B] tabular-nums">
                    {tier.maxPointsLabel}
                  </span>
                </div>
                <p className="mt-1.5 pl-9 text-[12.5px] leading-[1.5] text-[#64748B]">
                  {tier.description}
                </p>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );

  // Screen 3: PROFILE - ACCOUNT ("Conta" — Editar Nome, Foto de Perfil, Localização, Email, Telefone)
  const renderAccountScreen = () => {
    const previewName = editFullName.trim() || displayName;
    const activeAvatarPreview = removeAvatar ? '' : editAvatarUrl;

    return (
      <div className="bg-white lg:rounded-[24px] lg:border lg:border-[#E5E7EB] lg:shadow-sm overflow-hidden">
        {/* Crisp Sticky White Header */}
        <div className="sticky top-0 z-30 bg-white/95 backdrop-blur-sm flex items-center justify-between px-4 pt-4 pb-3 border-b border-[#F1F5F9]">
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => navigateToSubView('default')}
              aria-label="Voltar para Perfil"
              className="w-10 h-10 -ml-1 rounded-xl flex items-center justify-center text-[#232B6B] hover:bg-[#F3F4F6] transition-colors cursor-pointer"
            >
              <ArrowLeft className="w-5 h-5" aria-hidden="true" />
            </button>
            <h1 className="font-display text-[17px] font-bold text-[#232B6B]">
              Conta
            </h1>
          </div>
          <span className="text-xs font-medium text-[#64748B]">
            Editar Perfil
          </span>
        </div>

        <form onSubmit={handleAccountSubmit} noValidate className="px-5 pt-5 pb-10">
          {/* Avatar Upload & Preview */}
          <div className="flex flex-col items-center text-center">
            <div className="relative">
              <ProfileAvatar
                src={activeAvatarPreview}
                name={previewName}
                sizeClass="w-24 h-24"
                textSizeClass="text-2xl"
                ringClass="ring-4 ring-[#EEF4FF]"
              />
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                aria-label="Alterar foto de perfil"
                className="absolute bottom-0 right-0 w-9 h-9 rounded-full bg-[#1E5AF2] text-white border-2 border-white shadow-md flex items-center justify-center hover:bg-[#194ED6] transition-colors cursor-pointer"
              >
                <Camera className="w-4 h-4" aria-hidden="true" />
              </button>
              <input
                ref={fileInputRef}
                type="file"
                accept="image/png,image/jpeg,image/webp"
                aria-label="Selecionar foto de perfil"
                onChange={handlePhotoFileChange}
                className="hidden"
              />
            </div>

            <div className="mt-3 flex items-center gap-2">
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="h-8 px-3 rounded-lg bg-[#EEF4FF] hover:bg-[#DBEAFE] text-xs font-semibold text-[#1E5AF2] transition-colors cursor-pointer"
              >
                Alterar foto
              </button>
              {(activeAvatarPreview || userProfile.avatarUrl) && (
                <button
                  type="button"
                  onClick={() => {
                    setEditAvatarUrl('');
                    setRemoveAvatar(true);
                  }}
                  className="inline-flex items-center gap-1 h-8 px-2.5 rounded-lg border border-[#E5E7EB] text-xs font-medium text-[#64748B] hover:text-[#DC2626] hover:border-[#FECACA] transition-colors cursor-pointer"
                >
                  <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>Remover</span>
                </button>
              )}
            </div>

            {accountErrors.avatarDataUrl && (
              <p className="mt-1.5 text-xs text-[#DC2626]">
                {accountErrors.avatarDataUrl}
              </p>
            )}

            {/* Tier Badge + Live Name matching prototype */}
            <button
              type="button"
              onClick={() => navigateToSubView('member-level')}
              className="mt-3 inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-[#F59E0B] text-white text-[11px] font-semibold cursor-pointer"
            >
              <TierIcon tierId={currentTierId} className="w-3 h-3" />
              <span>{ownTierInfo.label}</span>
            </button>

            <h2 className="mt-1.5 font-display text-[19px] font-bold text-[#232B6B]">
              {previewName}
            </h2>
          </div>

          {accountFeedback && (
            <div
              role="alert"
              className={`mt-5 rounded-[10px] border px-3.5 py-2.5 text-xs font-medium ${
                accountFeedback.type === 'success'
                  ? 'border-[#BBF7D0] bg-[#F0FDF4] text-[#15803D]'
                  : 'border-[#FECACA] bg-[#FEF2F2] text-[#B91C1C]'
              }`}
            >
              {accountFeedback.text}
            </div>
          )}

          {/* Editable Fields */}
          <div className="mt-6 space-y-4">
            {/* Nome Completo */}
            <div>
              <label
                htmlFor="account-fullname"
                className="block text-[13px] font-medium text-[#1F2937] mb-1.5"
              >
                Nome
              </label>
              <div
                className={`h-12 rounded-[10px] border px-3.5 flex items-center gap-3 transition-colors ${
                  accountErrors.fullName
                    ? 'border-[#EF4444]'
                    : 'border-[#E2E8F0] focus-within:border-[#1E5AF2] focus-within:ring-2 focus-within:ring-[#1E5AF2]/15'
                }`}
              >
                <User
                  className="w-[18px] h-[18px] text-[#2478E6] shrink-0"
                  aria-hidden="true"
                />
                <input
                  id="account-fullname"
                  type="text"
                  value={editFullName}
                  onChange={(e) => setEditFullName(e.target.value)}
                  placeholder="João Ryan"
                  className="w-full bg-transparent text-sm text-[#111827] placeholder:text-[#9CA3AF] outline-none"
                />
              </div>
              {accountErrors.fullName && (
                <p className="mt-1 text-xs text-[#DC2626]">
                  {accountErrors.fullName}
                </p>
              )}
            </div>

            {/* Email */}
            <div>
              <label
                htmlFor="account-email"
                className="block text-[13px] font-medium text-[#1F2937] mb-1.5"
              >
                Email
              </label>
              <div
                className={`h-12 rounded-[10px] border px-3.5 flex items-center gap-3 transition-colors ${
                  isClerkLive
                    ? 'border-[#E2E8F0] bg-[#F8FAFC]'
                    : accountErrors.email
                      ? 'border-[#EF4444]'
                      : 'border-[#E2E8F0] focus-within:border-[#1E5AF2] focus-within:ring-2 focus-within:ring-[#1E5AF2]/15'
                }`}
              >
                <Mail
                  className="w-[18px] h-[18px] text-[#2478E6] shrink-0"
                  aria-hidden="true"
                />
                <input
                  id="account-email"
                  type="email"
                  readOnly={isClerkLive}
                  value={editEmail}
                  onChange={(e) => setEditEmail(e.target.value)}
                  placeholder="Joesamanta@gmail.com"
                  className={`w-full bg-transparent text-sm outline-none ${
                    isClerkLive ? 'text-[#475569]' : 'text-[#111827]'
                  }`}
                />
              </div>
              {accountErrors.email && (
                <p className="mt-1 text-xs text-[#DC2626]">
                  {accountErrors.email}
                </p>
              )}
            </div>

            {/* Localização */}
            <div>
              <label
                htmlFor="account-location"
                className="block text-[13px] font-medium text-[#1F2937] mb-1.5"
              >
                Localização
              </label>
              <div
                className={`h-12 rounded-[10px] border px-3.5 flex items-center gap-3 transition-colors ${
                  accountErrors.location
                    ? 'border-[#EF4444]'
                    : 'border-[#E2E8F0] focus-within:border-[#1E5AF2] focus-within:ring-2 focus-within:ring-[#1E5AF2]/15'
                }`}
              >
                <MapPin
                  className="w-[18px] h-[18px] text-[#2478E6] shrink-0"
                  aria-hidden="true"
                />
                <input
                  id="account-location"
                  type="text"
                  value={editLocation}
                  onChange={(e) => setEditLocation(e.target.value)}
                  placeholder="Maracanaú, CE"
                  className="w-full bg-transparent text-sm text-[#111827] placeholder:text-[#9CA3AF] outline-none"
                />
              </div>
              {accountErrors.location && (
                <p className="mt-1 text-xs text-[#DC2626]">
                  {accountErrors.location}
                </p>
              )}
            </div>

            {/* Telefone */}
            <div>
              <label
                htmlFor="account-phone"
                className="block text-[13px] font-medium text-[#1F2937] mb-1.5"
              >
                Telefone
              </label>
              <div
                className={`h-12 rounded-[10px] border px-3.5 flex items-center gap-3 transition-colors ${
                  accountErrors.phone
                    ? 'border-[#EF4444]'
                    : 'border-[#E2E8F0] focus-within:border-[#1E5AF2] focus-within:ring-2 focus-within:ring-[#1E5AF2]/15'
                }`}
              >
                <Phone
                  className="w-[18px] h-[18px] text-[#2478E6] shrink-0"
                  aria-hidden="true"
                />
                <input
                  id="account-phone"
                  type="tel"
                  value={editPhone}
                  onChange={(e) =>
                    setEditPhone(formatPhoneDisplay(e.target.value))
                  }
                  placeholder="(85) 99999-9999"
                  className="w-full bg-transparent text-sm text-[#111827] placeholder:text-[#9CA3AF] outline-none tabular-nums"
                />
              </div>
              {accountErrors.phone && (
                <p className="mt-1 text-xs text-[#DC2626]">
                  {accountErrors.phone}
                </p>
              )}
            </div>

            {/* Estilo / Preferências de Corte */}
            <div>
              <label
                htmlFor="account-preferred-style"
                className="block text-[13px] font-medium text-[#1F2937] mb-1.5"
              >
                Estilo / Preferências de Corte
              </label>
              <div className="h-12 rounded-[10px] border border-[#E2E8F0] focus-within:border-[#1E5AF2] focus-within:ring-2 focus-within:ring-[#1E5AF2]/15 px-3.5 flex items-center gap-3 transition-colors">
                <Scissors
                  className="w-[18px] h-[18px] text-[#2478E6] shrink-0"
                  aria-hidden="true"
                />
                <input
                  id="account-preferred-style"
                  type="text"
                  value={editPreferredStyle}
                  onChange={(e) => setEditPreferredStyle(e.target.value)}
                  placeholder="Ex: Degradê navalhado + barba alinhada"
                  className="w-full bg-transparent text-sm text-[#111827] placeholder:text-[#9CA3AF] outline-none"
                />
              </div>
              <p className="mt-1 text-[11px] text-[#64748B]">
                Ajuda o barbeiro a preparar seu atendimento antes mesmo de você
                sentar na cadeira.
              </p>
            </div>

            {/* Senha shortcut row matching prototype Account screen */}
            <div>
              <span className="block text-[13px] font-medium text-[#1F2937] mb-1.5">
                Senha
              </span>
              <div className="h-12 rounded-[10px] border border-[#E2E8F0] px-3.5 flex items-center justify-between gap-3">
                <div className="flex items-center gap-3">
                  <KeyRound
                    className="w-[18px] h-[18px] text-[#2478E6] shrink-0"
                    aria-hidden="true"
                  />
                  <span className="text-sm text-[#64748B] tracking-widest">
                    ••••••••
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() => navigateToSubView('security')}
                  className="text-xs font-semibold text-[#1E5AF2] hover:underline cursor-pointer"
                >
                  Alterar
                </button>
              </div>
            </div>
          </div>

          <button
            type="submit"
            disabled={accountSaving}
            className="mt-7 w-full h-12 rounded-[10px] font-display font-semibold text-[15px] text-white shadow-[0_8px_20px_rgba(22,77,168,0.28)] hover:brightness-110 active:scale-[0.99] transition-all cursor-pointer disabled:opacity-60"
            style={{
              background: 'linear-gradient(180deg, #2D8AF8 0%, #164DA8 100%)',
            }}
          >
            {accountSaving ? 'Salvando...' : 'Salvar'}
          </button>
        </form>
      </div>
    );
  };

  // Screen 4: PROFILE - SECURITY ("Segurança")
  const renderSecurityScreen = () => (
    <div className="bg-white lg:rounded-[24px] lg:border lg:border-[#E5E7EB] lg:shadow-sm overflow-hidden">
      <div className="flex items-center gap-2 px-4 pt-5 pb-3 border-b border-[#F1F5F9]">
        <button
          type="button"
          onClick={() => navigateToSubView('default')}
          aria-label="Voltar para Perfil"
          className="w-10 h-10 -ml-1 rounded-xl flex items-center justify-center text-[#232B6B] hover:bg-[#F3F4F6] transition-colors cursor-pointer"
        >
          <ArrowLeft className="w-5 h-5" aria-hidden="true" />
        </button>
        <h1 className="font-display text-[17px] font-bold text-[#232B6B]">
          Segurança
        </h1>
      </div>

      <form
        onSubmit={handleSecuritySubmit}
        noValidate
        className="px-5 pt-6 pb-8 space-y-4"
      >
        {securityFeedback && (
          <div
            role="alert"
            className={`rounded-[10px] border px-3.5 py-2.5 text-xs font-medium ${
              securityFeedback.type === 'success'
                ? 'border-[#BBF7D0] bg-[#F0FDF4] text-[#15803D]'
                : 'border-[#FECACA] bg-[#FEF2F2] text-[#B91C1C]'
            }`}
          >
            {securityFeedback.text}
          </div>
        )}

        {/* Senha atual */}
        <div>
          <label
            htmlFor="security-current-password"
            className="block text-[13px] font-medium text-[#1F2937] mb-1.5"
          >
            Senha
          </label>
          <div
            className={`h-12 rounded-[10px] border px-3.5 flex items-center gap-3 transition-colors ${
              securityErrors.currentPassword
                ? 'border-[#EF4444]'
                : 'border-[#E2E8F0] focus-within:border-[#1E5AF2] focus-within:ring-2 focus-within:ring-[#1E5AF2]/15'
            }`}
          >
            <KeyRound
              className="w-[18px] h-[18px] text-[#2478E6] shrink-0"
              aria-hidden="true"
            />
            <input
              id="security-current-password"
              type={showCurrentPass ? 'text' : 'password'}
              autoComplete="current-password"
              value={currentPassword}
              onChange={(e) => setCurrentPassword(e.target.value)}
              placeholder="••••••••"
              className="w-full bg-transparent text-sm text-[#111827] placeholder:text-[#9CA3AF] outline-none"
            />
            <button
              type="button"
              onClick={() => setShowCurrentPass((p) => !p)}
              aria-label={
                showCurrentPass ? 'Ocultar senha atual' : 'Mostrar senha atual'
              }
              className="p-1 text-[#9CA3AF] hover:text-[#4B5563] cursor-pointer"
            >
              {showCurrentPass ? (
                <Eye className="w-4 h-4" aria-hidden="true" />
              ) : (
                <EyeOff className="w-4 h-4" aria-hidden="true" />
              )}
            </button>
          </div>
          {securityErrors.currentPassword && (
            <p className="mt-1 text-xs text-[#DC2626]">
              {securityErrors.currentPassword}
            </p>
          )}
        </div>

        {/* Nova senha */}
        <div>
          <label
            htmlFor="security-new-password"
            className="block text-[13px] font-medium text-[#1F2937] mb-1.5"
          >
            Nova senha
          </label>
          <div
            className={`h-12 rounded-[10px] border px-3.5 flex items-center gap-3 transition-colors ${
              securityErrors.newPassword
                ? 'border-[#EF4444]'
                : 'border-[#E2E8F0] focus-within:border-[#1E5AF2] focus-within:ring-2 focus-within:ring-[#1E5AF2]/15'
            }`}
          >
            <KeyRound
              className="w-[18px] h-[18px] text-[#2478E6] shrink-0"
              aria-hidden="true"
            />
            <input
              id="security-new-password"
              type={showNewPass ? 'text' : 'password'}
              autoComplete="new-password"
              value={newPassword}
              onChange={(e) => setNewPassword(e.target.value)}
              placeholder="Digite uma senha nova"
              className="w-full bg-transparent text-sm text-[#111827] placeholder:text-[#9CA3AF] outline-none"
            />
            <button
              type="button"
              onClick={() => setShowNewPass((p) => !p)}
              aria-label={
                showNewPass ? 'Ocultar nova senha' : 'Mostrar nova senha'
              }
              className="p-1 text-[#9CA3AF] hover:text-[#4B5563] cursor-pointer"
            >
              {showNewPass ? (
                <Eye className="w-4 h-4" aria-hidden="true" />
              ) : (
                <EyeOff className="w-4 h-4" aria-hidden="true" />
              )}
            </button>
          </div>
          {securityErrors.newPassword && (
            <p className="mt-1 text-xs text-[#DC2626]">
              {securityErrors.newPassword}
            </p>
          )}
        </div>

        {/* Confirmar nova senha */}
        <div>
          <label
            htmlFor="security-confirm-password"
            className="block text-[13px] font-medium text-[#1F2937] mb-1.5"
          >
            Confirmar nova senha
          </label>
          <div
            className={`h-12 rounded-[10px] border px-3.5 flex items-center gap-3 transition-colors ${
              securityErrors.confirmNewPassword
                ? 'border-[#EF4444]'
                : 'border-[#E2E8F0] focus-within:border-[#1E5AF2] focus-within:ring-2 focus-within:ring-[#1E5AF2]/15'
            }`}
          >
            <KeyRound
              className="w-[18px] h-[18px] text-[#2478E6] shrink-0"
              aria-hidden="true"
            />
            <input
              id="security-confirm-password"
              type={showConfirmPass ? 'text' : 'password'}
              autoComplete="new-password"
              value={confirmNewPassword}
              onChange={(e) => setConfirmNewPassword(e.target.value)}
              placeholder="Repita a nova senha"
              className="w-full bg-transparent text-sm text-[#111827] placeholder:text-[#9CA3AF] outline-none"
            />
            <button
              type="button"
              onClick={() => setShowConfirmPass((p) => !p)}
              aria-label={
                showConfirmPass
                  ? 'Ocultar confirmação de senha'
                  : 'Mostrar confirmação de senha'
              }
              className="p-1 text-[#9CA3AF] hover:text-[#4B5563] cursor-pointer"
            >
              {showConfirmPass ? (
                <Eye className="w-4 h-4" aria-hidden="true" />
              ) : (
                <EyeOff className="w-4 h-4" aria-hidden="true" />
              )}
            </button>
          </div>
          {securityErrors.confirmNewPassword && (
            <p className="mt-1 text-xs text-[#DC2626]">
              {securityErrors.confirmNewPassword}
            </p>
          )}
        </div>

        <div className="pt-4">
          <button
            type="submit"
            disabled={securitySaving}
            className="w-full h-12 rounded-[10px] font-display font-semibold text-[15px] text-white shadow-[0_8px_20px_rgba(22,77,168,0.28)] hover:brightness-110 active:scale-[0.99] transition-all cursor-pointer disabled:opacity-60"
            style={{
              background: 'linear-gradient(180deg, #2D8AF8 0%, #164DA8 100%)',
            }}
          >
            {securitySaving ? 'Salvando...' : 'Salvar'}
          </button>
        </div>
      </form>
    </div>
  );

  // Screen 5: PROFILE - HELP ("Ajuda")
  const renderHelpScreen = () => (
    <div className="bg-white lg:rounded-[24px] lg:border lg:border-[#E5E7EB] lg:shadow-sm overflow-hidden">
      <div className="flex items-center gap-2 px-4 pt-5 pb-3 border-b border-[#F1F5F9]">
        <button
          type="button"
          onClick={() => navigateToSubView('default')}
          aria-label="Voltar para Perfil"
          className="w-10 h-10 -ml-1 rounded-xl flex items-center justify-center text-[#232B6B] hover:bg-[#F3F4F6] transition-colors cursor-pointer"
        >
          <ArrowLeft className="w-5 h-5" aria-hidden="true" />
        </button>
        <h1 className="font-display text-[17px] font-bold text-[#232B6B]">
          Ajuda
        </h1>
      </div>

      <form onSubmit={handleHelpSubmit} noValidate className="px-5 pt-6 pb-8">
        <div className="flex flex-col items-center text-center">
          <div className="w-12 h-12 rounded-2xl bg-[#162070] text-white flex items-center justify-center shadow-sm">
            <HelpCircle className="w-6 h-6" aria-hidden="true" />
          </div>
          <h2 className="mt-4 font-display text-[20px] font-bold leading-snug text-[#232B6B] text-balance max-w-[260px]">
            Como nós podemos lhe ajudar hoje?
          </h2>
          <p className="mt-2 text-[12.5px] leading-[1.5] text-[#7D8597] max-w-[300px]">
            Insira seus dados pessoais e descreva suas necessidades de cuidados
            ou algo com que possamos ajudá-lo
          </p>
        </div>

        {helpFeedback && (
          <div
            role="alert"
            className={`mt-5 rounded-[10px] border px-3.5 py-2.5 text-xs font-medium ${
              helpFeedback.type === 'success'
                ? 'border-[#BBF7D0] bg-[#F0FDF4] text-[#15803D]'
                : 'border-[#FECACA] bg-[#FEF2F2] text-[#B91C1C]'
            }`}
          >
            {helpFeedback.text}
          </div>
        )}

        <div className="mt-6 space-y-4">
          <div>
            <label
              htmlFor="help-name"
              className="block text-[13px] font-medium text-[#1F2937] mb-1.5"
            >
              Nome
            </label>
            <div
              className={`h-12 rounded-[10px] border px-3.5 flex items-center gap-3 transition-colors ${
                helpErrors.name
                  ? 'border-[#EF4444]'
                  : 'border-[#E2E8F0] focus-within:border-[#1E5AF2] focus-within:ring-2 focus-within:ring-[#1E5AF2]/15'
              }`}
            >
              <User
                className="w-[18px] h-[18px] text-[#2478E6] shrink-0"
                aria-hidden="true"
              />
              <input
                id="help-name"
                type="text"
                value={helpName}
                onChange={(e) => setHelpName(e.target.value)}
                placeholder="João Ryan"
                className="w-full bg-transparent text-sm text-[#111827] placeholder:text-[#9CA3AF] outline-none"
              />
            </div>
            {helpErrors.name && (
              <p className="mt-1 text-xs text-[#DC2626]">{helpErrors.name}</p>
            )}
          </div>

          <div>
            <label
              htmlFor="help-email"
              className="block text-[13px] font-medium text-[#1F2937] mb-1.5"
            >
              Email
            </label>
            <div
              className={`h-12 rounded-[10px] border px-3.5 flex items-center gap-3 transition-colors ${
                helpErrors.email
                  ? 'border-[#EF4444]'
                  : 'border-[#E2E8F0] focus-within:border-[#1E5AF2] focus-within:ring-2 focus-within:ring-[#1E5AF2]/15'
              }`}
            >
              <Mail
                className="w-[18px] h-[18px] text-[#2478E6] shrink-0"
                aria-hidden="true"
              />
              <input
                id="help-email"
                type="email"
                value={helpEmail}
                onChange={(e) => setHelpEmail(e.target.value)}
                placeholder="Joesamanta@gmail.com"
                className="w-full bg-transparent text-sm text-[#111827] placeholder:text-[#9CA3AF] outline-none"
              />
            </div>
            {helpErrors.email && (
              <p className="mt-1 text-xs text-[#DC2626]">{helpErrors.email}</p>
            )}
          </div>

          <div>
            <label
              htmlFor="help-description"
              className="block text-[13px] font-medium text-[#1F2937] mb-1.5"
            >
              Descrição
            </label>
            <textarea
              id="help-description"
              rows={4}
              value={helpDescription}
              onChange={(e) => setHelpDescription(e.target.value)}
              placeholder="Deixe uma descrição aqui..."
              className={`w-full rounded-[10px] border p-3.5 text-sm text-[#111827] placeholder:text-[#9CA3AF] outline-none resize-none transition-colors ${
                helpErrors.description
                  ? 'border-[#EF4444]'
                  : 'border-[#E2E8F0] focus:border-[#1E5AF2] focus:ring-2 focus:ring-[#1E5AF2]/15'
              }`}
            />
            {helpErrors.description && (
              <p className="mt-1 text-xs text-[#DC2626]">
                {helpErrors.description}
              </p>
            )}
          </div>
        </div>

        <button
          type="submit"
          disabled={helpSending}
          className="mt-6 w-full h-12 rounded-[10px] font-display font-semibold text-[15px] text-white shadow-[0_8px_20px_rgba(22,77,168,0.28)] hover:brightness-110 active:scale-[0.99] transition-all cursor-pointer disabled:opacity-60"
          style={{
            background: 'linear-gradient(180deg, #2D8AF8 0%, #164DA8 100%)',
          }}
        >
          {helpSending ? 'Enviando...' : 'Enviar'}
        </button>
      </form>
    </div>
  );

  // Screen 6: PROFILE - ABOUT ("About / Sobre")
  const renderAboutScreen = () => (
    <div className="bg-white lg:rounded-[24px] lg:border lg:border-[#E5E7EB] lg:shadow-sm overflow-hidden">
      <div className="relative bg-[#141E6B] text-white overflow-hidden">
        {renderPatternHeroBackground()}

        <div className="relative z-10 flex items-center gap-3 px-4 pt-5 pb-3 border-b border-white/10">
          <button
            type="button"
            onClick={() => navigateToSubView('default')}
            aria-label="Voltar para Perfil"
            className="w-10 h-10 -ml-1 rounded-xl flex items-center justify-center text-white hover:bg-white/12 transition-colors cursor-pointer"
          >
            <ArrowLeft className="w-5 h-5" aria-hidden="true" />
          </button>
          <h1 className="font-display text-[17px] font-bold text-white">
            About
          </h1>
        </div>

        <div className="relative z-10 py-10 px-6 flex items-center justify-center">
          <Image
            src={NEXTCUT_LOGO_SRC}
            alt="NextCut Agendamento Inteligente"
            width={196}
            height={120}
            priority
            referrerPolicy="no-referrer"
            className="w-48 h-auto object-contain drop-shadow-[0_10px_24px_rgba(0,0,0,0.4)]"
          />
        </div>
      </div>

      <div className="relative z-20 -mt-5 bg-white rounded-t-[26px] lg:rounded-t-none px-5 pt-6 pb-8">
        <h2 className="font-display text-[17px] font-bold text-[#232B6B]">
          About NextCut
        </h2>
        <p className="mt-2.5 text-[13px] leading-[1.6] text-[#475569]">
          &ldquo;NextCut&rdquo;: A melhor solução para reservas online de
          barbeiros.
          <br />
          Quer uma experiência de barbear mais prática e eficiente? O NextCut é
          a melhor solução para você! Um aplicativo de reserva de barbearia
          on-line que facilita a pesquisa, a seleção e o agendamento de serviços
          de corte de cabelo e cuidados masculinos de forma fácil e rápida.
        </p>

        <div className="mt-6 pt-4 border-t border-[#F1F5F9]">
          <p className="text-[12px] font-medium text-[#9CA3AF]">
            Avaliação do App
          </p>

          <button
            type="button"
            onClick={() => setShowRatingForm((prev) => !prev)}
            className="mt-1 w-full h-12 flex items-center justify-between text-left hover:bg-[#F8FAFC] -mx-2 px-2 rounded-lg transition-colors cursor-pointer"
          >
            <span className="font-display text-[15px] font-semibold text-[#1E293B]">
              Vamos avaliar este App?
            </span>
            <ChevronRight
              className={`w-4 h-4 text-[#94A3B8] transition-transform ${
                showRatingForm ? 'rotate-90' : ''
              }`}
              aria-hidden="true"
            />
          </button>

          {showRatingForm && (
            <div className="mt-3 rounded-2xl bg-[#F8FAFC] border border-[#E2E8F0] p-4">
              {ratingSubmitted ? (
                <p className="text-xs font-semibold text-[#15803D]">
                  Obrigado pela avaliação ({appRating}/5 estrelas)! Sua opinião
                  ajuda a evoluir o NextCut.
                </p>
              ) : (
                <div className="space-y-3">
                  <p className="text-xs font-medium text-[#475569]">
                    Toque nas estrelas para avaliar o NextCut:
                  </p>
                  <div className="flex items-center gap-2">
                    {[1, 2, 3, 4, 5].map((star) => (
                      <button
                        key={star}
                        type="button"
                        aria-label={`Avaliar com ${star} estrelas`}
                        onClick={() => setAppRating(star)}
                        className="w-10 h-10 rounded-xl bg-white border border-[#E2E8F0] flex items-center justify-center cursor-pointer"
                      >
                        <Star
                          className={`w-5 h-5 ${
                            star <= appRating
                              ? 'text-[#F59E0B] fill-[#F59E0B]'
                              : 'text-[#CBD5E1]'
                          }`}
                          aria-hidden="true"
                        />
                      </button>
                    ))}
                  </div>
                  <button
                    type="button"
                    onClick={() => setRatingSubmitted(true)}
                    className="h-10 px-4 rounded-lg bg-[#1E5AF2] text-white text-xs font-semibold hover:bg-[#194ED6] transition-colors cursor-pointer"
                  >
                    Enviar Avaliação
                  </button>
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );

  const desktopMenuItems: readonly {
    id: ProfileSubView;
    label: string;
    subtitle: string;
    icon: typeof User;
  }[] = [
    {
      id: 'default',
      label: 'Visão Geral do Perfil',
      subtitle: 'Resumo e preferências',
      icon: User,
    },
    {
      id: 'account',
      label: 'Conta e Foto',
      subtitle: 'Editar nome, foto e cidade',
      icon: Camera,
    },
    {
      id: 'member-level',
      label: 'Nível de Membro',
      subtitle: `${ownTierInfo.label} · ${livePoints} pts`,
      icon: Award,
    },
    {
      id: 'security',
      label: 'Segurança e Senha',
      subtitle: 'Atualizar senha de acesso',
      icon: ShieldCheck,
    },
    {
      id: 'help',
      label: 'Ajuda e Suporte',
      subtitle: 'Enviar dúvida à equipe',
      icon: MessageSquare,
    },
    {
      id: 'about',
      label: 'Sobre o NextCut',
      subtitle: 'Informações e avaliação',
      icon: HelpCircle,
    },
  ];

  const renderActiveSubView = () => {
    switch (subView) {
      case 'member-level':
        return renderMemberLevelScreen();
      case 'account':
        return renderAccountScreen();
      case 'security':
        return renderSecurityScreen();
      case 'help':
        return renderHelpScreen();
      case 'about':
        return renderAboutScreen();
      case 'default':
      default:
        return renderDefaultProfileScreen();
    }
  };

  return (
    <section
      aria-label="Perfil e Conta NextCut"
      className="pb-28 lg:pb-10 w-full"
    >
      {/* Mobile-first direct view + Desktop 12-column SaaS Account & Profile Workspace */}
      <div className="lg:grid lg:grid-cols-12 lg:gap-7 lg:items-start">
        {/* Desktop Persistent Left Rail */}
        <aside
          aria-label="Menu do Perfil"
          className="hidden lg:block lg:col-span-5 xl:col-span-4 space-y-5"
        >
          <div className="rounded-[24px] bg-white border border-[#E5E7EB] shadow-sm overflow-hidden">
            <div className="relative bg-[#141E6B] text-white p-5 overflow-hidden">
              {renderPatternHeroBackground()}
              <div className="relative z-10 flex items-center gap-3.5">
                <ProfileAvatar
                  src={userProfile.avatarUrl}
                  name={displayName}
                  sizeClass="w-14 h-14"
                  textSizeClass="text-base"
                  ringClass="ring-2 ring-white/75"
                />
                <div className="min-w-0">
                  <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-[#F59E0B] text-white text-[10px] font-semibold">
                    <TierIcon tierId={currentTierId} className="w-3 h-3" />
                    <span>{ownTierInfo.label}</span>
                  </span>
                  <p className="mt-1 font-display text-base font-bold text-white truncate">
                    {displayName}
                  </p>
                  <p className="text-xs text-white/80 truncate">
                    {displayEmail}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => navigateToSubView('account')}
                className="relative z-10 mt-4 w-full h-9 rounded-lg bg-white/15 hover:bg-white/25 text-xs font-semibold text-white flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
              >
                <Camera className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Editar Nome e Foto</span>
              </button>
            </div>

            <div className="p-3 space-y-1">
              {desktopMenuItems.map((item) => {
                const Icon = item.icon;
                const active = subView === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => navigateToSubView(item.id)}
                    aria-current={active ? 'page' : undefined}
                    className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-left transition-colors cursor-pointer ${
                      active
                        ? 'bg-[#EEF4FF] text-[#1E5AF2]'
                        : 'text-[#334155] hover:bg-[#F8FAFC]'
                    }`}
                  >
                    <Icon className="w-4 h-4 shrink-0" aria-hidden="true" />
                    <div className="min-w-0 flex-1">
                      <p className="font-display text-sm font-semibold truncate">
                        {item.label}
                      </p>
                      <p className="text-[11px] text-[#64748B] truncate">
                        {item.subtitle}
                      </p>
                    </div>
                    <ChevronRight
                      className="w-4 h-4 opacity-50 shrink-0"
                      aria-hidden="true"
                    />
                  </button>
                );
              })}

              <div className="pt-2 mt-2 border-t border-[#F1F5F9]">
                <button
                  type="button"
                  onClick={onSignOut}
                  disabled={signingOut}
                  className="w-full h-10 rounded-xl text-xs font-semibold text-[#DC2626] hover:bg-[#FEF2F2] flex items-center justify-center gap-2 transition-colors cursor-pointer"
                >
                  <LogOut className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>{signingOut ? 'Saindo...' : 'Sair da conta'}</span>
                </button>
              </div>
            </div>
          </div>
        </aside>

        {/* Active Screen Surface */}
        <div className="lg:col-span-7 xl:col-span-8">{renderActiveSubView()}</div>
      </div>
    </section>
  );
}
