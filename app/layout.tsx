import type { Metadata } from 'next';
import { Suspense } from 'react';
import { Inter } from 'next/font/google';
import './globals.css';
import { AuthLayout } from '@/components/auth-layout';

const inter = Inter({ subsets: ['latin'] });

export const metadata: Metadata = {
  title: 'Student Project Tracker',
  description: 'Manage student teams, project reviews, and progress.',
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body className={inter.className}>
        <Suspense fallback={null}><AuthLayout>{children}</AuthLayout></Suspense>
      </body>
    </html>
  );
}
