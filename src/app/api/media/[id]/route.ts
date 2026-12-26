import { eq } from "drizzle-orm";
import { NextRequest, NextResponse } from "next/server";
import { ensureDbReady } from "@/db";
import { media } from "@/db/schema";
import { isServerAdminAuthenticated } from "@/lib/auth";

function sanitizeId(value: string): string {
  return value.replace(/[^a-zA-Z0-9-_]/g, "").slice(0, 80);
}

export async function GET(
  _req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const { id } = await context.params;
  const safeId = sanitizeId(id || "");

  if (!safeId) {
    return NextResponse.json({ error: "ID inválido" }, { status: 400 });
  }

  try {
    const db = await ensureDbReady();
    const rows = await db
      .select()
      .from(media)
      .where(eq(media.id, safeId))
      .limit(1);

    const row = rows[0];
    if (!row) {
      return NextResponse.json({ error: "Imagem não encontrada" }, { status: 404 });
    }

    const bytes = Buffer.from(row.dataBase64, "base64");
    return new NextResponse(bytes, {
      status: 200,
      headers: {
        "Content-Type": row.mimeType,
        "Content-Length": String(bytes.length),
        "Cache-Control": "public, max-age=31536000, immutable",
      },
    });
  } catch {
    return NextResponse.json({ error: "Erro ao carregar imagem" }, { status: 500 });
  }
}

export async function DELETE(
  _req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  if (!(await isServerAdminAuthenticated())) {
    return NextResponse.json({ error: "Não autorizado." }, { status: 401 });
  }

  const { id } = await context.params;
  const safeId = sanitizeId(id || "");

  if (!safeId) {
    return NextResponse.json({ error: "ID inválido" }, { status: 400 });
  }

  try {
    const db = await ensureDbReady();
    await db.delete(media).where(eq(media.id, safeId));
    return NextResponse.json({ ok: true });
  } catch {
    return NextResponse.json({ error: "Erro ao excluir imagem" }, { status: 500 });
  }
}
