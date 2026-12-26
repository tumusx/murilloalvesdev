import Link from "next/link";
import type { Metadata } from "next";
import {
  Building2,
  GraduationCap,
  Mail,
  MapPin,
  PenSquare,
  Settings2,
} from "lucide-react";
import {
  GitHubIcon,
  LinkedInIcon,
  YouTubeIcon,
} from "@/components/SocialIcons";
import { AuthorAvatar } from "@/components/AuthorAvatar";
import { getSiteProfile } from "@/lib/profile";
import { isServerAdminAuthenticated } from "@/lib/auth";

export const dynamic = "force-dynamic";

export async function generateMetadata(): Promise<Metadata> {
  const profile = await getSiteProfile();
  return {
    title: "Sobre",
    description: `Conheça ${profile.fullName} — ${profile.role} na ${profile.company}.`,
  };
}

export default async function AboutPage() {
  const [profile, canEdit] = await Promise.all([
    getSiteProfile(),
    isServerAdminAuthenticated(),
  ]);

  return (
    <div className="mx-auto max-w-[740px] px-4 py-12 sm:px-6">
      {/* Header Profile */}
      <header className="flex flex-col gap-5 sm:flex-row sm:items-start sm:justify-between">
        <div className="flex flex-col gap-5 sm:flex-row sm:items-center">
          <AuthorAvatar
            size="lg"
            avatarUrl={profile.avatarUrl}
            alt={profile.fullName}
          />
          <div>
            <p className="font-mono text-xs uppercase tracking-widest text-[var(--accent)]">
              Sobre · {profile.brand}
            </p>
            <h1 className="mt-1 font-serif text-3xl font-medium tracking-tight text-[var(--text-primary)] sm:text-4xl">
              {profile.fullName}
            </h1>
            <div className="mt-1.5 flex flex-wrap items-center gap-x-3 gap-y-1 text-sm text-[var(--text-secondary)]">
              <span>{profile.role}</span>
              {profile.company && (
                <>
                  <span>·</span>
                  <span className="inline-flex items-center gap-1 text-[var(--text-primary)]">
                    <Building2 className="h-3.5 w-3.5 text-[var(--accent)]" />
                    {profile.company}
                  </span>
                </>
              )}
              {profile.location && (
                <>
                  <span>·</span>
                  <span className="inline-flex items-center gap-1">
                    <MapPin className="h-3.5 w-3.5" />
                    {profile.location}
                  </span>
                </>
              )}
            </div>
          </div>
        </div>

        {canEdit && (
          <Link
            href="/admin?tab=profile"
            className="inline-flex shrink-0 items-center gap-1.5 self-start rounded-full border border-[var(--border-subtle)] px-3.5 py-1.5 text-xs font-medium text-[var(--text-secondary)] transition-colors hover:border-[var(--text-primary)] hover:text-[var(--text-primary)]"
          >
            <Settings2 className="h-3.5 w-3.5" />
            <span>Editar perfil</span>
          </Link>
        )}
      </header>

      {/* Quick Social Links */}
      <div className="mt-6 flex flex-wrap items-center gap-2.5">
        {profile.links.linkedin && (
          <a
            href={profile.links.linkedin}
            target="_blank"
            rel="noreferrer"
            className="inline-flex items-center gap-2 rounded-full border border-[var(--border-subtle)] px-3.5 py-1.5 text-xs font-medium text-[var(--text-primary)] transition-colors hover:border-[var(--text-primary)]"
          >
            <LinkedInIcon className="h-3.5 w-3.5" />
            <span>LinkedIn</span>
          </a>
        )}
        {profile.links.github && (
          <a
            href={profile.links.github}
            target="_blank"
            rel="noreferrer"
            className="inline-flex items-center gap-2 rounded-full border border-[var(--border-subtle)] px-3.5 py-1.5 text-xs font-medium text-[var(--text-primary)] transition-colors hover:border-[var(--text-primary)]"
          >
            <GitHubIcon className="h-3.5 w-3.5" />
            <span>
              GitHub{profile.githubHandle ? ` (@${profile.githubHandle})` : ""}
            </span>
          </a>
        )}
        {profile.links.youtube && (
          <a
            href={profile.links.youtube}
            target="_blank"
            rel="noreferrer"
            className="inline-flex items-center gap-2 rounded-full border border-[var(--border-subtle)] px-3.5 py-1.5 text-xs font-medium text-[var(--text-primary)] transition-colors hover:border-[var(--text-primary)]"
          >
            <YouTubeIcon className="h-3.5 w-3.5" />
            <span>YouTube</span>
          </a>
        )}
        {profile.links.email && (
          <a
            href={
              profile.links.email.startsWith("mailto:")
                ? profile.links.email
                : `mailto:${profile.links.email}`
            }
            className="inline-flex items-center gap-2 rounded-full border border-[var(--border-subtle)] px-3.5 py-1.5 text-xs font-medium text-[var(--text-primary)] transition-colors hover:border-[var(--text-primary)]"
          >
            <Mail className="h-3.5 w-3.5" />
            <span>E-mail</span>
          </a>
        )}
      </div>

      {/* Editorial Bio */}
      {profile.aboutParagraphs.length > 0 && (
        <section className="mt-10 space-y-5 font-serif text-[19px] leading-[1.82] text-[var(--text-primary)]">
          {profile.aboutParagraphs.map((paragraph, index) => (
            <p key={index}>{paragraph}</p>
          ))}
        </section>
      )}

      {/* Core Technical Expertise */}
      {profile.expertise.length > 0 && (
        <section className="mt-12 border-t border-[var(--border-subtle)] pt-9">
          <h2 className="text-xs font-semibold uppercase tracking-widest text-[var(--text-secondary)]">
            Especialidades & Tecnologias
          </h2>
          <div className="mt-5 grid grid-cols-1 gap-6 sm:grid-cols-2">
            {profile.expertise.map((group, idx) => (
              <div
                key={`${group.title}-${idx}`}
                className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] p-5"
              >
                <h3 className="text-sm font-semibold text-[var(--text-primary)]">
                  {group.title}
                </h3>
                <div className="mt-3 flex flex-wrap gap-1.5">
                  {group.items.map((item, i) => (
                    <span
                      key={`${item}-${i}`}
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
      )}

      {/* Career Experience Timeline */}
      {profile.experience.length > 0 && (
        <section className="mt-12 border-t border-[var(--border-subtle)] pt-9">
          <h2 className="text-xs font-semibold uppercase tracking-widest text-[var(--text-secondary)]">
            Experiência Profissional
          </h2>
          <div className="mt-6 space-y-8 border-l border-[var(--border-subtle)] pl-6">
            {profile.experience.map((job, idx) => (
              <div key={`${job.company}-${job.period}-${idx}`} className="relative">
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

                {job.highlights.length > 0 && (
                  <ul className="mt-3 space-y-2 text-sm leading-relaxed text-[var(--text-secondary)]">
                    {job.highlights.map((item, i) => (
                      <li key={i} className="flex gap-2">
                        <span className="mt-2 h-1 w-1 shrink-0 rounded-full bg-[var(--text-secondary)]/60" />
                        <span>{item}</span>
                      </li>
                    ))}
                  </ul>
                )}

                {job.tags.length > 0 && (
                  <div className="mt-3 flex flex-wrap gap-1.5">
                    {job.tags.map((tag, i) => (
                      <span
                        key={`${tag}-${i}`}
                        className="rounded-full bg-[var(--bg-subtle)] px-2.5 py-0.5 font-mono text-[10px] text-[var(--text-secondary)]"
                      >
                        {tag}
                      </span>
                    ))}
                  </div>
                )}
              </div>
            ))}
          </div>
        </section>
      )}

      {/* Education */}
      {profile.education.length > 0 && (
        <section className="mt-12 border-t border-[var(--border-subtle)] pt-9">
          <h2 className="text-xs font-semibold uppercase tracking-widest text-[var(--text-secondary)]">
            Formação Acadêmica
          </h2>
          <div className="mt-5 space-y-4">
            {profile.education.map((edu, idx) => (
              <div
                key={`${edu.institution}-${idx}`}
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
      )}

      {/* CTA */}
      {canEdit && (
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
      )}
    </div>
  );
}
