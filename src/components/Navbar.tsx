"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { UserButton } from "@clerk/nextjs";
import { LayoutDashboard, PenSquare, Menu, X } from "lucide-react";
import { useState } from "react";
import { siteConfig } from "@/lib/site";
import { ThemeToggle } from "@/components/ThemeToggle";

const navItems = [
  { href: "/", label: "Artigos" },
  { href: "/projetos", label: "Projetos" },
  { href: "/sobre", label: "Sobre" },
];

interface NavbarProps {
  brand?: string;
  isAdmin?: boolean;
}

export function Navbar({
  brand = siteConfig.brand,
  isAdmin = false,
}: NavbarProps) {
  const pathname = usePathname();
  const [mobileOpen, setMobileOpen] = useState(false);

  const isActive = (href: string) => {
    if (href === "/") return pathname === "/" || pathname.startsWith("/posts/");
    return pathname === href || pathname.startsWith(`${href}/`);
  };

  return (
    <header className="sticky top-0 z-40 border-b border-[var(--border-subtle)] bg-[var(--bg-page)]/90 backdrop-blur-md">
      <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-4 sm:px-6 lg:px-8">
        <div className="flex items-center gap-8">
          <Link
            href="/"
            className="group flex items-baseline gap-1 font-serif text-2xl font-semibold tracking-tight text-[var(--text-primary)]"
          >
            <span>{brand}</span>
            <span className="inline-block h-1.5 w-1.5 rounded-full bg-[var(--accent)] transition-transform group-hover:scale-125" />
          </Link>

          <nav className="hidden items-center gap-6 md:flex" aria-label="Principal">
            {navItems.map((item) => {
              const active = isActive(item.href);
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className={`text-sm transition-colors ${
                    active
                      ? "font-medium text-[var(--text-primary)]"
                      : "text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
                  }`}
                >
                  {item.label}
                </Link>
              );
            })}
          </nav>
        </div>

        <div className="flex items-center gap-2 sm:gap-3">
          {isAdmin && (
            <>
              <Link
                href="/admin"
                className={`hidden items-center gap-1.5 rounded-full px-3 py-1.5 text-sm transition-colors sm:inline-flex ${
                  pathname.startsWith("/admin")
                    ? "bg-[var(--bg-subtle)] font-medium text-[var(--text-primary)]"
                    : "text-[var(--text-secondary)] hover:bg-[var(--bg-subtle)] hover:text-[var(--text-primary)]"
                }`}
              >
                <LayoutDashboard className="h-4 w-4" />
                <span>Admin</span>
              </Link>
              <Link
                href="/escrever"
                className={`hidden items-center gap-1.5 rounded-full px-3.5 py-1.5 text-sm transition-colors sm:inline-flex ${
                  pathname === "/escrever"
                    ? "bg-[var(--accent)] text-white dark:text-zinc-950 font-medium"
                    : "text-[var(--text-secondary)] hover:bg-[var(--bg-subtle)] hover:text-[var(--text-primary)]"
                }`}
              >
                <PenSquare className="h-4 w-4" />
                <span>Escrever</span>
              </Link>
              <UserButton />
            </>
          )}

          <ThemeToggle />

          <button
            type="button"
            onClick={() => setMobileOpen((prev) => !prev)}
            aria-label="Abrir menu"
            className="inline-flex h-9 w-9 items-center justify-center rounded-full border border-[var(--border-subtle)] text-[var(--text-secondary)] md:hidden cursor-pointer"
          >
            {mobileOpen ? <X className="h-4 w-4" /> : <Menu className="h-4 w-4" />}
          </button>
        </div>
      </div>

      {mobileOpen && (
        <div className="border-t border-[var(--border-subtle)] bg-[var(--bg-page)] px-4 py-4 md:hidden">
          <nav className="flex flex-col gap-3">
            {navItems.map((item) => (
              <Link
                key={item.href}
                href={item.href}
                onClick={() => setMobileOpen(false)}
                className={`rounded-lg px-3 py-2 text-sm ${
                  isActive(item.href)
                    ? "bg-[var(--bg-subtle)] font-medium text-[var(--text-primary)]"
                    : "text-[var(--text-secondary)]"
                }`}
              >
                {item.label}
              </Link>
            ))}

            {isAdmin && (
              <>
                <Link
                  href="/admin"
                  onClick={() => setMobileOpen(false)}
                  className={`inline-flex items-center gap-2 rounded-lg px-3 py-2 text-sm ${
                    pathname.startsWith("/admin")
                      ? "bg-[var(--bg-subtle)] font-medium text-[var(--text-primary)]"
                      : "text-[var(--text-secondary)]"
                  }`}
                >
                  <LayoutDashboard className="h-4 w-4" />
                  <span>Painel Admin</span>
                </Link>
                <Link
                  href="/escrever"
                  onClick={() => setMobileOpen(false)}
                  className="mt-1 inline-flex items-center gap-2 rounded-lg bg-[var(--accent)] px-3 py-2 text-sm font-medium text-white dark:text-zinc-950"
                >
                  <PenSquare className="h-4 w-4" />
                  <span>Escrever novo post</span>
                </Link>
              </>
            )}
          </nav>
        </div>
      )}
    </header>
  );
}
