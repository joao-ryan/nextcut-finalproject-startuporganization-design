import { NextResponse } from 'next/server';
import { auth, currentUser } from '@clerk/nextjs/server';

export async function GET() {
  const configured = Boolean(
    process.env.NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY &&
      process.env.CLERK_SECRET_KEY
  );

  if (!configured) {
    return NextResponse.json({
      configured: false,
      authenticated: false,
      userId: null,
      firstName: null,
    });
  }

  try {
    const { userId } = await auth();
    if (!userId) {
      return NextResponse.json({
        configured: true,
        authenticated: false,
        userId: null,
        firstName: null,
      });
    }

    const user = await currentUser();
    return NextResponse.json({
      configured: true,
      authenticated: true,
      userId,
      firstName: user?.firstName ?? null,
    });
  } catch {
    return NextResponse.json(
      {
        configured: true,
        authenticated: false,
        userId: null,
        firstName: null,
      },
      { status: 401 }
    );
  }
}
