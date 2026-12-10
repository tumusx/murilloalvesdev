import fs from "fs";
import path from "path";
import { NextRequest, NextResponse } from "next/server";
import type { DraftDocument } from "@/lib/markdown-serializer";
import { getContentRoot } from "@/lib/content";
import { isRequestAdminAuthenticated } from "@/lib/auth";

function getDraftsDir(): string {
  return path.join(getContentRoot(), "drafts");
}

function ensureDraftsDir(): string {
  const dir = getDraftsDir();
  if (!fs.existsSync(dir)) {
    fs.mkdirSync(dir, { recursive: true });
  }
  return dir;
}

function sanitizeId(id: string): string {
  return id.replace(/[^a-zA-Z0-9-_]/g, "").slice(0, 80);
}

export async function GET(req: NextRequest) {
  if (!isRequestAdminAuthenticated(req)) {
    return NextResponse.json({ error: "Não autorizado." }, { status: 401 });
  }

  try {
    const draftsDir = ensureDraftsDir();
    const files = fs.readdirSync(draftsDir).filter((f) => f.endsWith(".json"));
    const drafts: DraftDocument[] = files
      .map((file) => {
        try {
          const raw = fs.readFileSync(path.join(draftsDir, file), "utf8");
          return JSON.parse(raw) as DraftDocument;
        } catch {
          return null;
        }
      })
      .filter((d): d is DraftDocument => d !== null)
      .sort((a, b) => (a.updatedAt < b.updatedAt ? 1 : -1));

    return NextResponse.json({ drafts });
  } catch {
    return NextResponse.json({ drafts: [] });
  }
}

export async function POST(req: NextRequest) {
  if (!isRequestAdminAuthenticated(req)) {
    return NextResponse.json({ error: "Não autorizado." }, { status: 401 });
  }

  try {
    const body = (await req.json()) as Partial<DraftDocument>;
    const safeId = sanitizeId(body.id || `draft-${Date.now()}`);
    if (!safeId) {
      return NextResponse.json({ error: "ID de rascunho inválido" }, { status: 400 });
    }

    const draftsDir = ensureDraftsDir();

    const draft: DraftDocument = {
      id: safeId,
      type: body.type === "project" ? "project" : "post",
      editingSlug: body.editingSlug ? sanitizeId(body.editingSlug) : undefined,
      title: String(body.title ?? ""),
      subtitle: String(body.subtitle ?? ""),
      tags: Array.isArray(body.tags) ? body.tags.map(String) : [],
      accent: body.accent || "emerald",
      status: String(body.status ?? "Em produção"),
      repoUrl: String(body.repoUrl ?? ""),
      demoUrl: String(body.demoUrl ?? ""),
      featured: Boolean(body.featured),
      content: String(body.content ?? ""),
      updatedAt: new Date().toISOString(),
    };

    const filePath = path.join(draftsDir, `${safeId}.json`);
    fs.writeFileSync(filePath, JSON.stringify(draft, null, 2), "utf8");

    return NextResponse.json({ ok: true, draft });
  } catch (err) {
    return NextResponse.json(
      { error: "Não foi possível salvar o rascunho.", detail: String(err) },
      { status: 500 }
    );
  }
}

export async function DELETE(req: NextRequest) {
  if (!isRequestAdminAuthenticated(req)) {
    return NextResponse.json({ error: "Não autorizado." }, { status: 401 });
  }

  try {
    const id = req.nextUrl.searchParams.get("id") || "";
    const safeId = sanitizeId(id);
    if (!safeId) {
      return NextResponse.json({ error: "ID inválido" }, { status: 400 });
    }

    const filePath = path.join(getDraftsDir(), `${safeId}.json`);
    if (fs.existsSync(filePath)) {
      fs.unlinkSync(filePath);
    }

    return NextResponse.json({ ok: true });
  } catch {
    return NextResponse.json({ error: "Erro ao remover rascunho" }, { status: 500 });
  }
}
