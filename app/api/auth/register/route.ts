import { randomInt } from 'node:crypto';
import { NextRequest, NextResponse } from 'next/server';
import { clerkClient } from '@clerk/nextjs/server';
import {
  RegisterFormInput,
  extractDigits,
  mapClerkErrorMessage,
  splitFullName,
  validateRegisterForm,
} from '@/lib/auth';

export async function POST(req: NextRequest) {
  if (!process.env.CLERK_SECRET_KEY || !process.env.NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY) {
    return NextResponse.json(
      { error: 'Clerk não configurado neste ambiente.' },
      { status: 503 }
    );
  }

  let body: Partial<RegisterFormInput>;
  try {
    body = (await req.json()) as Partial<RegisterFormInput>;
  } catch {
    return NextResponse.json(
      { error: 'Dados inválidos para cadastro.' },
      { status: 400 }
    );
  }

  const input: RegisterFormInput = {
    fullName: typeof body.fullName === 'string' ? body.fullName.trim() : '',
    email: typeof body.email === 'string' ? body.email.trim().toLowerCase() : '',
    countryCode:
      typeof body.countryCode === 'string' ? body.countryCode.trim() : '+55',
    phone: typeof body.phone === 'string' ? body.phone : '',
    password: typeof body.password === 'string' ? body.password : '',
    confirmPassword:
      typeof body.confirmPassword === 'string' ? body.confirmPassword : '',
  };

  const validation = validateRegisterForm(input);
  if (!validation.valid) {
    const firstMessage =
      Object.values(validation.errors)[0] || 'Dados inválidos no formulário.';
    return NextResponse.json({ error: firstMessage }, { status: 400 });
  }

  try {
    const client = await clerkClient();
    const { firstName, lastName } = splitFullName(input.fullName);
    const phoneDigits = extractDigits(input.phone);
    const e164Phone = `${input.countryCode}${phoneDigits}`;

    let user;
    try {
      user = await client.users.createUser({
        emailAddress: [input.email],
        phoneNumber: [e164Phone],
        password: input.password,
        firstName: firstName || input.fullName,
        lastName: lastName || undefined,
        publicMetadata: {
          phone: e164Phone,
        },
        unsafeMetadata: {
          phone: e164Phone,
        },
      });
    } catch (innerErr) {
      const clerkErrObj = innerErr as {
        message?: string;
        longMessage?: string;
        errors?: Array<{ code?: string; message?: string; longMessage?: string }>;
      };
      const firstErrMsg =
        clerkErrObj?.errors?.[0]?.longMessage ||
        clerkErrObj?.errors?.[0]?.message ||
        clerkErrObj?.longMessage ||
        clerkErrObj?.message ||
        '';
      const lowerMsg = firstErrMsg.toLowerCase();
      if (lowerMsg.includes('phone_number') && lowerMsg.includes('not enabled')) {
        user = await client.users.createUser({
          emailAddress: [input.email],
          password: input.password,
          firstName: firstName || input.fullName,
          lastName: lastName || undefined,
          publicMetadata: {
            phone: e164Phone,
          },
          unsafeMetadata: {
            phone: e164Phone,
          },
        });
      } else if (
        lowerMsg.includes('from this country') ||
        lowerMsg.includes('currently not supported')
      ) {
        // Clerk dev instances restrict SMS country codes (e.g. +55 Brazil) even when phone_number is required.
        // Store the user's real phone in metadata and attach an unverified non-routable fictional NANP 555-01xx reserved number.
        const fictionalAreaCodes = [
          '202', '212', '213', '305', '310', '312', '404', '415', '512', '617',
          '702', '713', '786', '917',
        ];
        const area = fictionalAreaCodes[randomInt(fictionalAreaCodes.length)];
        const suffix = String(randomInt(100)).padStart(2, '0');
        const reservedPlaceholder = `+1${area}55501${suffix}`;
        user = await client.users.createUser({
          emailAddress: [input.email],
          phoneNumber: [reservedPlaceholder],
          phoneNumberIdentificationStatus: ['reserved'],
          password: input.password,
          firstName: firstName || input.fullName,
          lastName: lastName || undefined,
          publicMetadata: {
            phone: e164Phone,
          },
          unsafeMetadata: {
            phone: e164Phone,
          },
        });
      } else {
        throw innerErr;
      }
    }

    const token = await client.signInTokens.createSignInToken({
      userId: user.id,
      expiresInSeconds: 300,
      secondFactorVerification: 'fresh',
    });

    return NextResponse.json({
      ticket: token.token,
      firstName: user.firstName || firstName || input.fullName,
      fullName: input.fullName,
      email: input.email,
    });
  } catch (err) {
    const message = mapClerkErrorMessage(err);
    const status = message.includes('Já existe uma conta') ? 409 : 400;
    return NextResponse.json({ error: message }, { status });
  }
}
