import type { Metadata } from 'next'
import localFont from 'next/font/local'
import './globals.css'
import { AuthProvider } from '@/components/auth/auth-provider'
import { ToastProvider } from '@/components/error'
import { PostHogProvider } from '@/components/analytics/posthog-provider'
import { WebVitalsMonitor } from '@/components/analytics/web-vitals'
import * as Sentry from '@sentry/nextjs'

const geistSans = localFont({
  src: './fonts/GeistVF.woff',
  variable: '--font-geist-sans',
  weight: '100 900',
})
const geistMono = localFont({
  src: './fonts/GeistMonoVF.woff',
  variable: '--font-geist-mono',
  weight: '100 900',
})

export const metadata: Metadata = {
  title: 'oppic.io - AI Product Photography',
  description: 'Generate professional fashion model photos from product images',
  other: {
    ...Sentry.getTraceData(),
  },
}

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode
}>) {
  return (
    <html lang="en">
      <body className={`${geistSans.variable} ${geistMono.variable} antialiased`}>
        <PostHogProvider>
          <WebVitalsMonitor />
          <ToastProvider maxToasts={5}>
            <AuthProvider>{children}</AuthProvider>
          </ToastProvider>
        </PostHogProvider>
      </body>
    </html>
  )
}
