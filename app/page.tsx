import NextCutApp from '@/components/NextCutApp';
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
  const showOnboarding = params?.onboarding === '1' && params?.autostart !== '1';
  const requestedTab = VALID_TABS.includes(params?.tab as AppTab)
    ? (params?.tab as AppTab)
    : 'home';

  return (
    <NextCutApp
      key={`${showOnboarding ? 'onb' : 'app'}-${requestedTab}`}
      initialShowOnboarding={showOnboarding}
      initialTab={requestedTab}
    />
  );
}
