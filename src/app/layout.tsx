import { ClerkProvider } from "@clerk/nextjs";
import type { Metadata } from "next";
import { Inter, Newsreader, JetBrains_Mono } from "next/font/google";
import "./globals.css";
import { getSiteProfile } from "@/lib/profile";
import { isServerAdminAuthenticated } from "@/lib/auth";
import { Navbar } from "@/components/Navbar";
import { Footer } from "@/components/Footer";

const inter = Inter({
  variable: "--font-inter",
  subsets: ["latin"],
  display: "swap",
});

const newsreader = Newsreader({
  variable: "--font-newsreader",
  subsets: ["latin"],
  display: "swap",
  style: ["normal", "italic"],
});

const jetbrainsMono = JetBrains_Mono({
  variable: "--font-jetbrains-mono",
  subsets: ["latin"],
  display: "swap",
});

export async function generateMetadata(): Promise<Metadata> {
  const profile = await getSiteProfile();
  return {
    title: {
      default: `${profile.brand} — Artigos & Projetos`,
      template: `%s · ${profile.brand}`,
    },
    description: profile.tagline,
  };
}

const themeInitScript = `
  (function() {
    try {
      var stored = localStorage.getItem('murilloalvesdev-theme');
      var prefersDark = window.matchMedia('(prefers-color-scheme: dark)').matches;
      if (stored === 'dark' || (!stored && prefersDark)) {
        document.documentElement.classList.add('dark');
      } else {
        document.documentElement.classList.remove('dark');
      }
    } catch (e) {}
  })();
`;

export default async function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const [profile, isAdmin] = await Promise.all([
    getSiteProfile(),
    isServerAdminAuthenticated(),
  ]);

  return (
    <html
      lang="pt-BR"
      suppressHydrationWarning
      className={`${inter.variable} ${newsreader.variable} ${jetbrainsMono.variable} h-full antialiased`}
    >
      <head>
        <script dangerouslySetInnerHTML={{ __html: themeInitScript }} />
      </head>
      <body className="min-h-full flex flex-col bg-[var(--bg-page)] text-[var(--text-primary)]">
        <ClerkProvider>
          <Navbar brand={profile.brand} isAdmin={isAdmin} />
          <main className="flex-1">{children}</main>
          <Footer profile={profile} isAdmin={isAdmin} />
        </ClerkProvider>
      </body>
    </html>
  );
}
