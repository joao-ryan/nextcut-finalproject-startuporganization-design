import type { Metadata, Viewport } from 'next';
import { DM_Sans, Plus_Jakarta_Sans } from 'next/font/google';
import { ClerkProvider } from '@clerk/nextjs';
import './globals.css';
import PWARegister from '@/components/PWARegister';

const plusJakarta = Plus_Jakarta_Sans({
  subsets: ['latin'],
  weight: ['500', '600', '700'],
  variable: '--font-plus-jakarta',
  display: 'swap',
});

const dmSans = DM_Sans({
  subsets: ['latin'],
  weight: ['400', '500', '700'],
  variable: '--font-dm-sans',
  display: 'swap',
});

export const viewport: Viewport = {
  themeColor: '#0B0F47',
  width: 'device-width',
  initialScale: 1,
  viewportFit: 'cover',
};

export const metadata: Metadata = {
  title: 'NextCut - Agendamento Inteligente',
  description:
    'Agendamento inteligente de barbearias e produtos de beleza para web e aplicativo Android.',
  applicationName: 'NextCut',
  appleWebApp: {
    capable: true,
    statusBarStyle: 'black-translucent',
    title: 'NextCut',
  },
  icons: {
    icon: [
      { url: '/favicon.ico', sizes: 'any' },
      { url: '/icon.svg', type: 'image/svg+xml' },
    ],
    apple: '/apple-touch-icon.png',
  },
  openGraph: {
    title: 'NextCut - Agendamento Inteligente',
    description:
      'Agendamento inteligente de barbearias e produtos de beleza para web e aplicativo Android.',
    type: 'website',
    siteName: 'NextCut',
  },
  twitter: {
    card: 'summary_large_image',
    title: 'NextCut - Agendamento Inteligente',
    description:
      'Agendamento inteligente de barbearias e produtos de beleza para web e aplicativo Android.',
  },
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const publishableKey = process.env.NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY;

  const content = (
    <html
      lang="pt-BR"
      className={`${plusJakarta.variable} ${dmSans.variable}`}
    >
      <body suppressHydrationWarning>
        <PWARegister />
        {children}
      </body>
    </html>
  );

  if (publishableKey) {
    return (
      <ClerkProvider publishableKey={publishableKey}>
        {content}
      </ClerkProvider>
    );
  }

  return content;
}
