import Link from "next/link";
import { notFound } from "next/navigation";
import type { Metadata } from "next";
import {
  ArrowLeft,
  Clock,
  ExternalLink,
  PenSquare,
} from "lucide-react";
import { GitHubIcon } from "@/components/SocialIcons";
import { formatDatePtBr, getProjectBySlug } from "@/lib/content";
import { siteConfig } from "@/lib/site";
import { isServerAdminAuthenticated } from "@/lib/auth";
import { MarkdownRenderer } from "@/components/MarkdownRenderer";
import { ReadingProgressBar } from "@/components/ArticleInteractions";
import { CoverArtwork } from "@/components/CoverArtwork";

export const dynamic = "force-dynamic";

interface ProjectPageProps {
  params: Promise<{ slug: string }>;
}

export async function generateMetadata({
  params,
}: ProjectPageProps): Promise<Metadata> {
  const { slug } = await params;
  const project = await getProjectBySlug(slug);
  if (!project) return { title: "Projeto não encontrado" };

  return {
    title: project.title,
    description: project.tagline,
  };
}

export default async function ProjectDetailPage({ params }: ProjectPageProps) {
  const { slug } = await params;
  const project = await getProjectBySlug(slug);

  if (!project) {
    notFound();
  }

  const canEdit = await isServerAdminAuthenticated();

  return (
    <>
      <ReadingProgressBar />

      <article className="mx-auto max-w-[700px] px-4 pt-10 pb-16 sm:px-6">
        <div className="mb-8 flex items-center justify-between gap-4">
          <Link
            href="/projetos"
            className="inline-flex items-center gap-1.5 text-xs font-medium text-[var(--text-secondary)] transition-colors hover:text-[var(--text-primary)]"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            <span>Todos os projetos</span>
          </Link>

          {canEdit && (
            <Link
              href={`/escrever?edit=${encodeURIComponent(project.slug)}&type=project`}
              className="inline-flex items-center gap-1.5 rounded-full border border-[var(--border-subtle)] px-3 py-1 text-xs font-medium text-[var(--text-secondary)] transition-colors hover:border-[var(--text-primary)] hover:text-[var(--text-primary)]"
            >
              <PenSquare className="h-3.5 w-3.5" />
              <span>Editar projeto</span>
            </Link>
          )}
        </div>

        <header>
          <div className="flex flex-wrap items-center gap-2.5 text-xs text-[var(--text-secondary)]">
            <span className="rounded-full bg-[var(--bg-subtle)] px-3 py-1 font-mono text-[11px] text-[var(--accent)]">
              {project.status}
            </span>
            <span>·</span>
            <time dateTime={project.date}>{formatDatePtBr(project.date)}</time>
            <span>·</span>
            <span className="inline-flex items-center gap-1">
              <Clock className="h-3 w-3" />
              {project.readingTimeMinutes} min de leitura
            </span>
          </div>

          <h1 className="mt-4 font-sans text-3xl font-bold leading-tight tracking-tight text-[var(--text-primary)] sm:text-[40px]">
            {project.title}
          </h1>

          {project.tagline && (
            <p className="mt-4 font-serif text-xl leading-relaxed text-[var(--text-secondary)]">
              {project.tagline}
            </p>
          )}

          {/* Action Links */}
          <div className="mt-6 flex flex-wrap items-center gap-3">
            {project.demoUrl && (
              <a
                href={project.demoUrl}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-2 rounded-full bg-[var(--accent)] px-4 py-2 text-xs font-medium text-white transition-colors hover:bg-[var(--accent-hover)] dark:text-zinc-950"
              >
                <ExternalLink className="h-3.5 w-3.5" />
                <span>Acessar projeto</span>
              </a>
            )}
            {project.repoUrl && (
              <a
                href={project.repoUrl}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-2 rounded-full border border-[var(--border-subtle)] px-4 py-2 text-xs font-medium text-[var(--text-primary)] transition-colors hover:border-[var(--text-primary)]"
              >
                <GitHubIcon className="h-3.5 w-3.5" />
                <span>Ver código no GitHub</span>
              </a>
            )}
          </div>

          {/* Stack Badges */}
          {project.stack.length > 0 && (
            <div className="mt-6 flex flex-wrap gap-2 border-t border-[var(--border-subtle)] pt-5">
              {project.stack.map((tech) => (
                <span
                  key={tech}
                  className="rounded-md bg-[var(--bg-subtle)] px-2.5 py-1 font-mono text-xs text-[var(--text-secondary)]"
                >
                  {tech}
                </span>
              ))}
            </div>
          )}
        </header>

        <div className="my-9">
          <CoverArtwork
            accent={project.accent}
            label={`${siteConfig.brand} · ${project.status}`}
          />
        </div>

        <MarkdownRenderer content={project.content} />
      </article>
    </>
  );
}
