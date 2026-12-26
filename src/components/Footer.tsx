import Link from "next/link";
import { siteConfig, type SiteProfile } from "@/lib/site";

interface FooterProps {
  profile?: SiteProfile;
  isAdmin?: boolean;
}

export function Footer({
  profile = siteConfig,
  isAdmin = false,
}: FooterProps) {
  const year = new Date().getFullYear();

  return (
    <footer className="mt-20 border-t border-[var(--border-subtle)]">
      <div className="mx-auto flex max-w-6xl flex-col items-start justify-between gap-6 px-4 py-10 text-sm text-[var(--text-secondary)] sm:flex-row sm:items-center sm:px-6 lg:px-8">
        <div>
          <Link
            href="/"
            className="font-serif text-lg font-semibold text-[var(--text-primary)]"
          >
            {profile.brand}
          </Link>
          <p className="mt-1 text-xs">
            © {year} {profile.authorName}. Escrito com calma e código limpo.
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
          {isAdmin && (
            <>
              <Link href="/admin" className="transition-colors hover:text-[var(--text-primary)]">
                Admin
              </Link>
              <Link href="/escrever" className="transition-colors hover:text-[var(--text-primary)]">
                Escrever
              </Link>
            </>
          )}
          {profile.links.github && (
            <a
              href={profile.links.github}
              target="_blank"
              rel="noreferrer"
              className="transition-colors hover:text-[var(--text-primary)]"
            >
              GitHub
            </a>
          )}
          {profile.links.linkedin && (
            <a
              href={profile.links.linkedin}
              target="_blank"
              rel="noreferrer"
              className="transition-colors hover:text-[var(--text-primary)]"
            >
              LinkedIn
            </a>
          )}
          {profile.links.youtube && (
            <a
              href={profile.links.youtube}
              target="_blank"
              rel="noreferrer"
              className="transition-colors hover:text-[var(--text-primary)]"
            >
              YouTube
            </a>
          )}
        </div>
      </div>
    </footer>
  );
}
