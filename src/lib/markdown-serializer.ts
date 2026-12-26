import type { AccentTone } from "@/lib/content";

export type ContentType = "post" | "project";

export interface DraftDocument {
  id: string;
  type: ContentType;
  editingSlug?: string;
  title: string;
  subtitle: string;
  tags: string[];
  accent: AccentTone;
  coverImage?: string;
  source?: string;
  originalUrl?: string;
  status: string;
  repoUrl: string;
  demoUrl: string;
  featured: boolean;
  content: string;
  updatedAt: string;
}

export function slugify(text: string): string {
  return text
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9\s-]/g, "")
    .trim()
    .replace(/\s+/g, "-")
    .replace(/-+/g, "-")
    .slice(0, 80);
}

function escapeYaml(value: string): string {
  return value.replace(/\\/g, "\\\\").replace(/"/g, '\\"').replace(/\r?\n/g, " ");
}

export function serializeToMarkdown(doc: DraftDocument, dateStr?: string): string {
  const date = dateStr || new Date().toISOString().slice(0, 10);
  const cleanTags = doc.tags.map((t) => t.trim()).filter(Boolean);
  const tagsList = cleanTags.length > 0 ? cleanTags : ["Geral"];
  const serializedArray = `[${tagsList.map((t) => `"${escapeYaml(t)}"`).join(", ")}]`;

  if (doc.type === "project") {
    return `---
title: "${escapeYaml(doc.title)}"
tagline: "${escapeYaml(doc.subtitle)}"
date: "${date}"
status: "${escapeYaml(doc.status || "Em produção")}"
stack: ${serializedArray}
featured: ${doc.featured ? "true" : "false"}
repoUrl: "${escapeYaml(doc.repoUrl || "")}"
demoUrl: "${escapeYaml(doc.demoUrl || "")}"
accent: "${doc.accent || "emerald"}"
---

${doc.content.trim()}
`;
  }

  const extraLines: string[] = [];
  if (doc.coverImage) extraLines.push(`coverImage: "${escapeYaml(doc.coverImage)}"`);
  if (doc.source) extraLines.push(`source: "${escapeYaml(doc.source)}"`);
  if (doc.originalUrl) extraLines.push(`originalUrl: "${escapeYaml(doc.originalUrl)}"`);
  const extraBlock = extraLines.length > 0 ? `\n${extraLines.join("\n")}` : "";

  return `---
title: "${escapeYaml(doc.title)}"
subtitle: "${escapeYaml(doc.subtitle)}"
date: "${date}"
tags: ${serializedArray}
featured: ${doc.featured ? "true" : "false"}
coverAccent: "${doc.accent || "emerald"}"${extraBlock}
---

${doc.content.trim()}
`;
}
