import fs from "fs";
import path from "path";
import { NextRequest, NextResponse } from "next/server";
import { revalidatePath } from "next/cache";
import { getContentRoot, getPostBySlug, getProjectBySlug } from "@/lib/content";
import { isRequestAdminAuthenticated } from "@/lib/auth";

function sanitizeSlug(value: string): string {
  return value.replace(/[^a-zA-Z0-9-_]/g, "").slice(0, 80);
}

export async function GET(req: NextRequest) {
  if (!isRequestAdminAuthenticated(req)) {
    return NextResponse.json({ error: "Não autorizado." }, { status: 401 });
  }

  const type = req.nextUrl.searchParams.get("type") === "project" ? "project" : "post";
  const slug = sanitizeSlug(req.nextUrl.searchParams.get("slug") || "");

  if (!slug) {
    return NextResponse.json({ error: "Slug obrigatório" }, { status: 400 });
  }

  if (type === "project") {
    const project = getProjectBySlug(slug);
    if (!project) {
      return NextResponse.json({ error: "Projeto não encontrado" }, { status: 404 });
    }
    return NextResponse.json({ type: "project", item: project });
  }

  const post = getPostBySlug(slug);
  if (!post) {
    return NextResponse.json({ error: "Artigo não encontrado" }, { status: 404 });
  }
  return NextResponse.json({ type: "post", item: post });
}

export async function DELETE(req: NextRequest) {
  if (!isRequestAdminAuthenticated(req)) {
    return NextResponse.json({ error: "Não autorizado." }, { status: 401 });
  }

  const type = req.nextUrl.searchParams.get("type") === "project" ? "project" : "post";
  const slug = sanitizeSlug(req.nextUrl.searchParams.get("slug") || "");

  if (!slug) {
    return NextResponse.json({ error: "Slug obrigatório" }, { status: 400 });
  }

  const targetDir = path.join(
    getContentRoot(),
    type === "project" ? "projects" : "posts"
  );
  const mdPath = path.join(targetDir, `${slug}.md`);
  const mdxPath = path.join(targetDir, `${slug}.mdx`);

  if (fs.existsSync(mdPath)) fs.unlinkSync(mdPath);
  if (fs.existsSync(mdxPath)) fs.unlinkSync(mdxPath);

  revalidatePath("/");
  revalidatePath("/projetos");
  revalidatePath("/escrever");

  return NextResponse.json({ ok: true });
}
