import fs from "fs";
import path from "path";
import matter from "gray-matter";
import { ensureDbReady } from "../db";
import { posts, projects } from "../db/schema";

const POSTS_DIR = path.join(process.cwd(), "content", "posts");
const PROJECTS_DIR = path.join(process.cwd(), "content", "projects");

async function main() {
  const db = await ensureDbReady();
  const now = new Date().toISOString();
  let seededPosts = 0;
  let seededProjects = 0;

  if (fs.existsSync(POSTS_DIR)) {
    const files = fs
      .readdirSync(POSTS_DIR)
      .filter((f) => f.endsWith(".md") || f.endsWith(".mdx"));

    for (const file of files) {
      const slug = file.replace(/\.mdx?$/, "");
      const raw = fs.readFileSync(path.join(POSTS_DIR, file), "utf8");
      const { data, content } = matter(raw);

      await db
        .insert(posts)
        .values({
          slug,
          title: String(data.title || slug),
          subtitle: String(data.subtitle || ""),
          date: String(data.date || now.slice(0, 10)),
          tags: JSON.stringify(
            Array.isArray(data.tags) ? data.tags.map(String) : ["Geral"]
          ),
          featured: Boolean(data.featured),
          coverAccent: String(data.coverAccent || "emerald"),
          coverImage: data.coverImage ? String(data.coverImage) : null,
          source: data.source ? String(data.source) : null,
          originalUrl: data.originalUrl ? String(data.originalUrl) : null,
          content: content.trim(),
          createdAt: now,
          updatedAt: now,
        })
        .onConflictDoUpdate({
          target: posts.slug,
          set: {
            title: String(data.title || slug),
            subtitle: String(data.subtitle || ""),
            date: String(data.date || now.slice(0, 10)),
            tags: JSON.stringify(
              Array.isArray(data.tags) ? data.tags.map(String) : ["Geral"]
            ),
            featured: Boolean(data.featured),
            coverAccent: String(data.coverAccent || "emerald"),
            coverImage: data.coverImage ? String(data.coverImage) : null,
            source: data.source ? String(data.source) : null,
            originalUrl: data.originalUrl ? String(data.originalUrl) : null,
            content: content.trim(),
            updatedAt: now,
          },
        });
      seededPosts++;
    }
  }

  if (fs.existsSync(PROJECTS_DIR)) {
    const files = fs
      .readdirSync(PROJECTS_DIR)
      .filter((f) => f.endsWith(".md") || f.endsWith(".mdx"));

    for (const file of files) {
      const slug = file.replace(/\.mdx?$/, "");
      const raw = fs.readFileSync(path.join(PROJECTS_DIR, file), "utf8");
      const { data, content } = matter(raw);

      await db
        .insert(projects)
        .values({
          slug,
          title: String(data.title || slug),
          tagline: String(data.tagline || ""),
          date: String(data.date || now.slice(0, 10)),
          status: String(data.status || "Em produção"),
          stack: JSON.stringify(
            Array.isArray(data.stack) ? data.stack.map(String) : []
          ),
          featured: Boolean(data.featured),
          repoUrl: data.repoUrl ? String(data.repoUrl) : null,
          demoUrl: data.demoUrl ? String(data.demoUrl) : null,
          accent: String(data.accent || "emerald"),
          content: content.trim(),
          createdAt: now,
          updatedAt: now,
        })
        .onConflictDoUpdate({
          target: projects.slug,
          set: {
            title: String(data.title || slug),
            tagline: String(data.tagline || ""),
            date: String(data.date || now.slice(0, 10)),
            status: String(data.status || "Em produção"),
            stack: JSON.stringify(
              Array.isArray(data.stack) ? data.stack.map(String) : []
            ),
            featured: Boolean(data.featured),
            repoUrl: data.repoUrl ? String(data.repoUrl) : null,
            demoUrl: data.demoUrl ? String(data.demoUrl) : null,
            accent: String(data.accent || "emerald"),
            content: content.trim(),
            updatedAt: now,
          },
        });
      seededProjects++;
    }
  }

  console.log(
    `Seed concluído: ${seededPosts} artigo(s) e ${seededProjects} projeto(s) sincronizados em ${
      process.env.TURSO_DATABASE_URL || "file:local.db"
    }`
  );
  process.exit(0);
}

main().catch((err) => {
  console.error("Erro no seed:", err);
  process.exit(1);
});
