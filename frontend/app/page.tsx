import ApiAuthAdapter from '@/components/ApiAuthAdapter';
import ClerkAuthAdapter from '@/components/ClerkAuthAdapter';
import PreviewAuthAdapter from '@/components/PreviewAuthAdapter';
import { AuthScreenMode } from '@/lib/auth';
import { AppTab } from '@/lib/booking';
import { CheckoutStep } from '@/lib/checkout';
import type { WorkspaceMode } from '@/types/domain';

interface HomePageProps {
  searchParams: Promise<{
    autostart?: string;
    onboarding?: string;
    tab?: string;
    step?: string;
    mode?: string;
  }>;
}

const VALID_TABS: readonly AppTab[] = [
  'home',
  'details',
  'appointments',
  'messages',
  'account',
];

export const dynamic = 'force-dynamic';

export default async function HomePage({ searchParams }: HomePageProps) {
  const params = await searchParams;
  const autostart = params?.autostart === '1';
  const showOnboarding = params?.onboarding === '1' && !autostart;
  const initialAuthMode: AuthScreenMode =
    params?.tab === 'register' ? 'register' : 'login';
  const requestedTab = VALID_TABS.includes(params?.tab as AppTab)
    ? (params?.tab as AppTab)
    : 'home';
  const requestedStep: CheckoutStep =
    params?.step === 'invoice' || params?.step === 'detail'
      ? params.step
      : 'book';
  const initialWorkspaceMode: WorkspaceMode =
    params?.mode === 'saas' ? 'saas' : 'client';

  const dataSource = process.env.NEXT_PUBLIC_DATA_SOURCE;
  const clerkConfigured = Boolean(
    process.env.NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY && process.env.CLERK_SECRET_KEY
  );
  const googleMapsApiKey =
    process.env.VITE_GOOGLE_MAPS_API_KEY ||
    process.env.NEXT_PUBLIC_GOOGLE_MAPS_API_KEY ||
    '';

  const Adapter = dataSource === 'api' ? ApiAuthAdapter : (clerkConfigured ? ClerkAuthAdapter : PreviewAuthAdapter);

  return (
    <Adapter
      key={`${dataSource === 'api' ? 'api' : clerkConfigured ? 'clerk' : 'preview'}-${showOnboarding ? 'onb' : 'auth'}-${autostart ? 'auto' : 'std'}-${initialAuthMode}-${requestedTab}-${requestedStep}-${initialWorkspaceMode}`}
      initialShowOnboarding={showOnboarding}
      initialAutostart={autostart}
      initialAuthMode={initialAuthMode}
      initialTab={requestedTab}
      initialCheckoutStep={requestedStep}
      initialWorkspaceMode={initialWorkspaceMode}
      googleMapsApiKey={googleMapsApiKey}
    />
  );
}
