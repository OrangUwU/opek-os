import type { Metadata, Viewport } from 'next';
import { Space_Grotesk, JetBrains_Mono } from 'next/font/google';
import './globals.css';

const spaceGrotesk = Space_Grotesk({
  subsets: ['latin'],
  weight: ['400', '500', '600', '700'],
  variable: '--font-space-grotesk',
  display: 'swap',
});

const jetbrainsMono = JetBrains_Mono({
  subsets: ['latin'],
  weight: ['400', '500', '600', '700'],
  variable: '--font-jetbrains-mono',
  display: 'swap',
});

export const metadata: Metadata = {
  metadataBase: new URL('https://portfolioopek.vercel.app'),
  title: 'OPEK-OS // Spatial Command Workspace — Achmad Taufiqur Rachman',
  description:
    'Tactile Swiss-Industrial Web Desktop OS fusing a real-time 3D Kawah Ijen GIS telemetry twin, audio-reactive Web Audio GLSL synth deck, live AVELORA event stage visualizer, and engineering command console.',
  keywords: [
    'OPEK-OS',
    'Achmad Taufiqur Rachman',
    'Taufiq',
    'Opek',
    'OrangUwU',
    'Kawah Ijen 3D GIS',
    'WebGL Portfolio',
    'React Three Fiber',
    'GLSL Shaders',
    'Teenage Engineering UI',
    'Banyuwangi',
    'SMAN 1 Giri',
  ],
  authors: [{ name: 'Achmad Taufiqur Rachman (Taufiq // Opek)', url: 'https://github.com/OrangUwU' }],
  creator: 'Achmad Taufiqur Rachman',
  openGraph: {
    type: 'website',
    locale: 'en_US',
    url: 'https://portfolioopek.vercel.app',
    siteName: 'OPEK-OS // SPATIAL COMMAND WORKSPACE',
    title: 'OPEK-OS // Spatial Command Workspace',
    description:
      'Interactive retro-futuristic Web Desktop OS by Achmad Taufiqur Rachman — featuring 3D Kawah Ijen Geopark Telemetry, Audio-Reactive GLSL Synth Deck, and Live Event Command Center.',
  },
  twitter: {
    card: 'summary_large_image',
    title: 'OPEK-OS // Spatial Command Workspace',
    description:
      'Tactile Swiss-Industrial Web Desktop OS: 3D Mt. Ijen Telemetry, Audio-Reactive GLSL Synth Lab, and AVELORA Stage Command Center.',
    creator: '@okayopek',
  },
  robots: {
    index: true,
    follow: true,
  },
};

export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
  maximumScale: 1,
  themeColor: '#121212',
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="en"
      className={`${spaceGrotesk.variable} ${jetbrainsMono.variable}`}
      suppressHydrationWarning
    >
      <body className="antialiased overflow-hidden bg-[#121212] text-[#121212]">
        {children}
      </body>
    </html>
  );
}
