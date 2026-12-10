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
  title: 'OPEK-OS // Tactile Spatial Desktop — Achmad Taufiqur Rachman',
  description:
    'Flagship tactile web operating system (OPEK-OS v4.2.6) engineered by Achmad Taufiqur Rachman (Taufiq // Opek) — featuring a 3D Kawah Ijen GIS telemetry twin, audio-reactive Web Audio GLSL synth deck, AVELORA 3D stage command center, and Sobel optical portrait inspector.',
  keywords: [
    'OPEK-OS',
    'Tactile Spatial Desktop',
    'Achmad Taufiqur Rachman',
    'Taufiq',
    'Opek',
    'OrangUwU',
    'Kawah Ijen 3D GIS',
    'Smart-Node DVRP',
    'React Three Fiber',
    'GLSL Shaders',
    'Teenage Engineering UI',
    'GSAP Draggable',
    'Web Audio API',
    'Banyuwangi',
    'SMAN 1 Giri',
  ],
  authors: [
    {
      name: 'Achmad Taufiqur Rachman (Taufiq // Opek)',
      url: 'https://github.com/OrangUwU',
    },
  ],
  creator: 'Achmad Taufiqur Rachman',
  openGraph: {
    type: 'website',
    locale: 'en_US',
    url: 'https://portfolioopek.vercel.app',
    siteName: 'OPEK-OS // TACTILE SPATIAL DESKTOP',
    title: 'OPEK-OS // Tactile Spatial Desktop (v4.2.6)',
    description:
      'Interactive industrial Web OS by Achmad Taufiqur Rachman — 3D Kawah Ijen Geopark Digital Twin, OP-DECK.FM Web Audio GLSL Synth, AVELORA 3D Stage Command Center, and GLSL Optical Portrait Inspector.',
  },
  twitter: {
    card: 'summary_large_image',
    title: 'OPEK-OS // Tactile Spatial Desktop',
    description:
      'Precision CNC-aluminum Web OS: 3D Mt. Ijen Telemetry, FFT Liquid-Chrome Synth Deck, AVELORA Stage Visualizer & Optical Sobel Inspector.',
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
