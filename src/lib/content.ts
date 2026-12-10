import fs from "fs";
import path from "path";
import matter from "gray-matter";

export function getContentRoot(): string {
  return process.env.CONTENT_DIR || path.join(process.cwd(), "content");
}

function getPostsDir(): string {
  return path.join(getContentRoot(), "posts");
}

function getProjectsDir(): string {
  return path.join(getContentRoot(), "projects");
}

export type AccentTone = "emerald" | "amber" | "indigo" | "slate" | "rose";

export interface PostMeta {
  slug: string;
  title: string;
  subtitle: string;
  date: string;
  tags: string[];
  featured: boolean;
  coverAccent: AccentTone;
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

function readMarkdownFiles(dir: string): string[] {
  if (!fs.existsSync(dir)) return [];
  return fs
    .readdirSync(dir)
    .filter((file) => file.endsWith(".md") || file.endsWith(".mdx"));
}

function normalizeAccent(value: unknown, fallback: AccentTone = "emerald"): AccentTone {
  const valid: AccentTone[] = ["emerald", "amber", "indigo", "slate", "rose"];
  if (typeof value === "string" && valid.includes(value as AccentTone)) {
    return value as AccentTone;
  }
  return fallback;
}

export function getAllPosts(): PostMeta[] {
  const postsDir = getPostsDir();
  const files = readMarkdownFiles(postsDir);

  const posts = files.map((filename) => {
    const slug = filename.replace(/\.mdx?$/, "");
    const fullPath = path.join(postsDir, filename);
    const raw = fs.readFileSync(fullPath, "utf8");
    const { data, content } = matter(raw);

    return {
      slug,
      title: String(data.title || slug),
      subtitle: String(data.subtitle || ""),
      date: String(data.date || new Date().toISOString().slice(0, 10)),
      tags: Array.isArray(data.tags) ? data.tags.map(String) : ["Geral"],
      featured: Boolean(data.featured),
      coverAccent: normalizeAccent(data.coverAccent, "emerald"),
      readingTimeMinutes: estimateReadingTime(content),
    };
  });

  return posts.sort((a, b) => (a.date < b.date ? 1 : -1));
}

export function getPostBySlug(slug: string): Post | null {
  const safeSlug = slug.replace(/[^a-zA-Z0-9-_]/g, "");
  const postsDir = getPostsDir();
  const mdPath = path.join(postsDir, `${safeSlug}.md`);
  const mdxPath = path.join(postsDir, `${safeSlug}.mdx`);
  const targetPath = fs.existsSync(mdPath)
    ? mdPath
    : fs.existsSync(mdxPath)
      ? mdxPath
      : null;

  if (!targetPath) return null;

  const raw = fs.readFileSync(targetPath, "utf8");
  const { data, content } = matter(raw);

  return {
    slug: safeSlug,
    title: String(data.title || safeSlug),
    subtitle: String(data.subtitle || ""),
    date: String(data.date || new Date().toISOString().slice(0, 10)),
    tags: Array.isArray(data.tags) ? data.tags.map(String) : ["Geral"],
    featured: Boolean(data.featured),
    coverAccent: normalizeAccent(data.coverAccent, "emerald"),
    readingTimeMinutes: estimateReadingTime(content),
    content,
  };
}

export function getAllTags(): string[] {
  const posts = getAllPosts();
  const counts = new Map<string, number>();

  for (const post of posts) {
    for (const tag of post.tags) {
      counts.set(tag, (counts.get(tag) || 0) + 1);
    }
  }

  return Array.from(counts.entries())
    .sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))
    .map(([tag]) => tag);
}

export function getAllProjects(): ProjectMeta[] {
  const projectsDir = getProjectsDir();
  const files = readMarkdownFiles(projectsDir);

  const projects = files.map((filename) => {
    const slug = filename.replace(/\.mdx?$/, "");
    const fullPath = path.join(projectsDir, filename);
    const raw = fs.readFileSync(fullPath, "utf8");
    const { data, content } = matter(raw);

    return {
      slug,
      title: String(data.title || slug),
      tagline: String(data.tagline || ""),
      date: String(data.date || new Date().toISOString().slice(0, 10)),
      status: String(data.status || "Em produção"),
      stack: Array.isArray(data.stack) ? data.stack.map(String) : [],
      featured: Boolean(data.featured),
      repoUrl: data.repoUrl ? String(data.repoUrl) : undefined,
      demoUrl: data.demoUrl ? String(data.demoUrl) : undefined,
      accent: normalizeAccent(data.accent, "emerald"),
      readingTimeMinutes: estimateReadingTime(content),
    };
  });

  return projects.sort((a, b) => (a.date < b.date ? 1 : -1));
}

export function getProjectBySlug(slug: string): Project | null {
  const safeSlug = slug.replace(/[^a-zA-Z0-9-_]/g, "");
  const projectsDir = getProjectsDir();
  const mdPath = path.join(projectsDir, `${safeSlug}.md`);
  const mdxPath = path.join(projectsDir, `${safeSlug}.mdx`);
  const targetPath = fs.existsSync(mdPath)
    ? mdPath
    : fs.existsSync(mdxPath)
      ? mdxPath
      : null;

  if (!targetPath) return null;

  const raw = fs.readFileSync(targetPath, "utf8");
  const { data, content } = matter(raw);

  return {
    slug: safeSlug,
    title: String(data.title || safeSlug),
    tagline: String(data.tagline || ""),
    date: String(data.date || new Date().toISOString().slice(0, 10)),
    status: String(data.status || "Em produção"),
    stack: Array.isArray(data.stack) ? data.stack.map(String) : [],
    featured: Boolean(data.featured),
    repoUrl: data.repoUrl ? String(data.repoUrl) : undefined,
    demoUrl: data.demoUrl ? String(data.demoUrl) : undefined,
    accent: normalizeAccent(data.accent, "emerald"),
    readingTimeMinutes: estimateReadingTime(content),
    content,
  };
}
