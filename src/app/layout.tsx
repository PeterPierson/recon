import type { Metadata } from "next";
import { Inter_Tight, JetBrains_Mono } from "next/font/google";
import "./globals.css";

const interTight = Inter_Tight({
  subsets: ["latin"],
  variable: "--font-inter-tight",
});

const jetbrainsMono = JetBrains_Mono({
  subsets: ["latin"],
  variable: "--font-jetbrains-mono",
});

export const metadata: Metadata = {
  title: "Recon",
  description: "Race intelligence for MTB and gravel.",
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html
      lang="en"
      className={`${interTight.variable} ${jetbrainsMono.variable}`}
    >
      <body>
        <header className="border-b border-border">
          <div className="mx-auto flex max-w-5xl items-center justify-between px-6 py-4">
            <span className="font-mono text-sm font-semibold tracking-tight">
              recon<span className="text-accent">.</span>
            </span>
            <nav className="flex gap-6 text-sm text-muted">
              <a href="#" className="hover:text-foreground">Races</a>
              <a href="#" className="hover:text-foreground">Plan</a>
              <a href="#" className="hover:text-foreground">Account</a>
            </nav>
          </div>
        </header>
        {children}
      </body>
    </html>
  );
}
