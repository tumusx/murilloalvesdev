import { eq } from "drizzle-orm";
import { NextRequest, NextResponse } from "next/server";
import { revalidatePath } from "next/cache";
import { slugify, type DraftDocument } from "@/lib/markdown-serializer";
import { getPostBySlug, getProjectBySlug } from "@/lib/content";
import { ensureDbReady } from "@/db";
import { drafts, posts, projects } from "@/db/schema";
import { isServerAdminAuthenticated } from "@/lib/auth";

function sanitizeSlug(value: string): string {
  return value.replace(/[^a-zA-Z0-9-_]/g, "").slice(0, 80);
}

export async function POST(req: NextRequest) {
  if (!(await isServerAdminAuthenticated())) {
    return NextResponse.json({ error: "Não autorizado." }, { status: 401 });
  }

  try {
    const body = (await req.json()) as Partial<DraftDocument> & {
      customSlug?: string;
    };

    const title = String(body.title || "").trim();
    const content = String(body.content || "").trim();
    const type = body.type === "project" ? "project" : "post";

    if (!title) {
      return NextResponse.json(
        { error: "Adicione um título antes de publicar." },
        { status: 400 }
      );
    }

    if (!content) {
      return NextResponse.json(
        { error: "Escreva algum conteúdo antes de publicar." },
        { status: 400 }
      );
    }

    const rawSlug =
      body.editingSlug ||
      body.customSlug ||
      slugify(title) ||
      `${type}-${Date.now()}`;
    const slug = sanitizeSlug(rawSlug);

    if (!slug) {
      return NextResponse.json({ error: "Slug inválido." }, { status: 400 });
    }

    const db = await ensureDbReady();
    const now = new Date().toISOString();
    const today = now.slice(0, 10);
    const cleanTags = Array.isArray(body.tags)
      ? body.tags.map((t) => String(t).trim()).filter(Boolean)
      : [];

    if (type === "project") {
      const existing = body.editingSlug ? await getProjectBySlug(slug) : null;
      const date = existing?.date || today;
      const tagline = String(body.subtitle || "").trim();
      const status = String(body.status || "Em produção");
      const stackJson = JSON.stringify(cleanTags);
      const repoUrl = String(body.repoUrl || "").trim() || null;
      const demoUrl = String(body.demoUrl || "").trim() || null;
      const accent = body.accent || "emerald";
      const featured = Boolean(body.featured);

      await db
        .insert(projects)
        .values({
          slug,
          title,
          tagline,
          date,
          status,
          stack: stackJson,
          featured,
          repoUrl,
          demoUrl,
          accent,
          content,
          createdAt: now,
          updatedAt: now,
        })
        .onConflictDoUpdate({
          target: projects.slug,
          set: {
            title,
            tagline,
            date,
            status,
            stack: stackJson,
            featured,
            repoUrl,
            demoUrl,
            accent,
            content,
            updatedAt: now,
          },
        });
    } else {
      const existing = body.editingSlug ? await getPostBySlug(slug) : null;
      const date = existing?.date || today;
      const subtitle = String(body.subtitle || "").trim();
      const tagsJson = JSON.stringify(cleanTags.length > 0 ? cleanTags : ["Geral"]);
      const coverAccent = body.accent || "emerald";
      const coverImage =
        body.coverImage !== undefined
          ? String(body.coverImage).trim() || null
          : (existing?.coverImage ?? null);
      const source = body.source || existing?.source || null;
      const originalUrl = body.originalUrl || existing?.originalUrl || null;
      const featured = Boolean(body.featured);

      await db
        .insert(posts)
        .values({
          slug,
          title,
          subtitle,
          date,
          tags: tagsJson,
          featured,
          coverAccent,
          coverImage,
          source,
          originalUrl,
          content,
          createdAt: now,
          updatedAt: now,
        })
        .onConflictDoUpdate({
          target: posts.slug,
          set: {
            title,
            subtitle,
            date,
            tags: tagsJson,
            featured,
            coverAccent,
            coverImage,
            source,
            originalUrl,
            content,
            updatedAt: now,
          },
        });
    }

    if (body.id) {
      const safeDraftId = sanitizeSlug(body.id);
      if (safeDraftId) {
        await db.delete(drafts).where(eq(drafts.id, safeDraftId));
      }
    }

    revalidatePath("/");
    revalidatePath("/projetos");
    revalidatePath("/escrever");
    revalidatePath("/admin");
    revalidatePath(type === "project" ? `/projetos/${slug}` : `/posts/${slug}`);

    return NextResponse.json({
      ok: true,
      slug,
      url: type === "project" ? `/projetos/${slug}` : `/posts/${slug}`,
    });
  } catch (err) {
    return NextResponse.json(
      { error: "Erro ao publicar na base.", detail: String(err) },
      { status: 500 }
    );
  }
}
