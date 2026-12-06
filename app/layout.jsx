import './base.css';
import './extra.css';
import { SITE } from '@/lib/site';

export const metadata = {
  metadataBase: new URL(
    process.env.NEXT_PUBLIC_SITE_URL || 'https://sybh-forum.app.workbuddy.host',
  ),
  title: {
    default: `${SITE.name} · ${SITE.shortName}`,
    template: `%s · ${SITE.name}`,
  },
  description: SITE.description,
  applicationName: SITE.name,
  manifest: '/manifest.webmanifest',
  icons: {
    icon: [{ url: '/icon.png', sizes: '512x512', type: 'image/png' }],
    apple: [{ url: '/apple-touch-icon.png', sizes: '512x512' }],
  },
  openGraph: {
    title: `${SITE.name} · ${SITE.shortName}`,
    description: SITE.description,
    siteName: SITE.name,
    locale: 'zh_CN',
    type: 'website',
    images: [{ url: '/api/og', width: 1200, height: 630, alt: `${SITE.fullName}（校徽）` }],
  },
  twitter: {
    card: 'summary_large_image',
    title: `${SITE.name} · ${SITE.shortName}`,
    description: SITE.description,
    images: ['/api/og'],
  },
};

export const viewport = {
  width: 'device-width',
  initialScale: 1,
  maximumScale: 1,
  themeColor: [
    { media: '(prefers-color-scheme: light)', color: '#f6faf7' },
    { media: '(prefers-color-scheme: dark)', color: '#0f1a14' },
  ],
};

const themeBoot = `(function(){try{var t=localStorage.getItem('sybh-theme');if(t!=='dark'&&t!=='light'){t='light';}document.documentElement.dataset.theme=t;document.documentElement.style.colorScheme=t;}catch(e){document.documentElement.dataset.theme='light';}})();`;

export default function RootLayout({ children }) {
  return (
    <html lang="zh-CN" data-theme="light" suppressHydrationWarning>
      <head>
        <link rel="preload" as="image" href="/logos/emblem-128.png" />
        <script dangerouslySetInnerHTML={{ __html: themeBoot }} />
      </head>
      <body>{children}</body>
    </html>
  );
}
