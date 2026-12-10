import Link from "next/link";
import { siteConfig } from "@/lib/site";

export function Footer() {
  const year = new Date().getFullYear();

  return (
    <footer className="mt-20 border-t border-[var(--border-subtle)]">
      <div className="mx-auto flex max-w-6xl flex-col items-start justify-between gap-6 px-4 py-10 text-sm text-[var(--text-secondary)] sm:flex-row sm:items-center sm:px-6 lg:px-8">
        <div>
          <Link
            href="/"
            className="font-serif text-lg font-semibold text-[var(--text-primary)]"
          >
            {siteConfig.brand}
          </Link>
          <p className="mt-1 text-xs">
            © {year} {siteConfig.authorName}. Escrito com calma e código limpo.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-5 text-xs">
          <Link href="/" className="transition-colors hover:text-[var(--text-primary)]">
            Artigos
          </Link>
          <Link href="/projetos" className="transition-colors hover:text-[var(--text-primary)]">
            Projetos
          </Link>
          <Link href="/sobre" className="transition-colors hover:text-[var(--text-primary)]">
            Sobre
          </Link>
          <Link href="/escrever" className="transition-colors hover:text-[var(--text-primary)]">
            Escrever
          </Link>
          <a
            href={siteConfig.links.github}
            target="_blank"
            rel="noreferrer"
            className="transition-colors hover:text-[var(--text-primary)]"
          >
            GitHub
          </a>
          <a
            href={siteConfig.links.linkedin}
            target="_blank"
            rel="noreferrer"
            className="transition-colors hover:text-[var(--text-primary)]"
          >
            LinkedIn
          </a>
          <a
            href={siteConfig.links.youtube}
            target="_blank"
            rel="noreferrer"
            className="transition-colors hover:text-[var(--text-primary)]"
          >
            YouTube
          </a>
        </div>
      </div>
    </footer>
  );
}
