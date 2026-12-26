import { desc, eq } from "drizzle-orm";
import { ensureDbReady } from "@/db";
import { posts, projects } from "@/db/schema";

export type AccentTone = "emerald" | "amber" | "indigo" | "slate" | "rose";

export interface PostMeta {
  slug: string;
  title: string;
  subtitle: string;
  date: string;
  tags: string[];
  featured: boolean;
  coverAccent: AccentTone;
  coverImage?: string;
  source?: string;
  originalUrl?: string;
  readingTimeMinutes: number;
}

export interface Post extends PostMeta {
  content: string;
}

export interface ProjectMeta {
  slug: string;
  title: string;
  tagline: string;
  date: string;
  status: string;
  stack: string[];
  featured: boolean;
  repoUrl?: string;
  demoUrl?: string;
  accent: AccentTone;
  readingTimeMinutes: number;
}

export interface Project extends ProjectMeta {
  content: string;
}

export function estimateReadingTime(markdown: string): number {
  const plainText = markdown
    .replace(/```[\s\S]*?```/g, " ")
    .replace(/`[^`]*`/g, " ")
    .replace(/[#>*_\-\[\]()]/g, " ")
    .trim();
  const words = plainText ? plainText.split(/\s+/).length : 0;
  return Math.max(1, Math.ceil(words / 200));
}

export function formatDatePtBr(dateStr: string): string {
  const safeDate = dateStr.includes("T") ? dateStr : `${dateStr}T12:00:00`;
  const parsed = new Date(safeDate);
  if (Number.isNaN(parsed.getTime())) {
    return dateStr;
  }
  return new Intl.DateTimeFormat("pt-BR", {
    day: "numeric",
    month: "short",
    year: "numeric",
  }).format(parsed);
}

function normalizeAccent(
  value: unknown,
  fallback: AccentTone = "emerald"
): AccentTone {
  const valid: AccentTone[] = ["emerald", "amber", "indigo", "slate", "rose"];
  if (typeof value === "string" && valid.includes(value as AccentTone)) {
    return value as AccentTone;
  }
  return fallback;
}

function parseJsonArray(raw: string, fallback: string[] = []): string[] {
  try {
    const parsed = JSON.parse(raw);
    if (Array.isArray(parsed)) return parsed.map(String).filter(Boolean);
    return fallback;
  } catch {
    return fallback;
  }
}

export async function getAllPosts(): Promise<PostMeta[]> {
  const db = await ensureDbReady();
  const rows = await db
    .select()
    .from(posts)
    .orderBy(desc(posts.date), desc(posts.updatedAt));

  return rows.map((row) => ({
    slug: row.slug,
    title: row.title,
    subtitle: row.subtitle,
    date: row.date,
    tags: parseJsonArray(row.tags, ["Geral"]),
    featured: Boolean(row.featured),
    coverAccent: normalizeAccent(row.coverAccent, "emerald"),
    coverImage: row.coverImage || undefined,
    source: row.source || undefined,
    originalUrl: row.originalUrl || undefined,
    readingTimeMinutes: estimateReadingTime(row.content),
  }));
}

export async function getPostBySlug(slug: string): Promise<Post | null> {
  const safeSlug = slug.replace(/[^a-zA-Z0-9-_]/g, "");
  if (!safeSlug) return null;

  const db = await ensureDbReady();
  const rows = await db
    .select()
    .from(posts)
    .where(eq(posts.slug, safeSlug))
    .limit(1);

  const row = rows[0];
  if (!row) return null;

  return {
    slug: row.slug,
    title: row.title,
    subtitle: row.subtitle,
    date: row.date,
    tags: parseJsonArray(row.tags, ["Geral"]),
    featured: Boolean(row.featured),
    coverAccent: normalizeAccent(row.coverAccent, "emerald"),
    coverImage: row.coverImage || undefined,
    source: row.source || undefined,
    originalUrl: row.originalUrl || undefined,
    readingTimeMinutes: estimateReadingTime(row.content),
    content: row.content,
  };
}

export async function getAllTags(): Promise<string[]> {
  const allPosts = await getAllPosts();
  const counts = new Map<string, number>();

  for (const post of allPosts) {
    for (const tag of post.tags) {
      counts.set(tag, (counts.get(tag) || 0) + 1);
    }
  }

  return Array.from(counts.entries())
    .sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))
    .map(([tag]) => tag);
}

export async function getAllProjects(): Promise<ProjectMeta[]> {
  const db = await ensureDbReady();
  const rows = await db
    .select()
    .from(projects)
    .orderBy(desc(projects.date), desc(projects.updatedAt));

  return rows.map((row) => ({
    slug: row.slug,
    title: row.title,
    tagline: row.tagline,
    date: row.date,
    status: row.status,
    stack: parseJsonArray(row.stack, []),
    featured: Boolean(row.featured),
    repoUrl: row.repoUrl || undefined,
    demoUrl: row.demoUrl || undefined,
    accent: normalizeAccent(row.accent, "emerald"),
    readingTimeMinutes: estimateReadingTime(row.content),
  }));
}

export async function getProjectBySlug(slug: string): Promise<Project | null> {
  const safeSlug = slug.replace(/[^a-zA-Z0-9-_]/g, "");
  if (!safeSlug) return null;

  const db = await ensureDbReady();
  const rows = await db
    .select()
    .from(projects)
    .where(eq(projects.slug, safeSlug))
    .limit(1);

  const row = rows[0];
  if (!row) return null;

  return {
    slug: row.slug,
    title: row.title,
    tagline: row.tagline,
    date: row.date,
    status: row.status,
    stack: parseJsonArray(row.stack, []),
    featured: Boolean(row.featured),
    repoUrl: row.repoUrl || undefined,
    demoUrl: row.demoUrl || undefined,
    accent: normalizeAccent(row.accent, "emerald"),
    readingTimeMinutes: estimateReadingTime(row.content),
    content: row.content,
  };
}
