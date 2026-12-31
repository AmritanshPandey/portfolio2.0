import "./globals.css"
import type { Metadata, Viewport } from "next"
import Navbar from "@/components/layout/navigation/navbar"
import Footer from "@/components/layout/footer/footer"
import { FooterGate } from "@/components/layout/footer/footer-gate"
import { FancyCursor } from "@/components/shared/cursor"
import { SettleObserver } from "@/components/shared/settle-observer"
import { RulePluck } from "@/components/shared/rule-pluck"
import { NavKind } from "@/components/shared/nav-kind"
import { SettleGuard } from "@/components/shared/settle-guard"
import { ScrollToHash } from "@/app/scroll-to-hash"
import { Archivo, Martian_Mono } from "next/font/google"
import { ThemeProvider } from "next-themes"
import { ViewTransition } from "react"
import { ReducedMotion } from "@/components/shared/reduced-motion"
import { Analytics } from "@vercel/analytics/next"
import clsx from "clsx"
import { SITE_URL } from "@/lib/site"
import { FirstVisitIntro } from "@/components/sections/hero/first-visit-intro"

// Ledger type: one family, two voices. Archivo's width axis carries the
// hierarchy (expanded display, normal reading text); Martian Mono sets every
// figure, reference and caption. Both are self-hosted and subset by next/font.
const sans = Archivo({
  subsets: ["latin"],
  axes: ["wdth"],
  variable: "--ff-sans",
  display: "swap",
})

const mono = Martian_Mono({
  subsets: ["latin"],
  variable: "--ff-mono",
  display: "swap",
})

const analyticsEnabled = process.env.VERCEL === "1"

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: {
    default: "Amritansh Pandey | Senior UX Designer | Mastercard",
    template: "%s | Amritansh Pandey",
  },
  description:
    "Amritansh Pandey, Senior UX Designer at Mastercard. 6+ years building products end to end: PartnerBank demo systems, agentic commerce, enterprise product systems, and front-end prototypes.",
  openGraph: {
    type: "website",
    siteName: "Amritansh Pandey",
    url: SITE_URL,
    title: "Amritansh Pandey | Senior UX Designer | Mastercard",
    description:
      "6+ years building products end to end: PartnerBank demo systems, agentic commerce, enterprise product systems, and front-end prototypes.",
  },
  twitter: {
    card: "summary_large_image",
    title: "Amritansh Pandey | Senior UX Designer | Mastercard",
    description: "6+ years building products end to end, from early demo to shipped product.",
  },
}

export const viewport: Viewport = {
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#F2F0EB" },
    { media: "(prefers-color-scheme: dark)", color: "#101010" },
  ],
}

export default function RootLayout({
  children,
}: {
  children: React.ReactNode
}) {
  return (
    <html
      lang="en"
      suppressHydrationWarning
      className={clsx(sans.variable, mono.variable)}
    >
      <head>
        {/* Progressive enhancement: mark that scripting is available BEFORE
            first paint. Framer Motion writes its `initial` opacity:0 into the
            SSR HTML; if JS never runs (disabled / hydration failure) the CSS
            rule `html:not(.js) main [style*="opacity:0"]` (globals.css) forces
            that content visible. Adding `.js` here keeps the animation intact
            whenever JS does run — no flash, nothing disabled. */}
        <script
          dangerouslySetInnerHTML={{
            __html: "document.documentElement.classList.add('js')",
          }}
        />
        {/* The first-visit intro (first-visit-intro.tsx): decided here,
            before first paint, so a returning visitor never sees ink. Only a
            first full load of the home page (not a link to one of its
            sections), only in a tab that's in view (a tab opened in the
            background keeps it for when it's seen), never with reduced motion,
            and never without storage to remember it by. Marked seen as it
            starts, so a reload mid-intro doesn't replay it. */}
        <script
          dangerouslySetInnerHTML={{
            __html:
              "try{if(location.pathname==='/'&&!location.hash&&document.visibilityState==='visible'&&!matchMedia('(prefers-reduced-motion: reduce)').matches&&!localStorage.getItem('ap:intro')){localStorage.setItem('ap:intro','1');var d=document.documentElement;d.classList.add('intro','intro-hero')}}catch(e){}",
          }}
        />
      </head>
      <body
        className={clsx(
          "bg-background text-foreground",
          "antialiased",
          "[text-rendering:optimizeLegibility]"
        )}
      >
        <ThemeProvider
          attribute="class"
          defaultTheme="light"
          enableSystem={false}
          disableTransitionOnChange
        >
          {/* Honour prefers-reduced-motion across all Framer Motion animations */}
          <ReducedMotion />
          <>

            {/* Scroll restore */}
            <ScrollToHash />

            {/* Reveal failsafe — forces stalled entrance reveals visible */}
            <SettleGuard />

            <FancyCursor />

            {/* The settle: rules draw and content lands as it scrolls in */}
            <SettleObserver />

            {/* Rules pluck like strings under a desktop pointer */}
            <RulePluck />
            <NavKind />

            <a
              href="#main-content"
              className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-[100] focus:rounded-md focus:bg-foreground focus:px-4 focus:py-2 focus:text-sm focus:text-background"
            >
              Skip to content
            </a>

            {/* The first-visit intro: hidden unless the head script chose it. */}
            <FirstVisitIntro />

            {/* Navbar */}
            <Navbar />

            {/* Content */}
            <main id="main-content" className="relative overflow-x-clip [transform:translateZ(0)]">
              {/* Route changes swap the page in place ("page-swap" in
                  globals.css): no slide from the old scroll position. Named
                  elements, such as a work row's specimen, still travel. */}
              <ViewTransition default="page-swap">{children}</ViewTransition>
            </main>

            {/* Footer */}
            <FooterGate>
              <Footer />
            </FooterGate>

            {/* An empty screen-sized layer whose view-transition group is the
                ink of the page wipe (globals.css); it never paints itself. */}
            <div aria-hidden className="ink-wipe" />

            {analyticsEnabled && <Analytics />}
          </>
        </ThemeProvider>
      </body>
    </html>
  )
}
