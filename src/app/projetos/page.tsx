import Link from "next/link";
import type { Metadata } from "next";
import { ArrowUpRight, ExternalLink, Plus } from "lucide-react";
import { GitHubIcon } from "@/components/SocialIcons";
import { formatDatePtBr, getAllProjects } from "@/lib/content";
import { siteConfig } from "@/lib/site";
import { isServerAdminAuthenticated } from "@/lib/auth";
import { CoverArtwork } from "@/components/CoverArtwork";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Projetos",
  description: `Projetos e estudos de caso construídos por ${siteConfig.authorName} (${siteConfig.brand}).`,
};

export default async function ProjectsPage() {
  const [projects, isAdmin] = await Promise.all([
    getAllProjects(),
    isServerAdminAuthenticated(),
  ]);

  return (
    <div className="mx-auto max-w-6xl px-4 py-12 sm:px-6 lg:px-8">
      <header className="flex flex-col justify-between gap-6 border-b border-[var(--border-subtle)] pb-10 sm:flex-row sm:items-end">
        <div className="max-w-2xl">
          <p className="font-mono text-xs uppercase tracking-widest text-[var(--accent)]">
            Portfólio & Estudos de Caso
          </p>
          <h1 className="mt-3 font-serif text-4xl font-medium tracking-tight text-[var(--text-primary)] sm:text-5xl">
            Projetos que venho construindo.
          </h1>
          <p className="mt-4 text-base leading-relaxed text-[var(--text-secondary)]">
            Cada projeto aqui tem seu contexto, decisões de arquitetura e aprendizados
            documentados em formato editorial.
          </p>
        </div>

        {isAdmin && (
          <Link
            href="/escrever?new=project"
            className="inline-flex shrink-0 items-center gap-1.5 self-start rounded-full bg-[var(--text-primary)] px-4 py-2 text-xs font-medium text-[var(--bg-page)] transition-opacity hover:opacity-90 sm:self-auto"
          >
            <Plus className="h-3.5 w-3.5" />
            <span>Adicionar projeto</span>
          </Link>
        )}
      </header>

      {projects.length === 0 ? (
        <div className="mt-10 rounded-2xl border border-dashed border-[var(--border-subtle)] p-12 text-center">
          <p className="font-serif text-2xl text-[var(--text-primary)]">
            {isAdmin
              ? "Nenhum projeto publicado ainda"
              : "Novos projetos serão publicados em breve."}
          </p>
          {isAdmin && (
            <>
              <p className="mt-2 text-sm text-[var(--text-secondary)]">
                Documente seu primeiro projeto com stack, links e estudo de caso direto pelo editor.
              </p>
              <Link
                href="/escrever?new=project"
                className="mt-5 inline-flex items-center gap-2 rounded-full bg-[var(--accent)] px-5 py-2 text-xs font-medium text-white transition-colors hover:bg-[var(--accent-hover)] dark:text-zinc-950"
              >
                <Plus className="h-3.5 w-3.5" />
                <span>Adicionar primeiro projeto</span>
              </Link>
            </>
          )}
        </div>
      ) : (
        <div className="mt-10 grid grid-cols-1 gap-8 md:grid-cols-2 lg:grid-cols-3">
        {projects.map((project) => (
          <article
            key={project.slug}
            className="group flex flex-col overflow-hidden rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] transition-all hover:border-[var(--text-primary)]/40"
          >
            <Link href={`/projetos/${project.slug}`} className="block p-3 pb-0">
              <CoverArtwork accent={project.accent} label={project.status} />
            </Link>

            <div className="flex flex-1 flex-col p-5">
              <div className="flex items-center justify-between gap-2 text-xs text-[var(--text-secondary)]">
                <span className="rounded-full bg-[var(--bg-subtle)] px-2.5 py-0.5 font-mono text-[11px]">
                  {project.status}
                </span>
                <time dateTime={project.date}>{formatDatePtBr(project.date)}</time>
              </div>

              <Link href={`/projetos/${project.slug}`} className="mt-3 block">
                <h2 className="font-sans text-lg font-bold leading-snug text-[var(--text-primary)] transition-colors group-hover:text-[var(--accent)]">
                  {project.title}
                </h2>
                <p className="mt-2 line-clamp-3 font-serif text-[15px] leading-relaxed text-[var(--text-secondary)]">
                  {project.tagline}
                </p>
              </Link>

              <div className="mt-4 flex flex-wrap gap-1.5">
                {project.stack.map((tech) => (
                  <span
                    key={tech}
                    className="rounded-md bg-[var(--bg-subtle)] px-2 py-0.5 font-mono text-[11px] text-[var(--text-secondary)]"
                  >
                    {tech}
                  </span>
                ))}
              </div>

              <div className="mt-auto flex items-center justify-between border-t border-[var(--border-subtle)] pt-4 mt-6 text-xs">
                <Link
                  href={`/projetos/${project.slug}`}
                  className="inline-flex items-center gap-1 font-medium text-[var(--text-primary)] hover:text-[var(--accent)]"
                >
                  <span>Ler sobre o projeto</span>
                  <ArrowUpRight className="h-3.5 w-3.5" />
                </Link>

                <div className="flex items-center gap-3 text-[var(--text-secondary)]">
                  {project.repoUrl && (
                    <a
                      href={project.repoUrl}
                      target="_blank"
                      rel="noreferrer"
                      aria-label={`Repositório de ${project.title}`}
                      className="transition-colors hover:text-[var(--text-primary)]"
                    >
                      <GitHubIcon className="h-4 w-4" />
                    </a>
                  )}
                  {project.demoUrl && (
                    <a
                      href={project.demoUrl}
                      target="_blank"
                      rel="noreferrer"
                      aria-label={`Demo de ${project.title}`}
                      className="transition-colors hover:text-[var(--text-primary)]"
                    >
                      <ExternalLink className="h-4 w-4" />
                    </a>
                  )}
                </div>
              </div>
            </div>
          </article>
        ))}
        </div>
      )}
    </div>
  );
}
