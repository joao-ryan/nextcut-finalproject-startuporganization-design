export type ProfileSubView =
  | 'default'
  | 'member-level'
  | 'account'
  | 'security'
  | 'help'
  | 'about';

export type MemberTierId = 'silver' | 'gold' | 'platinum' | 'diamond';

export interface MemberTierInfo {
  id: MemberTierId;
  label: string;
  minPoints: number;
  maxPointsLabel: string;
  description: string;
}

export const MEMBER_TIERS: readonly MemberTierInfo[] = [
  {
    id: 'silver',
    label: 'Silver',
    minPoints: 0,
    maxPointsLabel: '0 – 499 pts',
    description:
      'Acumule pontos a cada corte ou barba agendada e libere descontos iniciais em serviços selecionados.',
  },
  {
    id: 'gold',
    label: 'Gold',
    minPoints: 500,
    maxPointsLabel: '500 – 1.499 pts',
    description:
      '10% de desconto em combos de corte e barba, prioridade na escolha de horários e lembretes antecipados.',
  },
  {
    id: 'platinum',
    label: 'Platinum',
    minPoints: 1500,
    maxPointsLabel: '1.500 – 2.999 pts',
    description:
      '20% de desconto em todos os serviços, atendimento VIP sem fila de espera e hidratação mensal cortesia.',
  },
  {
    id: 'diamond',
    label: 'Diamond',
    minPoints: 3000,
    maxPointsLabel: '3.000+ pts',
    description:
      '30% de desconto vitalício, kits exclusivos NextCut de brinde e agenda reservada com nossos mestres barbeiros.',
  },
] as const;

export interface ProfileUpdateInput {
  fullName: string;
  email: string;
  location: string;
  phone: string;
  preferredStyle?: string;
  avatarDataUrl?: string | null;
  removeAvatar?: boolean;
}

export interface ProfileUpdateErrors {
  fullName?: string;
  email?: string;
  location?: string;
  phone?: string;
  avatarDataUrl?: string;
}

export interface PasswordChangeInput {
  currentPassword: string;
  newPassword: string;
  confirmNewPassword: string;
}

export interface PasswordChangeErrors {
  currentPassword?: string;
  newPassword?: string;
  confirmNewPassword?: string;
}

export interface HelpRequestInput {
  name: string;
  email: string;
  description: string;
}

export interface HelpRequestErrors {
  name?: string;
  email?: string;
  description?: string;
}

const SAFE_EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const ALLOWED_DATA_IMAGE_REGEX =
  /^data:image\/(png|jpeg|jpg|webp);base64,([A-Za-z0-9+/=]+)$/;
const MAX_AVATAR_BYTES = 2 * 1024 * 1024;

export function resolveMemberTierByPoints(points: number): MemberTierId {
  const safePts = Math.max(0, Number(points) || 0);
  if (safePts >= 3000) return 'diamond';
  if (safePts >= 1500) return 'platinum';
  if (safePts >= 500) return 'gold';
  return 'silver';
}

export function getMemberTierIndex(tierId: MemberTierId): number {
  const index = MEMBER_TIERS.findIndex((t) => t.id === tierId);
  return index >= 0 ? index : 0;
}

export function getMemberTierInfo(tierId: MemberTierId): MemberTierInfo {
  return MEMBER_TIERS[getMemberTierIndex(tierId)] ?? MEMBER_TIERS[0];
}

export function getMemberTierProgressPercent(tierId: MemberTierId): number {
  const index = getMemberTierIndex(tierId);
  if (MEMBER_TIERS.length <= 1) return 100;
  return Math.round((index / (MEMBER_TIERS.length - 1)) * 100);
}

export function getProfileInitials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return 'NC';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}

export function isSafeAvatarUrl(value: string): boolean {
  const trimmed = value.trim();
  if (!trimmed) return false;
  if (trimmed.startsWith('/assets/')) return true;
  if (ALLOWED_DATA_IMAGE_REGEX.test(trimmed)) {
    const match = trimmed.match(ALLOWED_DATA_IMAGE_REGEX);
    if (!match) return false;
    const approxBytes = Math.ceil((match[2].length * 3) / 4);
    return approxBytes <= MAX_AVATAR_BYTES;
  }
  try {
    const parsed = new URL(trimmed);
    return parsed.protocol === 'https:';
  } catch {
    return false;
  }
}

export function parseSafeImageDataUrl(dataUrl: string): {
  mimeType: string;
  extension: string;
  buffer: Uint8Array;
} | null {
  const trimmed = dataUrl.trim();
  const match = trimmed.match(ALLOWED_DATA_IMAGE_REGEX);
  if (!match) return null;

  const subtype = match[1].toLowerCase();
  const normalizedSubtype = subtype === 'jpg' ? 'jpeg' : subtype;
  const base64Body = match[2];
  const approxBytes = Math.ceil((base64Body.length * 3) / 4);
  if (approxBytes > MAX_AVATAR_BYTES) return null;

  const binary = Buffer.from(base64Body, 'base64');
  if (binary.byteLength === 0 || binary.byteLength > MAX_AVATAR_BYTES) {
    return null;
  }

  return {
    mimeType: `image/${normalizedSubtype}`,
    extension: normalizedSubtype === 'jpeg' ? 'jpg' : normalizedSubtype,
    buffer: new Uint8Array(binary),
  };
}

export function validateProfileUpdateInput(input: ProfileUpdateInput): {
  valid: boolean;
  errors: ProfileUpdateErrors;
} {
  const errors: ProfileUpdateErrors = {};

  if (input.fullName.trim().length < 2) {
    errors.fullName = 'Informe seu nome completo (mínimo 2 caracteres).';
  }
  if (!SAFE_EMAIL_REGEX.test(input.email.trim())) {
    errors.email = 'Informe um email válido.';
  }
  if (input.location.trim().length > 0 && input.location.trim().length < 2) {
    errors.location = 'Informe uma cidade ou localização válida.';
  }
  const phoneDigits = input.phone.replace(/\D/g, '');
  if (phoneDigits.length > 0 && (phoneDigits.length < 8 || phoneDigits.length > 13)) {
    errors.phone = 'Informe um telefone válido com DDD ou 9 dígitos.';
  }
  if (
    typeof input.avatarDataUrl === 'string' &&
    input.avatarDataUrl.trim().length > 0 &&
    !isSafeAvatarUrl(input.avatarDataUrl)
  ) {
    errors.avatarDataUrl =
      'Formato ou tamanho de imagem inválido. Use PNG, JPG ou WEBP de até 2MB.';
  }

  return {
    valid: Object.keys(errors).length === 0,
    errors,
  };
}

export function validatePasswordChangeInput(input: PasswordChangeInput): {
  valid: boolean;
  errors: PasswordChangeErrors;
} {
  const errors: PasswordChangeErrors = {};

  if (input.currentPassword.trim().length < 6) {
    errors.currentPassword = 'Informe sua senha atual.';
  }
  if (input.newPassword.length < 8) {
    errors.newPassword = 'A nova senha deve ter pelo menos 8 caracteres.';
  } else if (input.newPassword === input.currentPassword) {
    errors.newPassword = 'A nova senha precisa ser diferente da senha atual.';
  }
  if (input.confirmNewPassword !== input.newPassword) {
    errors.confirmNewPassword = 'A confirmação não coincide com a nova senha.';
  }

  return {
    valid: Object.keys(errors).length === 0,
    errors,
  };
}

export function validateHelpRequestInput(input: HelpRequestInput): {
  valid: boolean;
  errors: HelpRequestErrors;
} {
  const errors: HelpRequestErrors = {};

  if (input.name.trim().length < 2) {
    errors.name = 'Informe seu nome.';
  }
  if (!SAFE_EMAIL_REGEX.test(input.email.trim())) {
    errors.email = 'Informe um email válido para contato.';
  }
  if (input.description.trim().length < 10) {
    errors.description =
      'Descreva sua dúvida ou solicitação com pelo menos 10 caracteres.';
  }

  return {
    valid: Object.keys(errors).length === 0,
    errors,
  };
}
