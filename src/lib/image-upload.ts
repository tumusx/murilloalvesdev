"use client";

export interface UploadedMediaItem {
  id: string;
  url: string;
  filename: string;
  mimeType: string;
  sizeBytes: number;
  createdAt: string;
}

async function compressImageIfNeeded(
  file: File,
  maxDimension: number,
  quality: number
): Promise<File> {
  if (file.type === "image/gif") return file;
  if (file.size <= 250 * 1024) return file;

  try {
    const objectUrl = URL.createObjectURL(file);
    const img = await new Promise<HTMLImageElement>((resolve, reject) => {
      const el = new Image();
      el.onload = () => resolve(el);
      el.onerror = reject;
      el.src = objectUrl;
    });
    URL.revokeObjectURL(objectUrl);

    let { width, height } = img;
    if (width > maxDimension || height > maxDimension) {
      const ratio = Math.min(maxDimension / width, maxDimension / height);
      width = Math.max(1, Math.round(width * ratio));
      height = Math.max(1, Math.round(height * ratio));
    }

    const canvas = document.createElement("canvas");
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext("2d");
    if (!ctx) return file;
    ctx.drawImage(img, 0, 0, width, height);

    let mimeType = "image/webp";
    let blob = await new Promise<Blob | null>((resolve) =>
      canvas.toBlob(resolve, mimeType, quality)
    );

    if (!blob || blob.type !== "image/webp") {
      mimeType = "image/jpeg";
      blob = await new Promise<Blob | null>((resolve) =>
        canvas.toBlob(resolve, mimeType, quality)
      );
    }

    if (!blob || blob.size >= file.size) return file;

    const ext = mimeType === "image/webp" ? "webp" : "jpg";
    const baseName = file.name.replace(/\.[^.]+$/, "") || "imagem";
    return new File([blob], `${baseName}.${ext}`, { type: mimeType });
  } catch {
    return file;
  }
}

export async function uploadImageFile(
  file: File,
  options?: { maxDimension?: number; quality?: number }
): Promise<UploadedMediaItem> {
  const maxDimension = options?.maxDimension ?? 1400;
  const quality = options?.quality ?? 0.82;

  const processed = await compressImageIfNeeded(file, maxDimension, quality);
  const formData = new FormData();
  formData.append("file", processed);

  const res = await fetch("/api/media", {
    method: "POST",
    body: formData,
  });

  const data = await res.json().catch(() => ({}));
  if (!res.ok || !data.item) {
    throw new Error(data.error || "Não foi possível enviar a imagem.");
  }

  return data.item as UploadedMediaItem;
}
