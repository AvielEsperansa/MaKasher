import type { Metadata, Viewport } from 'next';
import './globals.css';

export const metadata: Metadata = {
  title: 'KosherLens — סורק תפריטים כשר לחו״ל | AI Menu Scanner',
  description:
    'האפליקציה החכמה לשומרי כשרות בחו״ל: סריקת תפריטים מהירה, רמזור כשרות הלכתי (בטוח, מותנה, אסור), וכרטיס פנייה למלצר בשפת המקום.',
  manifest: '/manifest.json',
  icons: {
    icon: '/icon.svg',
    apple: '/icon-192.png',
  },
  appleWebApp: {
    capable: true,
    statusBarStyle: 'default',
    title: 'KosherLens',
  },
};

export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
  maximumScale: 1,
  userScalable: false,
  themeColor: '#059669',
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="he" dir="rtl">
      <head>
        <link rel="icon" href="/icon.svg" type="image/svg+xml" />
        <link rel="apple-touch-icon" href="/icon-192.png" />
      </head>
      <body className="bg-slate-100 font-sans antialiased selection:bg-emerald-200 selection:text-emerald-900">
        <div className="max-w-md mx-auto min-h-screen bg-slate-50 shadow-2xl relative flex flex-col border-x border-slate-200/60">
          {children}
        </div>
      </body>
    </html>
  );
}
