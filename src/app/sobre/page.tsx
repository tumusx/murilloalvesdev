import Link from "next/link";
import type { Metadata } from "next";
import { Building2, GraduationCap, MapPin, PenSquare } from "lucide-react";
import {
  GitHubIcon,
  LinkedInIcon,
  YouTubeIcon,
} from "@/components/SocialIcons";
import { AuthorAvatar } from "@/components/AuthorAvatar";
import { siteConfig } from "@/lib/site";

export const metadata: Metadata = {
  title: "Sobre",
  description: `Conheça ${siteConfig.fullName} — ${siteConfig.role} na ${siteConfig.company}.`,
};

export default function AboutPage() {
  return (
    <div className="mx-auto max-w-[740px] px-4 py-12 sm:px-6">
      {/* Header Profile */}
      <header className="flex flex-col gap-5 sm:flex-row sm:items-center">
        <AuthorAvatar size="lg" />
        <div>
          <p className="font-mono text-xs uppercase tracking-widest text-[var(--accent)]">
            Sobre · {siteConfig.brand}
          </p>
          <h1 className="mt-1 font-serif text-3xl font-medium tracking-tight text-[var(--text-primary)] sm:text-4xl">
            {siteConfig.fullName}
          </h1>
          <div className="mt-1.5 flex flex-wrap items-center gap-x-3 gap-y-1 text-sm text-[var(--text-secondary)]">
            <span>{siteConfig.role}</span>
            <span>·</span>
            <span className="inline-flex items-center gap-1 text-[var(--text-primary)]">
              <Building2 className="h-3.5 w-3.5 text-[var(--accent)]" />
              {siteConfig.company}
            </span>
            <span>·</span>
            <span className="inline-flex items-center gap-1">
              <MapPin className="h-3.5 w-3.5" />
              {siteConfig.location}
            </span>
          </div>
        </div>
      </header>

      {/* Quick Social Links */}
      <div className="mt-6 flex flex-wrap items-center gap-2.5">
        <a
          href={siteConfig.links.linkedin}
          target="_blank"
          rel="noreferrer"
          className="inline-flex items-center gap-2 rounded-full border border-[var(--border-subtle)] px-3.5 py-1.5 text-xs font-medium text-[var(--text-primary)] transition-colors hover:border-[var(--text-primary)]"
        >
          <LinkedInIcon className="h-3.5 w-3.5" />
          <span>LinkedIn</span>
        </a>
        <a
          href={siteConfig.links.github}
          target="_blank"
          rel="noreferrer"
          className="inline-flex items-center gap-2 rounded-full border border-[var(--border-subtle)] px-3.5 py-1.5 text-xs font-medium text-[var(--text-primary)] transition-colors hover:border-[var(--text-primary)]"
        >
          <GitHubIcon className="h-3.5 w-3.5" />
          <span>GitHub (@{siteConfig.githubHandle})</span>
        </a>
        <a
          href={siteConfig.links.youtube}
          target="_blank"
          rel="noreferrer"
          className="inline-flex items-center gap-2 rounded-full border border-[var(--border-subtle)] px-3.5 py-1.5 text-xs font-medium text-[var(--text-primary)] transition-colors hover:border-[var(--text-primary)]"
        >
          <YouTubeIcon className="h-3.5 w-3.5" />
          <span>YouTube</span>
        </a>
      </div>

      {/* Editorial Bio */}
      <section className="mt-10 space-y-5 font-serif text-[19px] leading-[1.82] text-[var(--text-primary)]">
        <p>
          Sou engenheiro mobile com sólida experiência no desenvolvimento de
          aplicativos Android nativos e multiplataforma em escala. Atuo
          atualmente como Engenheiro de Software na{" "}
          <strong>{siteConfig.company}</strong>, trabalhando com produtos
          financeiros de alto impacto usando <strong>Kotlin</strong>,{" "}
          <strong>Kotlin Multiplatform (KMP/CMP)</strong>,{" "}
          <strong>Jetpack Compose</strong>, <strong>Swift/SwiftUI</strong> e{" "}
          <strong>React Native</strong>.
        </p>
        <p>
          Tenho foco constante em arquiteturas limpas, modularização (Vertical e
          Horizontal Slice), testes automatizados (TDD e snapshot) e entrega
          contínua — buscando sempre equilibrar qualidade de código,
          escalabilidade e ótima experiência para quem usa o app.
        </p>
        <p>
          Além do código no dia a dia, também compartilho conteúdo técnico em
          artigos sobre arquitetura e modularização mobile e no meu{" "}
          <a
            href={siteConfig.links.youtube}
            target="_blank"
            rel="noreferrer"
            className="underline decoration-[var(--accent)] underline-offset-4 hover:text-[var(--accent)]"
          >
            canal no YouTube
          </a>
          . O <strong>{siteConfig.brand}</strong> é o meu espaço independente
          para concentrar esses textos e os projetos que venho construindo.
        </p>
      </section>

      {/* Core Technical Expertise */}
      <section className="mt-12 border-t border-[var(--border-subtle)] pt-9">
        <h2 className="text-xs font-semibold uppercase tracking-widest text-[var(--text-secondary)]">
          Especialidades & Tecnologias
        </h2>
        <div className="mt-5 grid grid-cols-1 gap-6 sm:grid-cols-2">
          {siteConfig.expertise.map((group) => (
            <div
              key={group.title}
              className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] p-5"
            >
              <h3 className="text-sm font-semibold text-[var(--text-primary)]">
                {group.title}
              </h3>
              <div className="mt-3 flex flex-wrap gap-1.5">
                {group.items.map((item) => (
                  <span
                    key={item}
                    className="rounded-md bg-[var(--bg-subtle)] px-2.5 py-1 font-mono text-[11px] text-[var(--text-secondary)]"
                  >
                    {item}
                  </span>
                ))}
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* Career Experience Timeline */}
      <section className="mt-12 border-t border-[var(--border-subtle)] pt-9">
        <h2 className="text-xs font-semibold uppercase tracking-widest text-[var(--text-secondary)]">
          Experiência Profissional
        </h2>
        <div className="mt-6 space-y-8 border-l border-[var(--border-subtle)] pl-6">
          {siteConfig.experience.map((job) => (
            <div key={`${job.company}-${job.period}`} className="relative">
              <span
                className="absolute -left-[29px] top-1.5 h-2.5 w-2.5 rounded-full border-2 border-[var(--bg-page)] bg-[var(--accent)]"
                aria-hidden="true"
              />
              <div className="flex flex-wrap items-baseline justify-between gap-2">
                <h3 className="text-base font-semibold text-[var(--text-primary)]">
                  {job.role}{" "}
                  <span className="font-normal text-[var(--text-secondary)]">
                    · {job.company}
                  </span>
                </h3>
                <span className="font-mono text-xs text-[var(--text-secondary)]">
                  {job.period}
                </span>
              </div>
              <p className="mt-0.5 text-xs text-[var(--text-secondary)]">
                {job.location}
              </p>

              <ul className="mt-3 space-y-2 text-sm leading-relaxed text-[var(--text-secondary)]">
                {job.highlights.map((item) => (
                  <li key={item} className="flex gap-2">
                    <span className="mt-2 h-1 w-1 shrink-0 rounded-full bg-[var(--text-secondary)]/60" />
                    <span>{item}</span>
                  </li>
                ))}
              </ul>

              <div className="mt-3 flex flex-wrap gap-1.5">
                {job.tags.map((tag) => (
                  <span
                    key={tag}
                    className="rounded-full bg-[var(--bg-subtle)] px-2.5 py-0.5 font-mono text-[10px] text-[var(--text-secondary)]"
                  >
                    {tag}
                  </span>
                ))}
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* Education */}
      <section className="mt-12 border-t border-[var(--border-subtle)] pt-9">
        <h2 className="text-xs font-semibold uppercase tracking-widest text-[var(--text-secondary)]">
          Formação Acadêmica
        </h2>
        <div className="mt-5 space-y-4">
          {siteConfig.education.map((edu) => (
            <div
              key={edu.institution}
              className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] p-5"
            >
              <div className="flex flex-wrap items-baseline justify-between gap-2">
                <h3 className="flex items-center gap-2 text-sm font-semibold text-[var(--text-primary)]">
                  <GraduationCap className="h-4 w-4 text-[var(--accent)]" />
                  <span>{edu.institution}</span>
                </h3>
                <span className="font-mono text-xs text-[var(--text-secondary)]">
                  {edu.period}
                </span>
              </div>
              <p className="mt-1.5 text-sm text-[var(--text-primary)]">
                {edu.degree}
              </p>
              {edu.focus && (
                <p className="mt-1 text-xs leading-relaxed text-[var(--text-secondary)]">
                  {edu.focus}
                </p>
              )}
            </div>
          ))}
        </div>
      </section>

      {/* CTA */}
      <section className="mt-12 border-t border-[var(--border-subtle)] pt-8 flex flex-wrap items-center justify-between gap-4">
        <p className="text-sm text-[var(--text-secondary)]">
          Quer publicar um novo artigo ou estudo de caso agora?
        </p>
        <Link
          href="/escrever"
          className="inline-flex items-center gap-2 rounded-full bg-[var(--accent)] px-4 py-2 text-xs font-medium text-white transition-colors hover:bg-[var(--accent-hover)] dark:text-zinc-950"
        >
          <PenSquare className="h-4 w-4" />
          <span>Ir para o editor</span>
        </Link>
      </section>
    </div>
  );
}
