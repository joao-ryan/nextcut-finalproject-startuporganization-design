import { NextRequest, NextResponse } from 'next/server';
import { clerkClient } from '@clerk/nextjs/server';
import { validateLoginForm } from '@/lib/auth';

export async function POST(req: NextRequest) {
  if (!process.env.CLERK_SECRET_KEY || !process.env.NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY) {
    return NextResponse.json(
      { error: 'Clerk não configurado neste ambiente.' },
      { status: 503 }
    );
  }

  let body: { email?: unknown; password?: unknown };
  try {
    body = (await req.json()) as { email?: unknown; password?: unknown };
  } catch {
    return NextResponse.json(
      { error: 'Dados inválidos para login.' },
      { status: 400 }
    );
  }

  const email =
    typeof body.email === 'string' ? body.email.trim().toLowerCase() : '';
  const password = typeof body.password === 'string' ? body.password : '';

  const validation = validateLoginForm(email, password);
  if (!validation.valid) {
    return NextResponse.json(
      { error: 'Email ou senha incorretos.' },
      { status: 400 }
    );
  }

  try {
    const client = await clerkClient();
    const list = await client.users.getUserList({
      emailAddress: [email],
      limit: 1,
    });
    const user = list.data[0];
    if (!user) {
      return NextResponse.json(
        { error: 'Email ou senha incorretos.' },
        { status: 401 }
      );
    }

    const verify = await client.users.verifyPassword({
      userId: user.id,
      password,
    });

    if (!verify.verified) {
      return NextResponse.json(
        { error: 'Email ou senha incorretos.' },
        { status: 401 }
      );
    }

    const token = await client.signInTokens.createSignInToken({
      userId: user.id,
      expiresInSeconds: 300,
      secondFactorVerification: 'fresh',
    });

    return NextResponse.json({
      ticket: token.token,
      firstName: user.firstName || 'João Ryan',
      fullName:
        [user.firstName, user.lastName].filter(Boolean).join(' ') ||
        user.firstName ||
        'João Ryan',
      email,
    });
  } catch {
    return NextResponse.json(
      { error: 'Email ou senha incorretos.' },
      { status: 401 }
    );
  }
}
