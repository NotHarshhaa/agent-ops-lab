import type { Metadata } from 'next'
import { Google_Sans_Code, Google_Sans_Flex } from 'next/font/google'
import { Analytics } from '@vercel/analytics/next'
import { Ripple } from '@/components/m3/ripple'
import { SnackbarHost } from '@/components/m3/snackbar'
import { SiteFooter } from '@/components/site-footer'
import { SiteHeader } from '@/components/site-header'
import { BottomNav, NavRail } from '@/components/site-nav'
import { ThemeProvider } from '@/components/theme-provider'
import { PALETTE_SCRIPT } from '@/lib/palette'
import { SITE_URL } from '@/lib/site'
import { cn } from '@/lib/utils'
import './globals.css'

const googleSans = Google_Sans_Flex({
  subsets: ['latin'],
  axes: ['ROND'],
  variable: '--font-google-sans',
  display: 'swap',
  // Next.js has no metrics for this font yet, and warns on every request without this.
  adjustFontFallback: false
})

const googleCode = Google_Sans_Code({
  subsets: ['latin'],
  variable: '--font-google-code',
  display: 'swap',
  // Next.js has no metrics for this font yet, and warns on every request without this.
  adjustFontFallback: false
})

const title = 'Agent Ops Lab | Harshhaa Vardhan Reddy'
const description =
  'Check what a command does before an AI agent runs it, build guardrails for your agent, and practise on made-up incidents.'

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: { default: title, template: '%s | Agent Ops Lab' },
  description,
  alternates: { canonical: '/' },
  openGraph: { siteName: 'Agent Ops Lab', type: 'website' },
  twitter: { card: 'summary_large_image' },
  icons: {
    icon: [{ url: '/favicon.ico' }, { url: '/favicon-32x32.png', sizes: '32x32', type: 'image/png' }],
    apple: '/apple-touch-icon.png'
  }
}

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html
      lang="en"
      className={cn('font-sans motion-safe:scroll-smooth', googleSans.variable, googleCode.variable)}
      data-scroll-behavior="smooth"
      suppressHydrationWarning
    >
      <head>
        <script dangerouslySetInnerHTML={{ __html: PALETTE_SCRIPT }} />
      </head>
      <body>
        <ThemeProvider attribute="class" defaultTheme="system" enableSystem disableTransitionOnChange>
          <div className="flex min-h-dvh items-start">
            <NavRail />
            <div className="flex min-h-dvh min-w-0 flex-1 flex-col">
              <SiteHeader />
              {children}
              <SiteFooter />
            </div>
          </div>
          <BottomNav />
          <SnackbarHost />
        </ThemeProvider>
        <Ripple />
        <Analytics />
      </body>
    </html>
  )
}
