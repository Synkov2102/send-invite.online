import type { Metadata } from "next";
import {
  Cormorant,
  Cormorant_Garamond,
  Geist,
  Geist_Mono,
  Great_Vibes,
  Oswald,
  Playfair_Display,
} from "next/font/google";
import localFont from "next/font/local";
import { AnalyticsGate } from "@/components/analytics-gate";
import CookieConsent from "@/components/cookie-consent";
import { GoogleAnalytics } from "@/components/google-analytics";
import { SmoothScroll } from "@/components/smooth-scroll";
import { TopMailRuCounter } from "@/components/top-mailru-counter";
import { YandexMetrika } from "@/components/yandex-metrika";
import { createRootMetadata } from "@/lib/seo";
import headerBaseStyles from "@/styles/site-header-base.module.css";
import "./globals.css";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

const inviteSerif = Cormorant_Garamond({
  preload: false,
  variable: "--font-invite-serif",
  subsets: ["cyrillic", "latin"],
});

const inviteScript = Great_Vibes({
  preload: false,
  variable: "--font-invite-script",
  subsets: ["cyrillic", "latin"],
  weight: "400",
});

/** Контрастный курсив для имён и заголовков шаблона «Красная нить». */
const inviteDisplay = Playfair_Display({
  preload: false,
  style: "italic",
  variable: "--font-invite-display",
  subsets: ["cyrillic", "latin"],
  weight: "500",
});

/** Тонкий курсив шаблона «Фамильное серебро»: продолжает наклон рукописных инициалов Great Vibes. */
const inviteItalic = Cormorant({
  preload: false,
  style: "italic",
  variable: "--font-invite-italic",
  subsets: ["cyrillic", "latin"],
  weight: "500",
});

const inviteCondensed = Oswald({
  preload: false,
  variable: "--font-invite-condensed",
  subsets: ["cyrillic", "latin"],
});

/** Уставная кириллица — для акцентного текста шаблона «Сказ» (народный стиль). */
const inviteSlavic = localFont({
  adjustFontFallback: false,
  preload: false,
  src: "../../public/fonts/social/ponomar.ttf",
  variable: "--font-invite-slavic",
  weight: "400",
});

export const metadata: Metadata = createRootMetadata();

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="ru"
      className={`${geistSans.variable} ${geistMono.variable} ${inviteSerif.variable} ${inviteScript.variable} ${inviteDisplay.variable} ${inviteItalic.variable} ${inviteCondensed.variable} ${inviteSlavic.variable} h-full antialiased`}
    >
      <body className={`${headerBaseStyles.scope} min-h-full flex flex-col`}>
        <SmoothScroll />
        {children}
        <CookieConsent />
      </body>
      <AnalyticsGate>
        <YandexMetrika />
        <TopMailRuCounter />
        <GoogleAnalytics />
      </AnalyticsGate>
    </html>
  );
}
