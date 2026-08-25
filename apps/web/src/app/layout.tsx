import './globals.css';
import type { Metadata, Viewport } from 'next';
import { Inter } from 'next/font/google';
import { Providers } from './providers';
import { ToastHost } from '@/components/ui/toast';
import { AuthBootstrap } from '@/components/auth-bootstrap';

const inter = Inter({
  subsets: ['latin'],
  display: 'swap',
  variable: '--font-inter',
});

export const viewport: Viewport = {
  themeColor: '#FAF7F2',
  width: 'device-width',
  initialScale: 1,
};

export const metadata: Metadata = {
  title: 'Unsaid — say what you can\u2019t say anywhere else',
  description:
    'Privacy-first anonymous emotional expression and real-time connection. A private account, an anonymous public identity.',
  applicationName: 'Unsaid',
  icons: { icon: '/favicon.svg' },
  openGraph: {
    title: 'Unsaid',
    description: 'Say what you can\u2019t say anywhere else.',
    type: 'website',
  },
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={inter.variable}>
      <body>
        <Providers>
          <ToastHost>
            <AuthBootstrap>{children}</AuthBootstrap>
          </ToastHost>
        </Providers>
      </body>
    </html>
  );
}
