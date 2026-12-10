import { NextRequest, NextResponse } from 'next/server';
import { auth, clerkClient } from '@clerk/nextjs/server';
import { mapClerkErrorMessage } from '@/lib/auth';
import { validatePasswordChangeInput } from '@/lib/profile';

interface SecurityPatchBody {
  currentPassword?: unknown;
  newPassword?: unknown;
  confirmNewPassword?: unknown;
}

export async function POST(req: NextRequest) {
  if (!process.env.CLERK_SECRET_KEY || !process.env.NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY) {
    return NextResponse.json(
      { error: 'Autenticação Clerk não configurada neste ambiente.' },
      { status: 503 }
    );
  }

  const { userId } = await auth();
  if (!userId) {
    return NextResponse.json(
      { error: 'Sessão expirada. Faça login novamente.' },
      { status: 401 }
    );
  }

  let body: SecurityPatchBody;
  try {
    body = (await req.json()) as SecurityPatchBody;
  } catch {
    return NextResponse.json(
      { error: 'Formato de dados inválido.' },
      { status: 400 }
    );
  }

  const input = {
    currentPassword:
      typeof body.currentPassword === 'string' ? body.currentPassword : '',
    newPassword: typeof body.newPassword === 'string' ? body.newPassword : '',
    confirmNewPassword:
      typeof body.confirmNewPassword === 'string'
        ? body.confirmNewPassword
        : '',
  };

  const validation = validatePasswordChangeInput(input);
  if (!validation.valid) {
    const firstErr =
      Object.values(validation.errors)[0] ||
      'Verifique os campos de senha e tente novamente.';
    return NextResponse.json({ error: firstErr }, { status: 400 });
  }

  try {
    const client = await clerkClient();

    try {
      await client.users.verifyPassword({
        userId,
        password: input.currentPassword,
      });
    } catch {
      return NextResponse.json(
        { error: 'Senha atual incorreta.' },
        { status: 400 }
      );
    }

    await client.users.updateUser(userId, {
      password: input.newPassword,
    });

    return NextResponse.json({
      success: true,
      message: 'Senha atualizada com segurança.',
    });
  } catch (err) {
    return NextResponse.json(
      { error: mapClerkErrorMessage(err) },
      { status: 400 }
    );
  }
}
