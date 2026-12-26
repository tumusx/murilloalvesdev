import { eq } from "drizzle-orm";
import { NextRequest, NextResponse } from "next/server";
import { revalidatePath } from "next/cache";
import { getPostBySlug, getProjectBySlug } from "@/lib/content";
import { ensureDbReady } from "@/db";
import { posts, projects } from "@/db/schema";
import { isServerAdminAuthenticated } from "@/lib/auth";

function sanitizeSlug(value: string): string {
  return value.replace(/[^a-zA-Z0-9-_]/g, "").slice(0, 80);
}

export async function GET(req: NextRequest) {
  if (!(await isServerAdminAuthenticated())) {
    return NextResponse.json({ error: "Não autorizado." }, { status: 401 });
  }

  const type = req.nextUrl.searchParams.get("type") === "project" ? "project" : "post";
  const slug = sanitizeSlug(req.nextUrl.searchParams.get("slug") || "");

  if (!slug) {
    return NextResponse.json({ error: "Slug obrigatório" }, { status: 400 });
  }

  if (type === "project") {
    const project = await getProjectBySlug(slug);
    if (!project) {
      return NextResponse.json({ error: "Projeto não encontrado" }, { status: 404 });
    }
    return NextResponse.json({ type: "project", item: project });
  }

  const post = await getPostBySlug(slug);
  if (!post) {
    return NextResponse.json({ error: "Artigo não encontrado" }, { status: 404 });
  }
  return NextResponse.json({ type: "post", item: post });
}

export async function DELETE(req: NextRequest) {
  if (!(await isServerAdminAuthenticated())) {
    return NextResponse.json({ error: "Não autorizado." }, { status: 401 });
  }

  const type = req.nextUrl.searchParams.get("type") === "project" ? "project" : "post";
  const slug = sanitizeSlug(req.nextUrl.searchParams.get("slug") || "");

  if (!slug) {
    return NextResponse.json({ error: "Slug obrigatório" }, { status: 400 });
  }

  const db = await ensureDbReady();
  if (type === "project") {
    await db.delete(projects).where(eq(projects.slug, slug));
  } else {
    await db.delete(posts).where(eq(posts.slug, slug));
  }

  revalidatePath("/");
  revalidatePath("/projetos");
  revalidatePath("/escrever");
  revalidatePath("/admin");

  return NextResponse.json({ ok: true });
}

export async function PATCH(req: NextRequest) {
  if (!(await isServerAdminAuthenticated())) {
    return NextResponse.json({ error: "Não autorizado." }, { status: 401 });
  }

  try {
    const body = (await req.json()) as {
      type?: string;
      slug?: string;
      featured?: boolean;
    };

    const type = body.type === "project" ? "project" : "post";
    const slug = sanitizeSlug(body.slug || "");

    if (!slug) {
      return NextResponse.json({ error: "Slug obrigatório" }, { status: 400 });
    }

    const db = await ensureDbReady();
    const now = new Date().toISOString();

    if (typeof body.featured === "boolean") {
      if (type === "project") {
        await db
          .update(projects)
          .set({ featured: body.featured, updatedAt: now })
          .where(eq(projects.slug, slug));
      } else {
        await db
          .update(posts)
          .set({ featured: body.featured, updatedAt: now })
          .where(eq(posts.slug, slug));
      }
    }

    revalidatePath("/");
    revalidatePath("/projetos");
    revalidatePath("/admin");
    revalidatePath(type === "project" ? `/projetos/${slug}` : `/posts/${slug}`);

    return NextResponse.json({ ok: true });
  } catch (err) {
    return NextResponse.json(
      { error: "Erro ao atualizar item.", detail: String(err) },
      { status: 500 }
    );
  }
}
