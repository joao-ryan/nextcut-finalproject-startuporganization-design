import { NextRequest, NextResponse } from 'next/server';
import { auth, clerkClient } from '@clerk/nextjs/server';
import { mapClerkErrorMessage, splitFullName } from '@/lib/auth';
import {
  MemberTierId,
  parseSafeImageDataUrl,
  resolveMemberTierByPoints,
  validateProfileUpdateInput,
} from '@/lib/profile';

interface ProfilePatchBody {
  fullName?: unknown;
  email?: unknown;
  location?: unknown;
  phone?: unknown;
  preferredStyle?: unknown;
  avatarDataUrl?: unknown;
  removeAvatar?: unknown;
  notificationsEnabled?: unknown;
}

export async function PATCH(req: NextRequest) {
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

  let body: ProfilePatchBody;
  try {
    body = (await req.json()) as ProfilePatchBody;
  } catch {
    return NextResponse.json(
      { error: 'Formato de dados inválido.' },
      { status: 400 }
    );
  }

  try {
    const client = await clerkClient();
    const existingUser = await client.users.getUser(userId);
    const existingPublic = (existingUser.publicMetadata || {}) as Record<string, unknown>;
    const existingUnsafe = (existingUser.unsafeMetadata || {}) as Record<string, unknown>;

    // Notification-only fast toggle
    if (
      typeof body.notificationsEnabled === 'boolean' &&
      body.fullName === undefined &&
      body.avatarDataUrl === undefined &&
      body.removeAvatar === undefined
    ) {
      await client.users.updateUser(userId, {
        publicMetadata: {
          ...existingPublic,
          notificationsEnabled: body.notificationsEnabled,
        },
      });
      return NextResponse.json({
        notificationsEnabled: body.notificationsEnabled,
      });
    }

    const fullName =
      typeof body.fullName === 'string'
        ? body.fullName.trim()
        : [existingUser.firstName, existingUser.lastName].filter(Boolean).join(' ');
    const email =
      typeof body.email === 'string'
        ? body.email.trim().toLowerCase()
        : existingUser.primaryEmailAddress?.emailAddress ||
          existingUser.emailAddresses[0]?.emailAddress ||
          '';
    const location =
      typeof body.location === 'string'
        ? body.location.trim()
        : String(existingPublic.location || existingUnsafe.location || 'Sua Cidade, UF');
    const phone =
      typeof body.phone === 'string'
        ? body.phone.trim()
        : String(existingUnsafe.phone || existingPublic.phone || '');
    const preferredStyle =
      typeof body.preferredStyle === 'string'
        ? body.preferredStyle.trim()
        : String(existingUnsafe.preferredStyle || existingPublic.preferredStyle || '');
    const avatarDataUrl =
      typeof body.avatarDataUrl === 'string' ? body.avatarDataUrl.trim() : null;
    const removeAvatar = body.removeAvatar === true;

    const validation = validateProfileUpdateInput({
      fullName,
      email,
      location,
      phone,
      preferredStyle,
      avatarDataUrl,
      removeAvatar,
    });

    if (!validation.valid) {
      const firstErr =
        Object.values(validation.errors)[0] || 'Dados de perfil inválidos.';
      return NextResponse.json({ error: firstErr }, { status: 400 });
    }

    const { firstName, lastName } = splitFullName(fullName);
    let updatedAvatarUrl = existingUser.imageUrl;

    if (removeAvatar) {
      try {
        const afterDelete = await client.users.deleteUserProfileImage(userId);
        updatedAvatarUrl = afterDelete.imageUrl;
      } catch {
        // Ignore if user didn't have a custom profile image stored
      }
    } else if (avatarDataUrl && avatarDataUrl.startsWith('data:image/')) {
      const parsedImage = parseSafeImageDataUrl(avatarDataUrl);
      if (!parsedImage) {
        return NextResponse.json(
          { error: 'Imagem inválida. Envie um arquivo PNG, JPG ou WEBP de até 2MB.' },
          { status: 400 }
        );
      }
      const imageBlob = new Blob([Buffer.from(parsedImage.buffer)], {
        type: parsedImage.mimeType,
      });
      const file = new File([imageBlob], `avatar.${parsedImage.extension}`, {
        type: parsedImage.mimeType,
      });
      const afterPhoto = await client.users.updateUserProfileImage(userId, {
        file,
      });
      updatedAvatarUrl = afterPhoto.imageUrl;
    }

    const notificationsEnabled =
      typeof body.notificationsEnabled === 'boolean'
        ? body.notificationsEnabled
        : typeof existingPublic.notificationsEnabled === 'boolean'
          ? existingPublic.notificationsEnabled
          : true;

    const points =
      typeof existingPublic.points === 'number' ? existingPublic.points : 0;
    const memberLevel =
      (existingPublic.memberLevel as MemberTierId | undefined) ||
      resolveMemberTierByPoints(points);

    const updatedUser = await client.users.updateUser(userId, {
      firstName: firstName || fullName,
      lastName: lastName || '',
      publicMetadata: {
        ...existingPublic,
        location: location || 'Sua Cidade, UF',
        phone,
        preferredStyle,
        memberLevel,
        points,
        notificationsEnabled,
        ...(avatarDataUrl && avatarDataUrl.startsWith('/assets/')
          ? { customAvatarUrl: avatarDataUrl }
          : removeAvatar
            ? { customAvatarUrl: null }
            : {}),
      },
      unsafeMetadata: {
        ...existingUnsafe,
        location: location || 'Sua Cidade, UF',
        phone,
        preferredStyle,
      },
    });

    const resolvedAvatar =
      avatarDataUrl && avatarDataUrl.startsWith('/assets/')
        ? avatarDataUrl
        : removeAvatar
          ? undefined
          : updatedUser.imageUrl || updatedAvatarUrl || undefined;

    return NextResponse.json({
      firstName: updatedUser.firstName || firstName || fullName,
      fullName:
        [updatedUser.firstName, updatedUser.lastName].filter(Boolean).join(' ') ||
        fullName,
      email:
        updatedUser.primaryEmailAddress?.emailAddress ||
        updatedUser.emailAddresses[0]?.emailAddress ||
        email,
      location: location || 'Sua Cidade, UF',
      phone,
      preferredStyle,
      avatarUrl: resolvedAvatar,
      memberLevel,
      points,
      notificationsEnabled,
    });
  } catch (err) {
    return NextResponse.json(
      { error: mapClerkErrorMessage(err) },
      { status: 400 }
    );
  }
}
