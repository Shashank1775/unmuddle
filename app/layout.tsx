import type { Metadata } from "next";
import Link from "next/link";
import { Atkinson_Hyperlegible_Next, Zilla_Slab } from "next/font/google";
import "./globals.css";

// Next has no fallback metrics for this font; skip the auto-fallback instead of warning on every build.
const atkinson = Atkinson_Hyperlegible_Next({ subsets: ["latin"], variable: "--font-atkinson", adjustFontFallback: false });
const zilla = Zilla_Slab({ subsets: ["latin"], weight: ["500", "700"], variable: "--font-zilla" });

export const metadata: Metadata = {
  title: "Unmuddle: a math tutor that diagnoses before it teaches",
  description:
    "Unmuddle finds the exact fraction misconception behind a wrong answer, asks one question to be sure, then reteaches without giving the answer away.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" className={`${atkinson.variable} ${zilla.variable}`}>
      <body className="flex min-h-dvh flex-col font-sans antialiased">
        <header className="mx-auto flex w-full max-w-6xl flex-wrap items-baseline justify-between gap-x-6 gap-y-2 px-5 py-5">
          <Link href="/" className="font-display text-2xl font-bold tracking-tight">
            Unmuddle
          </Link>
          <nav className="flex gap-5 whitespace-nowrap font-semibold text-ink-soft">
            <Link href="/learn" className="hover:text-ink">Practice</Link>
            <Link href="/teacher" className="hover:text-ink">Class map</Link>
            <Link href="/about" className="hover:text-ink">How it works</Link>
          </nav>
        </header>
        <main className="mx-auto w-full max-w-6xl flex-1 px-5 pb-16">{children}</main>
        <footer className="mx-auto w-full max-w-6xl px-5 py-8 text-sm text-ink-soft">
          Diagnoses come from rules written as code. An AI model reads explanations and drafts hints, and code checks
          its work. No names are collected. <Link href="/about" className="underline">Limitations and AI use</Link>
        </footer>
      </body>
    </html>
  );
}
