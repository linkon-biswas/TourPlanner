import type { Metadata } from 'next';
import './globals.css';

export const metadata: Metadata = {
  title: 'GhureBerai — Day-by-Day Place Guide & Route Map for Bangladesh',
  description:
    'Search any city or tourist destination across Bangladesh and instantly get a day-by-day geo-clustered roadmap, interactive route map, and verified local spot updates.',
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" suppressHydrationWarning>
      <body className="min-h-screen bg-[#f7d9c6] text-[#1d1a1c] antialiased transition-colors duration-300 dark:bg-[#0c1017] dark:text-zinc-100">
        {children}
      </body>
    </html>
  );
}
