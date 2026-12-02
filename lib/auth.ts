export type AuthScreenMode =
  | 'login'
  | 'register'
  | 'verify-otp'
  | 'forgot-password'
  | 'reset-new-password';

export type OtpPurpose = 'signup' | 'signin-mfa' | 'reset-password';

export interface AuthSessionProfile {
  authenticated: boolean;
  firstName: string;
  fullName: string;
  email: string;
}

export interface LoginFormErrors {
  email?: string;
  password?: string;
}

export interface RegisterFormInput {
  fullName: string;
  email: string;
  countryCode: string;
  phone: string;
  password: string;
  confirmPassword: string;
}

export interface RegisterFormErrors {
  fullName?: string;
  email?: string;
  phone?: string;
  password?: string;
  confirmPassword?: string;
}

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export function isValidEmail(email: string): boolean {
  return EMAIL_REGEX.test(email.trim());
}

export function extractDigits(value: string): string {
  return value.replace(/\D/g, '');
}

export function isValidPhone(phone: string): boolean {
  const digits = extractDigits(phone);
  return digits.length >= 8 && digits.length <= 13;
}

export function formatPhoneDisplay(raw: string): string {
  const digits = extractDigits(raw).slice(0, 11);
  if (digits.length <= 4) return digits;
  if (digits.length <= 9) {
    return `${digits.slice(0, digits.length - 4)}-${digits.slice(-4)}`;
  }
  return `(${digits.slice(0, 2)}) ${digits.slice(2, 7)}-${digits.slice(7)}`;
}

export function splitFullName(fullName: string): {
  firstName: string;
  lastName: string;
} {
  const parts = fullName.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) {
    return { firstName: '', lastName: '' };
  }
  if (parts.length === 1) {
    return { firstName: parts[0], lastName: '' };
  }
  return {
    firstName: parts[0],
    lastName: parts.slice(1).join(' '),
  };
}

export function validateLoginForm(
  email: string,
  password: string
): { valid: boolean; errors: LoginFormErrors } {
  const errors: LoginFormErrors = {};

  if (!isValidEmail(email)) {
    errors.email = 'Informe um email válido.';
  }
  if (password.trim().length < 6) {
    errors.password = 'A senha deve ter pelo menos 6 caracteres.';
  }

  return {
    valid: Object.keys(errors).length === 0,
    errors,
  };
}

export function validateRegisterForm(input: RegisterFormInput): {
  valid: boolean;
  errors: RegisterFormErrors;
} {
  const errors: RegisterFormErrors = {};

  if (input.fullName.trim().length < 2) {
    errors.fullName = 'Informe seu nome completo.';
  }
  if (!isValidEmail(input.email)) {
    errors.email = 'Informe um email válido.';
  }
  if (!isValidPhone(input.phone)) {
    errors.phone = 'Informe um telefone válido com DDD ou 9 dígitos.';
  }
  if (input.password.length < 8) {
    errors.password = 'Crie uma senha com pelo menos 8 caracteres.';
  }
  if (input.confirmPassword !== input.password) {
    errors.confirmPassword = 'As senhas informadas não coincidem.';
  }

  return {
    valid: Object.keys(errors).length === 0,
    errors,
  };
}

export function applyOtpKeypadInput(
  currentCode: string,
  key: string,
  maxLength = 6
): string {
  const cleaned = extractDigits(currentCode).slice(0, maxLength);
  if (key === 'backspace') {
    return cleaned.slice(0, -1);
  }
  const digit = extractDigits(key);
  if (!digit) return cleaned;
  return (cleaned + digit).slice(0, maxLength);
}

export function mapClerkErrorMessage(err: unknown): string {
  if (!err || typeof err !== 'object') {
    return 'Não foi possível concluir a autenticação. Tente novamente.';
  }

  const maybeClerkErr = err as {
    code?: string;
    message?: string;
    longMessage?: string;
    errors?: Array<{ code?: string; longMessage?: string; message?: string }>;
  };

  const firstErr = maybeClerkErr.errors?.[0];
  const code = firstErr?.code ?? maybeClerkErr.code ?? '';

  switch (code) {
    case 'form_identifier_not_found':
      return 'Nenhuma conta encontrada com este email.';
    case 'form_password_incorrect':
      return 'Email ou senha incorretos.';
    case 'form_code_incorrect':
      return 'Código de verificação inválido. Confira e tente novamente.';
    case 'form_identifier_exists':
      return 'Já existe uma conta cadastrada com este email.';
    case 'form_password_pwned':
      return 'Escolha uma senha mais forte e menos comum.';
    case 'form_param_format_invalid':
      return 'Formato de email ou telefone inválido.';
    case 'verification_expired':
      return 'O código expirou. Solicite um novo código abaixo.';
    default:
      return (
        firstErr?.longMessage ||
        firstErr?.message ||
        maybeClerkErr.longMessage ||
        maybeClerkErr.message ||
        'Erro ao autenticar. Verifique os dados e tente novamente.'
      );
  }
}
