import fs from "fs";
import path from "path";
import { NextRequest, NextResponse } from "next/server";
import { revalidatePath } from "next/cache";
import {
  serializeToMarkdown,
  slugify,
  type DraftDocument,
} from "@/lib/markdown-serializer";
import { getContentRoot, getPostBySlug, getProjectBySlug } from "@/lib/content";
import { isRequestAdminAuthenticated } from "@/lib/auth";

function sanitizeSlug(value: string): string {
  return value.replace(/[^a-zA-Z0-9-_]/g, "").slice(0, 80);
}

export async function POST(req: NextRequest) {
  if (!isRequestAdminAuthenticated(req)) {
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

    const root = getContentRoot();
    const targetDir = path.join(root, type === "project" ? "projects" : "posts");
    const draftsDir = path.join(root, "drafts");

    if (!fs.existsSync(targetDir)) {
      fs.mkdirSync(targetDir, { recursive: true });
    }

    let existingDate: string | undefined;
    if (body.editingSlug) {
      const existing =
        type === "project"
          ? getProjectBySlug(slug)
          : getPostBySlug(slug);
      if (existing) {
        existingDate = existing.date;
      }
    }

    const doc: DraftDocument = {
      id: body.id || `draft-${Date.now()}`,
      type,
      editingSlug: body.editingSlug,
      title,
      subtitle: String(body.subtitle || "").trim(),
      tags: Array.isArray(body.tags) ? body.tags.map(String) : [],
      accent: body.accent || "emerald",
      status: String(body.status || "Em produção"),
      repoUrl: String(body.repoUrl || "").trim(),
      demoUrl: String(body.demoUrl || "").trim(),
      featured: Boolean(body.featured),
      content,
      updatedAt: new Date().toISOString(),
    };

    const markdown = serializeToMarkdown(doc, existingDate);
    const filePath = path.join(targetDir, `${slug}.md`);
    fs.writeFileSync(filePath, markdown, "utf8");

    if (body.id) {
      const safeDraftId = sanitizeSlug(body.id);
      const draftPath = path.join(draftsDir, `${safeDraftId}.json`);
      if (fs.existsSync(draftPath)) {
        fs.unlinkSync(draftPath);
      }
    }

    revalidatePath("/");
    revalidatePath("/projetos");
    revalidatePath("/escrever");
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
