import type { Metadata } from 'next';
import type { ReactNode } from 'react';
import { DEFAULT_LOCALE } from '@charity-connect/shared';
import './globals.css';

export const metadata: Metadata = {
  title: 'Charity Connect - Admin',
  description: 'Administration panel for the Charity Connect platform.',
};

export default function RootLayout({ children }: { children: ReactNode }) {
  // DEFAULT_LOCALE is 'am-ET'; the <html lang> uses just the language subtag.
  return (
    <html lang={DEFAULT_LOCALE.split('-')[0]}>
      <body>{children}</body>
    </html>
  );
}
