import { desc, eq } from "drizzle-orm";
import { NextRequest, NextResponse } from "next/server";
import type { DraftDocument } from "@/lib/markdown-serializer";
import type { AccentTone } from "@/lib/content";
import { ensureDbReady } from "@/db";
import { drafts } from "@/db/schema";
import { isServerAdminAuthenticated } from "@/lib/auth";

function sanitizeId(id: string): string {
  return id.replace(/[^a-zA-Z0-9-_]/g, "").slice(0, 80);
}

function parseJsonArray(raw: string): string[] {
  try {
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed.map(String) : [];
  } catch {
    return [];
  }
}

export async function GET() {
  if (!(await isServerAdminAuthenticated())) {
    return NextResponse.json({ error: "Não autorizado." }, { status: 401 });
  }

  try {
    const db = await ensureDbReady();
    const rows = await db
      .select()
      .from(drafts)
      .orderBy(desc(drafts.updatedAt));

    const list: DraftDocument[] = rows.map((row) => ({
      id: row.id,
      type: row.type === "project" ? "project" : "post",
      editingSlug: row.editingSlug || undefined,
      title: row.title,
      subtitle: row.subtitle,
      tags: parseJsonArray(row.tags),
      accent: (row.accent as AccentTone) || "emerald",
      coverImage: row.coverImage || undefined,
      source: row.source || undefined,
      originalUrl: row.originalUrl || undefined,
      status: row.status,
      repoUrl: row.repoUrl,
      demoUrl: row.demoUrl,
      featured: Boolean(row.featured),
      content: row.content,
      updatedAt: row.updatedAt,
    }));

    return NextResponse.json({ drafts: list });
  } catch {
    return NextResponse.json({ drafts: [] });
  }
}

export async function POST(req: NextRequest) {
  if (!(await isServerAdminAuthenticated())) {
    return NextResponse.json({ error: "Não autorizado." }, { status: 401 });
  }

  try {
    const body = (await req.json()) as Partial<DraftDocument>;
    const safeId = sanitizeId(body.id || `draft-${Date.now()}`);
    if (!safeId) {
      return NextResponse.json({ error: "ID de rascunho inválido" }, { status: 400 });
    }

    const db = await ensureDbReady();
    const now = new Date().toISOString();
    const draft: DraftDocument = {
      id: safeId,
      type: body.type === "project" ? "project" : "post",
      editingSlug: body.editingSlug ? sanitizeId(body.editingSlug) : undefined,
      title: String(body.title ?? ""),
      subtitle: String(body.subtitle ?? ""),
      tags: Array.isArray(body.tags) ? body.tags.map(String) : [],
      accent: body.accent || "emerald",
      coverImage: body.coverImage ? String(body.coverImage) : undefined,
      source: body.source ? String(body.source) : undefined,
      originalUrl: body.originalUrl ? String(body.originalUrl) : undefined,
      status: String(body.status ?? "Em produção"),
      repoUrl: String(body.repoUrl ?? ""),
      demoUrl: String(body.demoUrl ?? ""),
      featured: Boolean(body.featured),
      content: String(body.content ?? ""),
      updatedAt: now,
    };

    await db
      .insert(drafts)
      .values({
        id: draft.id,
        type: draft.type,
        editingSlug: draft.editingSlug ?? null,
        title: draft.title,
        subtitle: draft.subtitle,
        tags: JSON.stringify(draft.tags),
        accent: draft.accent,
        coverImage: draft.coverImage ?? null,
        source: draft.source ?? null,
        originalUrl: draft.originalUrl ?? null,
        status: draft.status,
        repoUrl: draft.repoUrl,
        demoUrl: draft.demoUrl,
        featured: draft.featured,
        content: draft.content,
        updatedAt: now,
      })
      .onConflictDoUpdate({
        target: drafts.id,
        set: {
          type: draft.type,
          editingSlug: draft.editingSlug ?? null,
          title: draft.title,
          subtitle: draft.subtitle,
          tags: JSON.stringify(draft.tags),
          accent: draft.accent,
          coverImage: draft.coverImage ?? null,
          source: draft.source ?? null,
          originalUrl: draft.originalUrl ?? null,
          status: draft.status,
          repoUrl: draft.repoUrl,
          demoUrl: draft.demoUrl,
          featured: draft.featured,
          content: draft.content,
          updatedAt: now,
        },
      });

    return NextResponse.json({ ok: true, draft });
  } catch (err) {
    return NextResponse.json(
      { error: "Não foi possível salvar o rascunho.", detail: String(err) },
      { status: 500 }
    );
  }
}

export async function DELETE(req: NextRequest) {
  if (!(await isServerAdminAuthenticated())) {
    return NextResponse.json({ error: "Não autorizado." }, { status: 401 });
  }

  try {
    const id = req.nextUrl.searchParams.get("id") || "";
    const safeId = sanitizeId(id);
    if (!safeId) {
      return NextResponse.json({ error: "ID inválido" }, { status: 400 });
    }

    const db = await ensureDbReady();
    await db.delete(drafts).where(eq(drafts.id, safeId));

    return NextResponse.json({ ok: true });
  } catch {
    return NextResponse.json({ error: "Erro ao remover rascunho" }, { status: 500 });
  }
}
