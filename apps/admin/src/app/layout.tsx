import './globals.css';
import { Inter } from 'next/font/google';
import type { Metadata } from 'next';
import { Providers } from './providers';
import AdminLayout from './layout-content';
import { ToastHost } from './toast';

const inter = Inter({ subsets: ['latin'], display: 'swap' });

export const metadata: Metadata = {
  title: 'Unsaid — Admin',
  description: 'Moderation and operational dashboard for Unsaid.',
  robots: { index: false, follow: false },
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body className={inter.className}>
        <Providers>
          <ToastHost>
            <AdminLayout>{children}</AdminLayout>
          </ToastHost>
        </Providers>
      </body>
    </html>
  );
}
