import type { Metadata } from 'next';
import { Plus_Jakarta_Sans, IBM_Plex_Mono } from 'next/font/google';
import './globals.css';

const plusJakarta = Plus_Jakarta_Sans({
  subsets: ['latin'],
  weight: ['400', '500', '600', '700'],
  variable: '--font-sans',
  display: 'swap',
});

const ibmPlexMono = IBM_Plex_Mono({
  subsets: ['latin'],
  weight: ['400', '500', '600'],
  variable: '--font-mono',
  display: 'swap',
});

export const metadata: Metadata = {
  title: 'Pathfinder Ω-001 — Computational Scaling Laboratory',
  description:
    'Isolated mathematical research sandbox for investigating square matrix multiplication, exact arithmetic counters, numerical verification, and asymptotic scaling.',
  openGraph: {
    title: 'Pathfinder Ω-001 — Computational Scaling Laboratory',
    description:
      'Isolated mathematical research sandbox for investigating square matrix multiplication, exact arithmetic counters, numerical verification, and asymptotic scaling.',
    type: 'website',
  },
  twitter: {
    card: 'summary_large_image',
    title: 'Pathfinder Ω-001 — Computational Scaling Laboratory',
    description:
      'Isolated mathematical research sandbox for investigating square matrix multiplication, exact arithmetic counters, numerical verification, and asymptotic scaling.',
  },
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" suppressHydrationWarning className={`${plusJakarta.variable} ${ibmPlexMono.variable}`}>
      <body
        suppressHydrationWarning
        className="min-h-screen bg-[#F8FAFC] text-[#0F172A] font-sans antialiased selection:bg-blue-100 selection:text-blue-900"
      >
        {children}
      </body>
    </html>
  );
}
