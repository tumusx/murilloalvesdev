"use client";

import Link from "next/link";
import { useMemo, useState, useSyncExternalStore } from "react";
import {
  ArrowUpRight,
  Bookmark,
  Clock,
  FolderGit2,
  Search,
  Sparkles,
  X,
} from "lucide-react";
import type { PostMeta, ProjectMeta } from "@/lib/content";
import { siteConfig, type SiteProfile } from "@/lib/site";
import { CoverArtwork } from "@/components/CoverArtwork";
import { AuthorAvatar } from "@/components/AuthorAvatar";

const BOOKMARKS_KEY = "murilloalvesdev-bookmarks";
const INTERACTION_EVENT = "murilloalvesdev-interactions-change";

function subscribeBookmarks(callback: () => void) {
  window.addEventListener(INTERACTION_EVENT, callback);
  window.addEventListener("storage", callback);
  return () => {
    window.removeEventListener(INTERACTION_EVENT, callback);
    window.removeEventListener("storage", callback);
  };
}

function getBookmarksRaw(): string {
  try {
    return localStorage.getItem(BOOKMARKS_KEY) || "[]";
  } catch {
    return "[]";
  }
}

interface HomeFeedProps {
  posts: (PostMeta & { formattedDate: string })[];
  projects: ProjectMeta[];
  tags: string[];
  profile?: SiteProfile;
  isAdmin?: boolean;
}

export function HomeFeed({
  posts,
  projects,
  tags,
  profile = siteConfig,
  isAdmin = false,
}: HomeFeedProps) {
  const [selectedTag, setSelectedTag] = useState<string>("Todos");
  const [query, setQuery] = useState("");
  const bookmarksRaw = useSyncExternalStore(
    subscribeBookmarks,
    getBookmarksRaw,
    () => "[]"
  );

  const bookmarks = useMemo<string[]>(() => {
    try {
      const parsed = JSON.parse(bookmarksRaw);
      return Array.isArray(parsed) ? parsed : [];
    } catch {
      return [];
    }
  }, [bookmarksRaw]);

  const toggleBookmark = (slug: string) => {
    const next = bookmarks.includes(slug)
      ? bookmarks.filter((item) => item !== slug)
      : [...bookmarks, slug];
    try {
      localStorage.setItem(BOOKMARKS_KEY, JSON.stringify(next));
      window.dispatchEvent(new Event(INTERACTION_EVENT));
    } catch {
      // ignore storage errors
    }
  };

  const filteredPosts = useMemo(() => {
    const q = query.trim().toLowerCase();

    return posts.filter((post) => {
      if (selectedTag === "Salvos" && !bookmarks.includes(post.slug)) {
        return false;
      }
      if (
        selectedTag !== "Todos" &&
        selectedTag !== "Salvos" &&
        !post.tags.includes(selectedTag)
      ) {
        return false;
      }
      if (!q) return true;
      return (
        post.title.toLowerCase().includes(q) ||
        post.subtitle.toLowerCase().includes(q) ||
        post.tags.some((t) => t.toLowerCase().includes(q))
      );
    });
  }, [posts, selectedTag, query, bookmarks]);

  const featuredProjects = projects.slice(0, 3);

  return (
    <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
      {/* Compact Editorial Intro */}
      <section className="border-b border-[var(--border-subtle)] py-10 sm:py-12">
        <div className="max-w-2xl">
          <p className="font-mono text-xs uppercase tracking-widest text-[var(--accent)]">
            {profile.handle} · {profile.role}
          </p>
          <h1 className="mt-3 font-serif text-4xl font-medium tracking-tight text-[var(--text-primary)] sm:text-5xl">
            {profile.homeTitle}
          </h1>
          <p className="mt-4 text-base leading-relaxed text-[var(--text-secondary)]">
            {profile.bio}
          </p>
        </div>
      </section>

      {/* Medium-style 2-Column Editorial Layout */}
      <div className="grid grid-cols-1 gap-12 pt-8 lg:grid-cols-12">
        {/* Main Article Feed */}
        <div className="lg:col-span-8">
          {/* Search + Topic Filter Rail */}
          <div className="mb-8 space-y-4">
            <div className="relative">
              <Search className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-[var(--text-secondary)]" />
              <input
                type="search"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Buscar artigos por título, assunto ou tecnologia..."
                className="w-full rounded-full border border-[var(--border-subtle)] bg-[var(--bg-subtle)] py-2.5 pr-10 pl-10 text-sm text-[var(--text-primary)] placeholder:text-[var(--text-secondary)] focus:border-[var(--text-primary)] focus:bg-[var(--bg-page)] focus:outline-none transition-colors"
              />
              {query && (
                <button
                  type="button"
                  onClick={() => setQuery("")}
                  aria-label="Limpar busca"
                  className="absolute top-1/2 right-3 -translate-y-1/2 rounded-full p-1 text-[var(--text-secondary)] hover:text-[var(--text-primary)] cursor-pointer"
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              )}
            </div>

            <div className="no-scrollbar flex items-center gap-5 overflow-x-auto border-b border-[var(--border-subtle)] text-sm">
              {["Todos", ...tags, "Salvos"].map((tag) => {
                const active = selectedTag === tag;
                return (
                  <button
                    key={tag}
                    type="button"
                    onClick={() => setSelectedTag(tag)}
                    className={`relative shrink-0 pb-3 transition-colors cursor-pointer ${
                      active
                        ? "font-medium text-[var(--text-primary)]"
                        : "text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
                    }`}
                  >
                    <span>
                      {tag}
                      {tag === "Salvos" && bookmarks.length > 0
                        ? ` (${bookmarks.length})`
                        : ""}
                    </span>
                    {active && (
                      <span className="absolute right-0 bottom-0 left-0 h-[1.5px] bg-[var(--text-primary)]" />
                    )}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Articles List */}
          {posts.length === 0 ? (
            <div className="rounded-xl border border-dashed border-[var(--border-subtle)] p-12 text-center">
              <p className="font-serif text-2xl text-[var(--text-primary)]">
                {isAdmin
                  ? "Seu espaço está pronto para o primeiro artigo"
                  : "Novos artigos em breve."}
              </p>
              {isAdmin && (
                <>
                  <p className="mt-2 text-sm text-[var(--text-secondary)]">
                    Comece a escrever no editor com salvamento automático de rascunho e publique aqui quando estiver pronto.
                  </p>
                  <Link
                    href="/escrever"
                    className="mt-5 inline-flex items-center gap-2 rounded-full bg-[var(--accent)] px-5 py-2 text-xs font-medium text-white transition-colors hover:bg-[var(--accent-hover)] dark:text-zinc-950"
                  >
                    Escrever primeiro artigo
                  </Link>
                </>
              )}
            </div>
          ) : filteredPosts.length === 0 ? (
            <div className="rounded-xl border border-dashed border-[var(--border-subtle)] p-10 text-center">
              <p className="font-serif text-xl text-[var(--text-primary)]">
                Nenhum artigo encontrado
              </p>
              <p className="mt-2 text-sm text-[var(--text-secondary)]">
                {selectedTag === "Salvos"
                  ? "Você ainda não salvou nenhum artigo. Clique no ícone de marcador em qualquer post para lê-lo depois."
                  : "Tente outro termo de busca ou selecione outro tópico."}
              </p>
              <button
                type="button"
                onClick={() => {
                  setSelectedTag("Todos");
                  setQuery("");
                }}
                className="mt-4 rounded-full border border-[var(--border-subtle)] px-4 py-1.5 text-xs font-medium text-[var(--text-primary)] hover:border-[var(--text-primary)] cursor-pointer"
              >
                Ver todos os artigos
              </button>
            </div>
          ) : (
            <div className="divide-y divide-[var(--border-subtle)]">
              {filteredPosts.map((post) => {
                const isSaved = bookmarks.includes(post.slug);
                return (
                  <article key={post.slug} className="py-7 first:pt-2">
                    {/* Meta row */}
                    <div className="mb-2.5 flex items-center gap-2 text-xs text-[var(--text-secondary)]">
                      <AuthorAvatar
                        size="xs"
                        avatarUrl={profile.avatarUrl}
                        alt={profile.fullName}
                      />
                      <span className="font-medium text-[var(--text-primary)]">
                        {profile.authorName}
                      </span>
                      <span>·</span>
                      <time dateTime={post.date}>{post.formattedDate}</time>
                      {post.source && (
                        <>
                          <span>·</span>
                          <span className="font-mono text-[11px] text-[var(--text-secondary)]">
                            {post.source}
                          </span>
                        </>
                      )}
                      {post.featured && (
                        <>
                          <span>·</span>
                          <span className="inline-flex items-center gap-1 text-[var(--accent)]">
                            <Sparkles className="h-3 w-3" />
                            Destaque
                          </span>
                        </>
                      )}
                    </div>

                    {/* Content + Artwork Row */}
                    <div className="flex items-start justify-between gap-5 sm:gap-8">
                      <div className="min-w-0 flex-1">
                        <Link href={`/posts/${post.slug}`} className="group block">
                          <h2 className="font-sans text-xl font-bold leading-snug tracking-tight text-[var(--text-primary)] transition-colors group-hover:text-[var(--accent)] sm:text-[22px]">
                            {post.title}
                          </h2>
                          {post.subtitle && (
                            <p className="mt-1.5 line-clamp-2 font-serif text-[16px] leading-relaxed text-[var(--text-secondary)]">
                              {post.subtitle}
                            </p>
                          )}
                        </Link>

                        <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
                          <div className="flex flex-wrap items-center gap-2 text-xs text-[var(--text-secondary)]">
                            {post.tags.slice(0, 2).map((tag) => (
                              <button
                                key={tag}
                                type="button"
                                onClick={() => setSelectedTag(tag)}
                                className="rounded-full bg-[var(--bg-subtle)] px-2.5 py-1 text-[11px] font-medium text-[var(--text-secondary)] transition-colors hover:text-[var(--text-primary)] cursor-pointer"
                              >
                                {tag}
                              </button>
                            ))}
                            <span className="inline-flex items-center gap-1 pl-1">
                              <Clock className="h-3 w-3" />
                              {post.readingTimeMinutes} min de leitura
                            </span>
                          </div>

                          <button
                            type="button"
                            onClick={() => toggleBookmark(post.slug)}
                            aria-label={isSaved ? "Remover dos salvos" : "Salvar artigo"}
                            title={isSaved ? "Salvo" : "Salvar para ler depois"}
                            className={`rounded-full p-1.5 transition-colors cursor-pointer ${
                              isSaved
                                ? "text-[var(--text-primary)]"
                                : "text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
                            }`}
                          >
                            <Bookmark
                              className={`h-4 w-4 ${isSaved ? "fill-current" : ""}`}
                            />
                          </button>
                        </div>
                      </div>

                      <Link
                        href={`/posts/${post.slug}`}
                        className="hidden sm:block shrink-0"
                        tabIndex={-1}
                      >
                        {post.coverImage ? (
                          // eslint-disable-next-line @next/next/no-img-element
                          <img
                            src={post.coverImage}
                            alt={post.title}
                            className="h-24 w-28 sm:h-28 sm:w-40 rounded-lg border border-[var(--border-subtle)] object-cover bg-[var(--bg-subtle)]"
                          />
                        ) : (
                          <CoverArtwork
                            accent={post.coverAccent}
                            label={post.tags[0] || "Artigo"}
                            compact
                          />
                        )}
                      </Link>
                    </div>
                  </article>
                );
              })}
            </div>
          )}
        </div>

        {/* Sticky Sidebar: Featured Projects + Topics + Bio */}
        <aside className="lg:col-span-4 lg:border-l lg:border-[var(--border-subtle)] lg:pl-8">
          <div className="space-y-10 lg:sticky lg:top-24">
            {/* Projects Showcase */}
            <section>
              <div className="mb-4 flex items-center justify-between">
                <h2 className="flex items-center gap-2 text-sm font-semibold tracking-tight text-[var(--text-primary)]">
                  <FolderGit2 className="h-4 w-4 text-[var(--accent)]" />
                  <span>Projetos em destaque</span>
                </h2>
                <Link
                  href="/projetos"
                  className="text-xs font-medium text-[var(--accent)] hover:underline"
                >
                  Ver todos
                </Link>
              </div>

              {featuredProjects.length === 0 ? (
                <div className="rounded-xl border border-dashed border-[var(--border-subtle)] p-5 text-center">
                  <p className="text-xs text-[var(--text-secondary)]">
                    Nenhum projeto publicado ainda.
                  </p>
                  {isAdmin && (
                    <Link
                      href="/escrever?new=project"
                      className="mt-3 inline-block text-xs font-medium text-[var(--accent)] hover:underline"
                    >
                      + Adicionar projeto
                    </Link>
                  )}
                </div>
              ) : (
                <div className="space-y-4">
                  {featuredProjects.map((project) => (
                    <Link
                      key={project.slug}
                      href={`/projetos/${project.slug}`}
                      className="group block rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] p-4 transition-all hover:border-[var(--text-primary)]/40"
                    >
                      <div className="flex items-start justify-between gap-2">
                        <span className="rounded-full bg-[var(--bg-subtle)] px-2 py-0.5 font-mono text-[10px] text-[var(--text-secondary)]">
                          {project.status}
                        </span>
                        <ArrowUpRight className="h-4 w-4 shrink-0 text-[var(--text-secondary)] transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5 group-hover:text-[var(--text-primary)]" />
                      </div>
                      <h3 className="mt-2.5 text-sm font-semibold text-[var(--text-primary)] group-hover:text-[var(--accent)]">
                        {project.title}
                      </h3>
                      <p className="mt-1 line-clamp-2 text-xs leading-relaxed text-[var(--text-secondary)]">
                        {project.tagline}
                      </p>
                      <div className="mt-3 flex flex-wrap gap-1.5">
                        {project.stack.slice(0, 3).map((tech) => (
                          <span
                            key={tech}
                            className="font-mono text-[10px] text-[var(--text-secondary)]"
                          >
                            #{tech}
                          </span>
                        ))}
                      </div>
                    </Link>
                  ))}
                </div>
              )}
            </section>

            {/* Topics Cloud */}
            {tags.length > 0 && (
              <section>
                <h2 className="mb-3 text-sm font-semibold tracking-tight text-[var(--text-primary)]">
                  Tópicos recomendados
                </h2>
                <div className="flex flex-wrap gap-2">
                  {tags.map((tag) => {
                    const active = selectedTag === tag;
                    return (
                      <button
                        key={tag}
                        type="button"
                        onClick={() => setSelectedTag(active ? "Todos" : tag)}
                        className={`rounded-full px-3 py-1.5 text-xs transition-colors cursor-pointer ${
                          active
                            ? "bg-[var(--text-primary)] text-[var(--bg-page)] font-medium"
                            : "bg-[var(--bg-subtle)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
                        }`}
                      >
                        {tag}
                      </button>
                    );
                  })}
                </div>
              </section>
            )}

            {/* Compact Author Card */}
            <section className="rounded-xl bg-[var(--bg-subtle)] p-5">
              <div className="flex items-center gap-3">
                <AuthorAvatar
                  size="sm"
                  avatarUrl={profile.avatarUrl}
                  alt={profile.fullName}
                />
                <div>
                  <p className="text-sm font-semibold text-[var(--text-primary)]">
                    {profile.fullName}
                  </p>
                  <p className="text-xs text-[var(--text-secondary)]">
                    {profile.role} · {profile.company}
                  </p>
                </div>
              </div>
              <p className="mt-3 text-xs leading-relaxed text-[var(--text-secondary)]">
                {profile.bio}
              </p>
              <div className="mt-4 flex flex-wrap items-center gap-3 text-xs font-medium">
                <Link
                  href="/sobre"
                  className="text-[var(--accent)] hover:underline"
                >
                  Sobre mim
                </Link>
                {profile.links.github && (
                  <>
                    <span className="text-[var(--border-subtle)]">·</span>
                    <a
                      href={profile.links.github}
                      target="_blank"
                      rel="noreferrer"
                      className="text-[var(--text-primary)] hover:underline"
                    >
                      GitHub
                    </a>
                  </>
                )}
                {profile.links.linkedin && (
                  <>
                    <span className="text-[var(--border-subtle)]">·</span>
                    <a
                      href={profile.links.linkedin}
                      target="_blank"
                      rel="noreferrer"
                      className="text-[var(--text-primary)] hover:underline"
                    >
                      LinkedIn
                    </a>
                  </>
                )}
                {profile.links.youtube && (
                  <>
                    <span className="text-[var(--border-subtle)]">·</span>
                    <a
                      href={profile.links.youtube}
                      target="_blank"
                      rel="noreferrer"
                      className="text-[var(--text-primary)] hover:underline"
                    >
                      YouTube
                    </a>
                  </>
                )}
              </div>
            </section>
          </div>
        </aside>
      </div>
    </div>
  );
}
