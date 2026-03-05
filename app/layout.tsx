import type { Metadata } from 'next'
import { Bebas_Neue, IBM_Plex_Mono, IBM_Plex_Sans } from 'next/font/google'
import { Analytics } from '@vercel/analytics/next'
import './globals.css'

const bebasNeue = Bebas_Neue({
  weight: '400',
  subsets: ['latin'],
  variable: '--font-bebas',
  display: 'swap',
})

const ibmPlexMono = IBM_Plex_Mono({
  weight: ['400', '600'],
  subsets: ['latin'],
  variable: '--font-ibm-mono',
  display: 'swap',
})

const ibmPlexSans = IBM_Plex_Sans({
  weight: ['400', '600'],
  style: ['normal', 'italic'],
  subsets: ['latin'],
  variable: '--font-ibm-sans',
  display: 'swap',
})

export const metadata: Metadata = {
  title: 'AI Doomsday Clock — Prediction Accountability Tracker',
  description:
    'Tech execs keep predicting AI will replace all jobs within months. We track every claim, every deadline, every broken promise. With receipts.',
  openGraph: {
    title: "AI Doomsday Clock — Who's Been Wrong?",
    description: 'Tracking every "AI will replace your job in X months" prediction. With receipts.',
    type: 'website',
  },
  twitter: {
    card: 'summary_large_image',
    title: 'AI Doomsday Clock',
    description: 'Every AI doom prediction tracked. Every deadline logged.',
  },
}

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className="dark">
      <body className={`${bebasNeue.variable} ${ibmPlexMono.variable} ${ibmPlexSans.variable} font-sans`}>
        {children}
        <Analytics />
      </body>
    </html>
  )
}
