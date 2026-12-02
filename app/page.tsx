import ClerkAuthAdapter from '@/components/ClerkAuthAdapter';
import PreviewAuthAdapter from '@/components/PreviewAuthAdapter';
import { AuthScreenMode } from '@/lib/auth';
import { AppTab } from '@/lib/booking';

interface HomePageProps {
  searchParams: Promise<{ autostart?: string; onboarding?: string; tab?: string }>;
}

const VALID_TABS: readonly AppTab[] = [
  'home',
  'details',
  'appointments',
  'messages',
  'account',
];

export default async function HomePage({ searchParams }: HomePageProps) {
  const params = await searchParams;
  const autostart = params?.autostart === '1';
  const showOnboarding = params?.onboarding === '1' && !autostart;
  const initialAuthMode: AuthScreenMode =
    params?.tab === 'register' ? 'register' : 'login';
  const requestedTab = VALID_TABS.includes(params?.tab as AppTab)
    ? (params?.tab as AppTab)
    : 'home';

  const clerkConfigured = Boolean(
    process.env.NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY && process.env.CLERK_SECRET_KEY
  );

  const Adapter = clerkConfigured ? ClerkAuthAdapter : PreviewAuthAdapter;

  return (
    <Adapter
      key={`${clerkConfigured ? 'clerk' : 'preview'}-${showOnboarding ? 'onb' : 'auth'}-${autostart ? 'auto' : 'std'}-${initialAuthMode}-${requestedTab}`}
      initialShowOnboarding={showOnboarding}
      initialAutostart={autostart}
      initialAuthMode={initialAuthMode}
      initialTab={requestedTab}
    />
  );
}
