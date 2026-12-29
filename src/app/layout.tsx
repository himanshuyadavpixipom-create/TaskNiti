import type { Metadata, Viewport } from 'next';
import localFont from 'next/font/local';
import './globals.css';

const jakarta = localFont({
  src: [
    { path: '../../public/fonts/PlusJakartaSans-400.woff2', weight: '400', style: 'normal' },
    { path: '../../public/fonts/PlusJakartaSans-500.woff2', weight: '500', style: 'normal' },
    { path: '../../public/fonts/PlusJakartaSans-600.woff2', weight: '600', style: 'normal' },
    { path: '../../public/fonts/PlusJakartaSans-700.woff2', weight: '700', style: 'normal' },
    { path: '../../public/fonts/PlusJakartaSans-800.woff2', weight: '800', style: 'normal' },
  ],
  variable: '--font-jakarta',
  display: 'swap',
});

const devanagari = localFont({
  src: [
    { path: '../../public/fonts/NotoSansDevanagari-400.woff2', weight: '400', style: 'normal' },
    { path: '../../public/fonts/NotoSansDevanagari-600.woff2', weight: '600', style: 'normal' },
    { path: '../../public/fonts/NotoSansDevanagari-700.woff2', weight: '700', style: 'normal' },
  ],
  variable: '--font-devanagari',
  display: 'swap',
  preload: false,
});

export const metadata: Metadata = {
  metadataBase: new URL(process.env.APP_URL ?? 'http://localhost:3000'),
  title: { default: 'TaskNiti | The right way to work', template: '%s | TaskNiti' },
  description: 'Simple, affordable task management for growing teams. Plan projects, assign tasks and track progress in one place.',
  applicationName: 'TaskNiti',
  manifest: '/manifest.webmanifest',
  icons: {
    icon: [
      { url: '/favicon.svg', type: 'image/svg+xml' },
      { url: '/icon-32.png', sizes: '32x32', type: 'image/png' },
    ],
    apple: '/apple-touch-icon.png',
  },
  openGraph: {
    type: 'website',
    siteName: 'TaskNiti',
    title: 'TaskNiti | The right way to work',
    description: 'Simple, affordable task management for growing teams.',
    images: [{ url: '/og-image.png', width: 1200, height: 630, alt: 'TaskNiti' }],
  },
  twitter: { card: 'summary_large_image' },
  appleWebApp: { capable: true, title: 'TaskNiti', statusBarStyle: 'default' },
};

export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
  viewportFit: 'cover',
  themeColor: [
    { media: '(prefers-color-scheme: light)', color: '#FFFFFF' },
    { media: '(prefers-color-scheme: dark)', color: '#0B2223' },
  ],
};

const themeScript = `(function(){try{var t=localStorage.getItem('taskniti_theme');if(!t){t=window.matchMedia('(prefers-color-scheme: dark)').matches?'dark':'light'}document.documentElement.setAttribute('data-theme',t)}catch(e){document.documentElement.setAttribute('data-theme','light')}})();`;

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" data-theme="light" suppressHydrationWarning className={`${jakarta.variable} ${devanagari.variable}`}>
      <head>
        <script dangerouslySetInnerHTML={{ __html: themeScript }} />
      </head>
      <body>{children}</body>
    </html>
  );
}
