import Link from "next/link";
import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { ArrowLeft, Clock, ExternalLink, PenSquare } from "lucide-react";
import {
  formatDatePtBr,
  getAllPosts,
  getPostBySlug,
} from "@/lib/content";
import { getSiteProfile } from "@/lib/profile";
import { isServerAdminAuthenticated } from "@/lib/auth";
import { MarkdownRenderer } from "@/components/MarkdownRenderer";
import {
  ArticleInteractions,
  ReadingProgressBar,
} from "@/components/ArticleInteractions";
import { CoverArtwork } from "@/components/CoverArtwork";
import { AuthorAvatar } from "@/components/AuthorAvatar";

export const dynamic = "force-dynamic";

interface PostPageProps {
  params: Promise<{ slug: string }>;
}

export async function generateMetadata({
  params,
}: PostPageProps): Promise<Metadata> {
  const { slug } = await params;
  const post = await getPostBySlug(slug);
  if (!post) return { title: "Artigo não encontrado" };

  return {
    title: post.title,
    description: post.subtitle,
  };
}

export default async function PostPage({ params }: PostPageProps) {
  const { slug } = await params;
  const post = await getPostBySlug(slug);

  if (!post) {
    notFound();
  }

  const [allPosts, canEdit, profile] = await Promise.all([
    getAllPosts(),
    isServerAdminAuthenticated(),
    getSiteProfile(),
  ]);
  const related = allPosts.filter((p) => p.slug !== post.slug).slice(0, 2);

  return (
    <>
      <ReadingProgressBar />

      <article className="mx-auto max-w-[700px] px-4 pt-10 pb-16 sm:px-6">
        {/* Top utility row */}
        <div className="mb-8 flex items-center justify-between gap-4">
          <Link
            href="/"
            className="inline-flex items-center gap-1.5 text-xs font-medium text-[var(--text-secondary)] transition-colors hover:text-[var(--text-primary)]"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            <span>Voltar aos artigos</span>
          </Link>

          {canEdit && (
            <Link
              href={`/escrever?edit=${encodeURIComponent(post.slug)}&type=post`}
              className="inline-flex items-center gap-1.5 rounded-full border border-[var(--border-subtle)] px-3 py-1 text-xs font-medium text-[var(--text-secondary)] transition-colors hover:border-[var(--text-primary)] hover:text-[var(--text-primary)]"
            >
              <PenSquare className="h-3.5 w-3.5" />
              <span>Editar artigo</span>
            </Link>
          )}
        </div>

        {/* Title & Subtitle */}
        <header>
          <h1 className="font-sans text-3xl font-bold leading-tight tracking-tight text-[var(--text-primary)] sm:text-[42px] sm:leading-[1.16]">
            {post.title}
          </h1>

          {post.subtitle && (
            <p className="mt-4 font-serif text-xl leading-relaxed text-[var(--text-secondary)] sm:text-[22px]">
              {post.subtitle}
            </p>
          )}

          {/* Author Strip */}
          <div className="mt-7 flex items-center gap-3.5">
            <AuthorAvatar
              size="sm"
              avatarUrl={profile.avatarUrl}
              alt={profile.fullName}
            />
            <div className="text-sm">
              <div className="flex items-center gap-2">
                <span className="font-medium text-[var(--text-primary)]">
                  {profile.authorName}
                </span>
                <span className="text-xs text-[var(--accent)]">
                  {profile.handle}
                </span>
              </div>
              <div className="mt-0.5 flex items-center gap-2 text-xs text-[var(--text-secondary)]">
                <time dateTime={post.date}>{formatDatePtBr(post.date)}</time>
                <span>·</span>
                <span className="inline-flex items-center gap-1">
                  <Clock className="h-3 w-3" />
                  {post.readingTimeMinutes} min de leitura
                </span>
              </div>
            </div>
          </div>

          <div className="mt-7">
            <ArticleInteractions slug={post.slug} />
          </div>
        </header>

        {/* Editorial Cover */}
        <div className="my-9">
          {post.coverImage ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={post.coverImage}
              alt={post.title}
              className="max-h-[420px] w-full rounded-xl border border-[var(--border-subtle)] object-cover bg-[var(--bg-subtle)]"
            />
          ) : (
            <CoverArtwork
              accent={post.coverAccent}
              label={`${profile.brand} · ${post.tags[0] || "Artigo"}`}
            />
          )}
        </div>

        {/* Markdown Article Body */}
        <div className="mt-8">
          <MarkdownRenderer content={post.content} />
        </div>

        {/* Tags & Original Source */}
        <div className="mt-12 flex flex-wrap items-center justify-between gap-4">
          <div className="flex flex-wrap gap-2">
            {post.tags.map((tag) => (
              <span
                key={tag}
                className="rounded-full bg-[var(--bg-subtle)] px-3.5 py-1.5 text-xs font-medium text-[var(--text-secondary)]"
              >
                {tag}
              </span>
            ))}
          </div>

          {post.source && post.originalUrl && (
            <a
              href={post.originalUrl}
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-1.5 text-xs text-[var(--text-secondary)] transition-colors hover:text-[var(--accent)]"
            >
              <span>Publicado originalmente no {post.source}</span>
              <ExternalLink className="h-3.5 w-3.5" />
            </a>
          )}
        </div>

        {/* Bottom Interactions */}
        <div className="mt-8">
          <ArticleInteractions slug={post.slug} />
        </div>

        {/* Author Bio Footer */}
        <section className="mt-10 rounded-2xl bg-[var(--bg-subtle)] p-6">
          <div className="flex items-start gap-4">
            <AuthorAvatar
              size="md"
              avatarUrl={profile.avatarUrl}
              alt={profile.fullName}
            />
            <div>
              <p className="text-xs font-mono uppercase tracking-wider text-[var(--accent)]">
                Escrito por
              </p>
              <h2 className="mt-0.5 text-base font-semibold text-[var(--text-primary)]">
                {profile.authorName}
              </h2>
              <p className="mt-2 text-sm leading-relaxed text-[var(--text-secondary)]">
                {profile.bio}
              </p>
            </div>
          </div>
        </section>

        {/* Related Posts */}
        {related.length > 0 && (
          <section className="mt-14 border-t border-[var(--border-subtle)] pt-10">
            <h2 className="mb-6 text-sm font-semibold uppercase tracking-wider text-[var(--text-secondary)]">
              Continue lendo em {profile.brand}
            </h2>
            <div className="grid grid-cols-1 gap-6 sm:grid-cols-2">
              {related.map((item) => (
                <Link
                  key={item.slug}
                  href={`/posts/${item.slug}`}
                  className="group block rounded-xl border border-[var(--border-subtle)] p-5 transition-colors hover:border-[var(--text-primary)]/40"
                >
                  <p className="text-xs text-[var(--text-secondary)]">
                    {formatDatePtBr(item.date)} · {item.readingTimeMinutes} min
                  </p>
                  <h3 className="mt-2 font-sans text-base font-bold leading-snug text-[var(--text-primary)] group-hover:text-[var(--accent)]">
                    {item.title}
                  </h3>
                  <p className="mt-1.5 line-clamp-2 font-serif text-sm text-[var(--text-secondary)]">
                    {item.subtitle}
                  </p>
                </Link>
              ))}
            </div>
          </section>
        )}
      </article>
    </>
  );
}
