import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import Link from "next/link";
import { ThemeToggle, themeInitScript } from "@/components/theme-toggle";
import "./globals.css";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "Clearance: OAuth app readiness guides",
  description:
    "How hard is it to get your OAuth app approved? Setup steps, approval timelines, blockers, and what an agent can do for you, with evidence for every claim.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" suppressHydrationWarning className={`${geistSans.variable} ${geistMono.variable} h-full antialiased`}>
      <head>
        <script dangerouslySetInnerHTML={{ __html: themeInitScript }} />
      </head>
      <body className="min-h-full flex flex-col font-sans">
        <header className="no-print border-b border-line">
          <div className="mx-auto max-w-5xl px-4 h-14 flex items-center justify-between">
            <Link href="/" className="font-semibold tracking-tight">
              Clearance<span className="hidden sm:inline text-muted font-normal"> / OAuth readiness</span>
            </Link>
            <nav className="flex items-center gap-5 text-sm text-muted">
              <Link href="/" className="hover:text-ink">Library</Link>
              <Link href="/method" className="hover:text-ink">How it works</Link>
              <ThemeToggle />
            </nav>
          </div>
        </header>
        <main className="flex-1">{children}</main>
        <footer className="no-print border-t border-line text-xs text-muted">
          <div className="mx-auto max-w-5xl px-4 py-6">
            Guides are research aids, not legal or provider advice. Providers change their policies; check the linked sources.
          </div>
        </footer>
      </body>
    </html>
  );
}
