import crypto from "crypto";
import { NextRequest, NextResponse } from "next/server";
import { ensureDbReady } from "@/db";
import { media } from "@/db/schema";
import { isServerAdminAuthenticated } from "@/lib/auth";
import { listMediaItems } from "@/lib/profile";

const ALLOWED_TYPES = new Set([
  "image/jpeg",
  "image/png",
  "image/webp",
  "image/gif",
]);
const MAX_SIZE_BYTES = 2 * 1024 * 1024; // 2 MB

export async function GET() {
  if (!(await isServerAdminAuthenticated())) {
    return NextResponse.json({ error: "Não autorizado." }, { status: 401 });
  }

  try {
    const items = await listMediaItems();
    return NextResponse.json({ items });
  } catch (err) {
    return NextResponse.json(
      { error: "Erro ao listar imagens.", detail: String(err) },
      { status: 500 }
    );
  }
}

export async function POST(req: NextRequest) {
  if (!(await isServerAdminAuthenticated())) {
    return NextResponse.json({ error: "Não autorizado." }, { status: 401 });
  }

  try {
    const formData = await req.formData();
    const file = formData.get("file");

    if (!(file instanceof File)) {
      return NextResponse.json(
        { error: "Nenhum arquivo de imagem enviado." },
        { status: 400 }
      );
    }

    if (!ALLOWED_TYPES.has(file.type)) {
      return NextResponse.json(
        { error: "Formato não suportado. Use JPG, PNG, WebP ou GIF." },
        { status: 400 }
      );
    }

    if (file.size === 0 || file.size > MAX_SIZE_BYTES) {
      return NextResponse.json(
        { error: "A imagem deve ter no máximo 2 MB." },
        { status: 400 }
      );
    }

    const buffer = Buffer.from(await file.arrayBuffer());
    const dataBase64 = buffer.toString("base64");
    const id = crypto.randomUUID();
    const createdAt = new Date().toISOString();
    const safeFilename = (file.name || "imagem")
      .replace(/[^a-zA-Z0-9._-]/g, "_")
      .slice(0, 120);

    const db = await ensureDbReady();
    await db.insert(media).values({
      id,
      filename: safeFilename,
      mimeType: file.type,
      dataBase64,
      sizeBytes: file.size,
      createdAt,
    });

    return NextResponse.json({
      ok: true,
      item: {
        id,
        filename: safeFilename,
        mimeType: file.type,
        sizeBytes: file.size,
        createdAt,
        url: `/api/media/${id}`,
      },
    });
  } catch (err) {
    return NextResponse.json(
      { error: "Erro ao enviar a imagem.", detail: String(err) },
      { status: 500 }
    );
  }
}
