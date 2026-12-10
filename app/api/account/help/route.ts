import { randomInt } from 'node:crypto';
import { NextRequest, NextResponse } from 'next/server';
import { validateHelpRequestInput } from '@/lib/profile';

interface HelpRequestBody {
  name?: unknown;
  email?: unknown;
  description?: unknown;
}

export async function POST(req: NextRequest) {
  let body: HelpRequestBody;
  try {
    body = (await req.json()) as HelpRequestBody;
  } catch {
    return NextResponse.json(
      { error: 'Dados inválidos na solicitação de ajuda.' },
      { status: 400 }
    );
  }

  const input = {
    name: typeof body.name === 'string' ? body.name.trim() : '',
    email: typeof body.email === 'string' ? body.email.trim().toLowerCase() : '',
    description:
      typeof body.description === 'string' ? body.description.trim() : '',
  };

  const validation = validateHelpRequestInput(input);
  if (!validation.valid) {
    const firstErr =
      Object.values(validation.errors)[0] ||
      'Preencha todos os campos corretamente.';
    return NextResponse.json({ error: firstErr }, { status: 400 });
  }

  const protocol = `NC-${randomInt(100000, 999999)}`;

  return NextResponse.json({
    protocol,
    message: `Solicitação ${protocol} recebida! Nossa equipe responderá em ${input.email}.`,
  });
}
