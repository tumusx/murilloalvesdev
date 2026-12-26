"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import {
  Bold,
  Check,
  Code2,
  Columns2,
  Download,
  Eye,
  FileEdit,
  FileText,
  FolderGit2,
  Heading2,
  Heading3,
  ImagePlus,
  Italic,
  LayoutDashboard,
  Link2,
  List,
  Loader2,
  PanelLeft,
  Plus,
  Quote,
  Send,
  Settings2,
  Trash2,
  Upload,
  X,
} from "lucide-react";
import type { AccentTone, PostMeta, ProjectMeta } from "@/lib/content";
import {
  serializeToMarkdown,
  slugify,
  type ContentType,
  type DraftDocument,
} from "@/lib/markdown-serializer";
import { uploadImageFile } from "@/lib/image-upload";
import { MarkdownRenderer } from "@/components/MarkdownRenderer";

const LOCAL_DRAFTS_KEY = "murilloalvesdev-local-drafts-v1";

type ViewMode = "write" | "split" | "preview";
type SaveStatus = "idle" | "saving" | "saved" | "error";

interface WriteEditorProps {
  publishedPosts: PostMeta[];
  publishedProjects: ProjectMeta[];
}

function createBlankDraft(type: ContentType = "post"): DraftDocument {
  return {
    id: `draft-${Date.now()}`,
    type,
    title: "",
    subtitle: "",
    tags: [],
    accent: "emerald",
    status: "Em produção",
    repoUrl: "",
    demoUrl: "",
    featured: false,
    content: "",
    updatedAt: new Date().toISOString(),
  };
}

function readLocalDrafts(): DraftDocument[] {
  try {
    const raw = localStorage.getItem(LOCAL_DRAFTS_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function writeLocalDrafts(drafts: DraftDocument[]) {
  try {
    localStorage.setItem(LOCAL_DRAFTS_KEY, JSON.stringify(drafts));
  } catch {
    // ignore storage errors
  }
}

function formatTimeShort(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return "";
  return new Intl.DateTimeFormat("pt-BR", {
    hour: "2-digit",
    minute: "2-digit",
  }).format(date);
}

function countWords(text: string): number {
  const cleaned = text.trim();
  return cleaned ? cleaned.split(/\s+/).length : 0;
}

const ACCENTS: { id: AccentTone; label: string; dot: string }[] = [
  { id: "emerald", label: "Esmeralda", dot: "bg-emerald-500" },
  { id: "indigo", label: "Índigo", dot: "bg-indigo-500" },
  { id: "amber", label: "Âmbar", dot: "bg-amber-500" },
  { id: "slate", label: "Grafite", dot: "bg-zinc-500" },
  { id: "rose", label: "Rosé", dot: "bg-rose-500" },
];

export function WriteEditor({
  publishedPosts,
  publishedProjects,
}: WriteEditorProps) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const editSlugParam = searchParams.get("edit");
  const editTypeParam =
    searchParams.get("type") === "project" ? "project" : "post";
  const newTypeParam = searchParams.get("new");

  const [doc, setDoc] = useState<DraftDocument>(() => createBlankDraft("post"));
  const [tagsInput, setTagsInput] = useState("");
  const [drafts, setDrafts] = useState<DraftDocument[]>([]);
  const [viewMode, setViewMode] = useState<ViewMode>("write");
  const [saveStatus, setSaveStatus] = useState<SaveStatus>("idle");
  const [lastSavedAt, setLastSavedAt] = useState<string>("");
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [publishing, setPublishing] = useState(false);
  const [uploadingCover, setUploadingCover] = useState(false);
  const [uploadingInline, setUploadingInline] = useState(false);
  const [feedback, setFeedback] = useState<{
    kind: "error" | "success";
    text: string;
  } | null>(null);

  const textareaRef = useRef<HTMLTextAreaElement | null>(null);
  const coverInputRef = useRef<HTMLInputElement | null>(null);
  const inlineImageInputRef = useRef<HTMLInputElement | null>(null);
  const saveTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const loadDraftIntoEditor = useCallback((target: DraftDocument) => {
    if (saveTimerRef.current) clearTimeout(saveTimerRef.current);
    setDoc(target);
    setTagsInput(target.tags.join(", "));
    setSaveStatus("saved");
    setLastSavedAt(formatTimeShort(target.updatedAt));
    setFeedback(null);
  }, []);

  const scheduleAutoSave = useCallback((nextDoc: DraftDocument) => {
    const hasAnyContent =
      nextDoc.title.trim().length > 0 ||
      nextDoc.subtitle.trim().length > 0 ||
      nextDoc.content.trim().length > 0;

    if (!hasAnyContent) {
      setSaveStatus("idle");
      return;
    }

    setSaveStatus("saving");
    const stamped: DraftDocument = {
      ...nextDoc,
      updatedAt: new Date().toISOString(),
    };

    // Instant local persistence on every keystroke
    setDrafts((prev) => {
      const next = [stamped, ...prev.filter((d) => d.id !== stamped.id)];
      writeLocalDrafts(next);
      return next;
    });

    if (saveTimerRef.current) {
      clearTimeout(saveTimerRef.current);
    }

    saveTimerRef.current = setTimeout(async () => {
      try {
        await fetch("/api/drafts", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(stamped),
        });
      } catch {
        // local backup still saved
      } finally {
        setSaveStatus("saved");
        setLastSavedAt(formatTimeShort(stamped.updatedAt));
      }
    }, 450);
  }, []);

  const loadPublishedItem = useCallback(
    async (type: ContentType, slug: string, existingDrafts: DraftDocument[]) => {
      const draftId = `edit-${type}-${slug}`;
      const existingEditDraft = existingDrafts.find((d) => d.id === draftId);

      if (existingEditDraft) {
        loadDraftIntoEditor(existingEditDraft);
        return;
      }

      try {
        const res = await fetch(
          `/api/content?type=${encodeURIComponent(type)}&slug=${encodeURIComponent(slug)}`
        );
        if (!res.ok) return;
        const data = await res.json();
        const item = data.item;
        if (!item) return;

        const loaded: DraftDocument =
          type === "project"
            ? {
                id: draftId,
                type: "project",
                editingSlug: slug,
                title: item.title || "",
                subtitle: item.tagline || "",
                tags: Array.isArray(item.stack) ? item.stack : [],
                accent: item.accent || "emerald",
                status: item.status || "Em produção",
                repoUrl: item.repoUrl || "",
                demoUrl: item.demoUrl || "",
                featured: Boolean(item.featured),
                content: item.content || "",
                updatedAt: new Date().toISOString(),
              }
            : {
                id: draftId,
                type: "post",
                editingSlug: slug,
                title: item.title || "",
                subtitle: item.subtitle || "",
                tags: Array.isArray(item.tags) ? item.tags : [],
                accent: item.coverAccent || "emerald",
                coverImage: item.coverImage || "",
                source: item.source || undefined,
                originalUrl: item.originalUrl || undefined,
                status: "Em produção",
                repoUrl: "",
                demoUrl: "",
                featured: Boolean(item.featured),
                content: item.content || "",
                updatedAt: new Date().toISOString(),
              };

        loadDraftIntoEditor(loaded);
      } catch {
        setFeedback({
          kind: "error",
          text: "Não foi possível carregar o item para edição.",
        });
      }
    },
    [loadDraftIntoEditor]
  );

  // Initial load: merge server drafts + local drafts, then open requested edit or latest draft
  useEffect(() => {
    let cancelled = false;

    async function init() {
      const localList = readLocalDrafts();
      let serverList: DraftDocument[] = [];
      try {
        const res = await fetch("/api/drafts");
        if (res.ok) {
          const data = await res.json();
          serverList = Array.isArray(data.drafts) ? data.drafts : [];
        }
      } catch {
        // fallback to local drafts
      }

      // Merge by id, keeping most recently updated
      const mergedMap = new Map<string, DraftDocument>();
      for (const item of [...localList, ...serverList]) {
        const existing = mergedMap.get(item.id);
        if (!existing || existing.updatedAt < item.updatedAt) {
          mergedMap.set(item.id, item);
        }
      }

      const merged = Array.from(mergedMap.values()).sort((a, b) =>
        a.updatedAt < b.updatedAt ? 1 : -1
      );

      if (cancelled) return;
      setDrafts(merged);
      writeLocalDrafts(merged);

      if (editSlugParam) {
        await loadPublishedItem(editTypeParam, editSlugParam, merged);
      } else if (newTypeParam === "project" || newTypeParam === "post") {
        setDoc(createBlankDraft(newTypeParam));
        setTagsInput("");
        setSaveStatus("idle");
        setLastSavedAt("");
      } else if (merged.length > 0) {
        loadDraftIntoEditor(merged[0]);
      }
    }

    init();
    return () => {
      cancelled = true;
      if (saveTimerRef.current) clearTimeout(saveTimerRef.current);
    };
  }, [editSlugParam, editTypeParam, newTypeParam, loadDraftIntoEditor, loadPublishedItem]);

  // Auto-grow textarea height smoothly
  useEffect(() => {
    const el = textareaRef.current;
    if (!el) return;
    el.style.height = "auto";
    el.style.height = `${Math.max(420, el.scrollHeight)}px`;
  }, [doc.content, viewMode]);

  const updateDoc = <K extends keyof DraftDocument>(
    key: K,
    value: DraftDocument[K]
  ) => {
    setDoc((prev) => {
      const next = { ...prev, [key]: value };
      scheduleAutoSave(next);
      return next;
    });
  };

  const handleTagsChange = (raw: string) => {
    setTagsInput(raw);
    const parsed = raw
      .split(",")
      .map((t) => t.trim())
      .filter(Boolean);
    updateDoc("tags", parsed);
  };

  const handleNewDraft = (type: ContentType = "post") => {
    if (saveTimerRef.current) clearTimeout(saveTimerRef.current);
    const fresh = createBlankDraft(type);
    setDoc(fresh);
    setTagsInput("");
    setSaveStatus("idle");
    setLastSavedAt("");
    setFeedback(null);
    setSidebarOpen(false);
    router.replace("/escrever");
  };

  const handleDeleteDraft = async (id: string) => {
    const nextList = drafts.filter((d) => d.id !== id);
    setDrafts(nextList);
    writeLocalDrafts(nextList);

    try {
      await fetch(`/api/drafts?id=${encodeURIComponent(id)}`, {
        method: "DELETE",
      });
    } catch {
      // ignore
    }

    if (doc.id === id) {
      if (nextList.length > 0) {
        loadDraftIntoEditor(nextList[0]);
      } else {
        handleNewDraft("post");
      }
    }
  };

  const insertMarkdown = (before: string, after = "", placeholder = "") => {
    const el = textareaRef.current;
    if (!el) return;
    const start = el.selectionStart;
    const end = el.selectionEnd;
    const selected = doc.content.slice(start, end) || placeholder;
    const nextContent =
      doc.content.slice(0, start) +
      before +
      selected +
      after +
      doc.content.slice(end);

    updateDoc("content", nextContent);

    requestAnimationFrame(() => {
      el.focus();
      const cursorStart = start + before.length;
      const cursorEnd = cursorStart + selected.length;
      el.setSelectionRange(cursorStart, cursorEnd);
    });
  };

  const handlePublish = async () => {
    setFeedback(null);
    if (!doc.title.trim()) {
      setFeedback({
        kind: "error",
        text: "Dê um título ao seu texto antes de publicar na base.",
      });
      return;
    }
    if (!doc.content.trim()) {
      setFeedback({
        kind: "error",
        text: "Escreva o conteúdo antes de publicar na base.",
      });
      return;
    }

    setPublishing(true);
    try {
      const res = await fetch("/api/publish", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(doc),
      });
      const data = await res.json();

      if (!res.ok) {
        setFeedback({
          kind: "error",
          text: data.error || "Não foi possível publicar na base.",
        });
        setPublishing(false);
        return;
      }

      // Remove published draft from local storage
      const remaining = drafts.filter((d) => d.id !== doc.id);
      setDrafts(remaining);
      writeLocalDrafts(remaining);

      setFeedback({
        kind: "success",
        text: doc.editingSlug
          ? "Alterações salvas na base! Abrindo página..."
          : "Publicado na base com sucesso! Abrindo página...",
      });

      router.push(data.url);
      router.refresh();
    } catch {
      setFeedback({
        kind: "error",
        text: "Erro de conexão ao salvar na base.",
      });
      setPublishing(false);
    }
  };

  const handleDownloadMarkdown = () => {
    const markdown = serializeToMarkdown(doc);
    const filename = `${doc.editingSlug || slugify(doc.title) || "rascunho"}.md`;
    const blob = new Blob([markdown], { type: "text/markdown;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = filename;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleCoverUpload = async (file: File | undefined) => {
    if (!file) return;
    setUploadingCover(true);
    setFeedback(null);
    try {
      const uploaded = await uploadImageFile(file, { maxDimension: 1600 });
      updateDoc("coverImage", uploaded.url);
      setFeedback({
        kind: "success",
        text: "Imagem de capa enviada com sucesso!",
      });
    } catch (err) {
      setFeedback({
        kind: "error",
        text: err instanceof Error ? err.message : "Falha ao enviar capa.",
      });
    } finally {
      setUploadingCover(false);
      if (coverInputRef.current) coverInputRef.current.value = "";
    }
  };

  const handleInlineImageUpload = async (file: File | undefined) => {
    if (!file) return;
    setUploadingInline(true);
    setFeedback(null);
    try {
      const uploaded = await uploadImageFile(file, { maxDimension: 1400 });
      const alt = file.name.replace(/\.[^.]+$/, "").replace(/[_-]+/g, " ") || "imagem";
      insertMarkdown(`\n![${alt}](${uploaded.url})\n`, "", "");
      setFeedback({
        kind: "success",
        text: "Imagem inserida no artigo!",
      });
    } catch (err) {
      setFeedback({
        kind: "error",
        text: err instanceof Error ? err.message : "Falha ao enviar imagem.",
      });
    } finally {
      setUploadingInline(false);
      if (inlineImageInputRef.current) inlineImageInputRef.current.value = "";
    }
  };

  const words = useMemo(() => countWords(doc.content), [doc.content]);
  const readingMinutes = Math.max(1, Math.ceil(words / 200));
  const targetSlug =
    doc.editingSlug || slugify(doc.title) || "seu-titulo-aqui";

  return (
    <div className="min-h-[calc(100vh-4rem)]">
      {/* Editor Sub-Header (Medium-style) */}
      <div className="sticky top-16 z-30 border-b border-[var(--border-subtle)] bg-[var(--bg-page)]/95 backdrop-blur-md">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-3 px-4 py-2.5 sm:px-6 lg:px-8">
          {/* Left: Drawer trigger + Draft auto-save status */}
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setSidebarOpen((v) => !v)}
              className="inline-flex items-center gap-1.5 rounded-full border border-[var(--border-subtle)] px-3 py-1.5 text-xs font-medium text-[var(--text-primary)] transition-colors hover:border-[var(--text-primary)] cursor-pointer"
            >
              <PanelLeft className="h-3.5 w-3.5" />
              <span>Rascunhos</span>
              {drafts.length > 0 && (
                <span className="rounded-full bg-[var(--bg-subtle)] px-1.5 py-0.2 font-mono text-[10px] text-[var(--text-secondary)]">
                  {drafts.length}
                </span>
              )}
            </button>

            <Link
              href="/admin"
              className="hidden items-center gap-1.5 rounded-full border border-[var(--border-subtle)] px-3 py-1.5 text-xs font-medium text-[var(--text-secondary)] transition-colors hover:border-[var(--text-primary)] hover:text-[var(--text-primary)] sm:inline-flex"
            >
              <LayoutDashboard className="h-3.5 w-3.5" />
              <span>Admin</span>
            </Link>

            <div className="flex items-center gap-1.5 text-xs text-[var(--text-secondary)]">
              {doc.editingSlug && (
                <span className="hidden rounded-full bg-amber-500/15 px-2 py-0.5 font-mono text-[10px] font-medium text-amber-700 dark:text-amber-300 sm:inline">
                  Editando publicado
                </span>
              )}
              {saveStatus === "saving" && (
                <span className="inline-flex items-center gap-1.5">
                  <Loader2 className="h-3 w-3 animate-spin" />
                  <span>Salvando rascunho...</span>
                </span>
              )}
              {saveStatus === "saved" && (
                <span className="inline-flex items-center gap-1 text-[var(--accent)]">
                  <Check className="h-3.5 w-3.5" />
                  <span>
                    Rascunho salvo{lastSavedAt ? ` · ${lastSavedAt}` : ""}
                  </span>
                </span>
              )}
              {saveStatus === "idle" && (
                <span className="hidden sm:inline">
                  Auto-save ativo a cada digitação
                </span>
              )}
            </div>
          </div>

          {/* Right: View switcher + Settings + Publish */}
          <div className="flex items-center gap-2">
            <div className="inline-flex rounded-full border border-[var(--border-subtle)] bg-[var(--bg-subtle)] p-0.5 text-xs">
              <button
                type="button"
                onClick={() => setViewMode("write")}
                className={`inline-flex items-center gap-1 rounded-full px-2.5 py-1 transition-colors cursor-pointer ${
                  viewMode === "write"
                    ? "bg-[var(--bg-page)] font-medium text-[var(--text-primary)] shadow-xs"
                    : "text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
                }`}
              >
                <FileEdit className="h-3.5 w-3.5" />
                <span className="hidden sm:inline">Escrever</span>
              </button>
              <button
                type="button"
                onClick={() => setViewMode("split")}
                className={`hidden items-center gap-1 rounded-full px-2.5 py-1 transition-colors lg:inline-flex cursor-pointer ${
                  viewMode === "split"
                    ? "bg-[var(--bg-page)] font-medium text-[var(--text-primary)] shadow-xs"
                    : "text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
                }`}
              >
                <Columns2 className="h-3.5 w-3.5" />
                <span>Dividido</span>
              </button>
              <button
                type="button"
                onClick={() => setViewMode("preview")}
                className={`inline-flex items-center gap-1 rounded-full px-2.5 py-1 transition-colors cursor-pointer ${
                  viewMode === "preview"
                    ? "bg-[var(--bg-page)] font-medium text-[var(--text-primary)] shadow-xs"
                    : "text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
                }`}
              >
                <Eye className="h-3.5 w-3.5" />
                <span className="hidden sm:inline">Prévia</span>
              </button>
            </div>

            <button
              type="button"
              onClick={() => setSettingsOpen((v) => !v)}
              title="Configurações do post (tags, tipo, capa)"
              className={`inline-flex h-8 w-8 items-center justify-center rounded-full border transition-colors cursor-pointer ${
                settingsOpen
                  ? "border-[var(--text-primary)] bg-[var(--text-primary)] text-[var(--bg-page)]"
                  : "border-[var(--border-subtle)] text-[var(--text-secondary)] hover:border-[var(--text-primary)] hover:text-[var(--text-primary)]"
              }`}
            >
              <Settings2 className="h-4 w-4" />
            </button>

            <button
              type="button"
              onClick={handlePublish}
              disabled={publishing}
              className="inline-flex items-center gap-1.5 rounded-full bg-[var(--accent)] px-4 py-1.5 text-xs font-medium text-white transition-colors hover:bg-[var(--accent-hover)] disabled:opacity-60 dark:text-zinc-950 cursor-pointer"
            >
              {publishing ? (
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
              ) : (
                <Send className="h-3.5 w-3.5" />
              )}
              <span>{doc.editingSlug ? "Atualizar na base" : "Publicar"}</span>
            </button>
          </div>
        </div>
      </div>

      {/* Feedback banner */}
      {feedback && (
        <div
          className={`border-b px-4 py-2.5 text-center text-xs font-medium ${
            feedback.kind === "error"
              ? "border-rose-500/30 bg-rose-500/10 text-rose-700 dark:text-rose-300"
              : "border-emerald-500/30 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300"
          }`}
        >
          {feedback.text}
        </div>
      )}

      {/* Collapsible Metadata / Settings Bar */}
      {settingsOpen && (
        <div className="border-b border-[var(--border-subtle)] bg-[var(--bg-subtle)]">
          <div className="mx-auto max-w-4xl space-y-4 px-4 py-5 sm:px-6">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-2">
                <span className="text-xs font-semibold text-[var(--text-primary)]">
                  Tipo de conteúdo:
                </span>
                <button
                  type="button"
                  disabled={Boolean(doc.editingSlug)}
                  onClick={() => updateDoc("type", "post")}
                  className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs transition-colors cursor-pointer disabled:opacity-60 ${
                    doc.type === "post"
                      ? "bg-[var(--text-primary)] text-[var(--bg-page)] font-medium"
                      : "border border-[var(--border-subtle)] bg-[var(--bg-page)] text-[var(--text-secondary)]"
                  }`}
                >
                  <FileText className="h-3.5 w-3.5" />
                  Artigo
                </button>
                <button
                  type="button"
                  disabled={Boolean(doc.editingSlug)}
                  onClick={() => updateDoc("type", "project")}
                  className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs transition-colors cursor-pointer disabled:opacity-60 ${
                    doc.type === "project"
                      ? "bg-[var(--text-primary)] text-[var(--bg-page)] font-medium"
                      : "border border-[var(--border-subtle)] bg-[var(--bg-page)] text-[var(--text-secondary)]"
                  }`}
                >
                  <FolderGit2 className="h-3.5 w-3.5" />
                  Projeto
                </button>
              </div>

              <button
                type="button"
                onClick={handleDownloadMarkdown}
                className="inline-flex items-center gap-1.5 rounded-full border border-[var(--border-subtle)] bg-[var(--bg-page)] px-3 py-1 text-xs text-[var(--text-secondary)] hover:text-[var(--text-primary)] cursor-pointer"
              >
                <Download className="h-3.5 w-3.5" />
                Baixar .md
              </button>
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <label className="mb-1 block text-xs font-medium text-[var(--text-secondary)]">
                  {doc.type === "project"
                    ? "Stack / Tecnologias (separadas por vírgula)"
                    : "Tags / Tópicos (separadas por vírgula)"}
                </label>
                <input
                  type="text"
                  value={tagsInput}
                  onChange={(e) => handleTagsChange(e.target.value)}
                  placeholder={
                    doc.type === "project"
                      ? "Next.js, TypeScript, PostgreSQL"
                      : "Next.js, Arquitetura, Frontend"
                  }
                  className="w-full rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-page)] px-3 py-2 text-xs text-[var(--text-primary)] focus:border-[var(--text-primary)] focus:outline-none"
                />
              </div>

              <div>
                <label className="mb-1 block text-xs font-medium text-[var(--text-secondary)]">
                  Cor da capa editorial
                </label>
                <div className="flex items-center gap-2 pt-1">
                  {ACCENTS.map((item) => (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => updateDoc("accent", item.id)}
                      className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-[11px] transition-colors cursor-pointer ${
                        doc.accent === item.id
                          ? "border-[var(--text-primary)] bg-[var(--bg-page)] font-medium text-[var(--text-primary)]"
                          : "border-[var(--border-subtle)] text-[var(--text-secondary)]"
                      }`}
                    >
                      <span className={`h-2.5 w-2.5 rounded-full ${item.dot}`} />
                      {item.label}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            {doc.type === "post" && (
              <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-page)] p-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <label className="block text-xs font-medium text-[var(--text-primary)]">
                    Capa do artigo (imagem)
                  </label>
                  <div className="flex items-center gap-2">
                    <input
                      ref={coverInputRef}
                      type="file"
                      accept="image/jpeg,image/png,image/webp,image/gif"
                      className="hidden"
                      onChange={(e) => handleCoverUpload(e.target.files?.[0])}
                    />
                    <button
                      type="button"
                      disabled={uploadingCover}
                      onClick={() => coverInputRef.current?.click()}
                      className="inline-flex items-center gap-1.5 rounded-full border border-[var(--border-subtle)] bg-[var(--bg-subtle)] px-3 py-1 text-[11px] font-medium text-[var(--text-primary)] transition-colors hover:border-[var(--text-primary)] disabled:opacity-60 cursor-pointer"
                    >
                      {uploadingCover ? (
                        <Loader2 className="h-3 w-3 animate-spin" />
                      ) : (
                        <Upload className="h-3 w-3" />
                      )}
                      <span>{uploadingCover ? "Enviando..." : "Enviar imagem"}</span>
                    </button>
                    {doc.coverImage && (
                      <button
                        type="button"
                        onClick={() => updateDoc("coverImage", "")}
                        className="rounded-full px-2 py-1 text-[11px] text-rose-600 hover:bg-rose-500/10 dark:text-rose-400 cursor-pointer"
                      >
                        Remover capa
                      </button>
                    )}
                  </div>
                </div>

                <div className="mt-3 flex flex-col gap-3 sm:flex-row sm:items-center">
                  {doc.coverImage ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                      src={doc.coverImage}
                      alt="Prévia da capa"
                      className="h-20 w-36 shrink-0 rounded-lg border border-[var(--border-subtle)] object-cover bg-[var(--bg-subtle)]"
                    />
                  ) : (
                    <div className="flex h-20 w-36 shrink-0 items-center justify-center rounded-lg border border-dashed border-[var(--border-subtle)] bg-[var(--bg-subtle)] text-[10px] text-[var(--text-secondary)]">
                      Sem imagem
                    </div>
                  )}
                  <input
                    type="text"
                    value={doc.coverImage || ""}
                    onChange={(e) => updateDoc("coverImage", e.target.value)}
                    placeholder="Cole a URL da imagem ou clique em Enviar imagem..."
                    className="w-full rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-subtle)] px-3 py-2 text-xs text-[var(--text-primary)] focus:border-[var(--text-primary)] focus:bg-[var(--bg-page)] focus:outline-none"
                  />
                </div>
              </div>
            )}

            {doc.type === "project" && (
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                <div>
                  <label className="mb-1 block text-xs font-medium text-[var(--text-secondary)]">
                    Status do projeto
                  </label>
                  <select
                    value={doc.status}
                    onChange={(e) => updateDoc("status", e.target.value)}
                    className="w-full rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-page)] px-3 py-2 text-xs text-[var(--text-primary)] focus:border-[var(--text-primary)] focus:outline-none"
                  >
                    <option value="Em produção">Em produção</option>
                    <option value="Open Source">Open Source</option>
                    <option value="Em andamento">Em andamento</option>
                    <option value="Experimento">Experimento</option>
                  </select>
                </div>
                <div>
                  <label className="mb-1 block text-xs font-medium text-[var(--text-secondary)]">
                    URL do Repositório (GitHub)
                  </label>
                  <input
                    type="url"
                    value={doc.repoUrl}
                    onChange={(e) => updateDoc("repoUrl", e.target.value)}
                    placeholder="https://github.com/tumusx/..."
                    className="w-full rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-page)] px-3 py-2 text-xs text-[var(--text-primary)] focus:border-[var(--text-primary)] focus:outline-none"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-medium text-[var(--text-secondary)]">
                    URL da Demo (opcional)
                  </label>
                  <input
                    type="url"
                    value={doc.demoUrl}
                    onChange={(e) => updateDoc("demoUrl", e.target.value)}
                    placeholder="https://..."
                    className="w-full rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-page)] px-3 py-2 text-xs text-[var(--text-primary)] focus:border-[var(--text-primary)] focus:outline-none"
                  />
                </div>
              </div>
            )}

            <div className="flex flex-wrap items-center justify-between gap-3 pt-1 text-xs text-[var(--text-secondary)]">
              <label className="inline-flex items-center gap-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={doc.featured}
                  onChange={(e) => updateDoc("featured", e.target.checked)}
                  className="accent-[var(--accent)]"
                />
                <span>Marcar como destaque na página inicial</span>
              </label>

              <span className="font-mono text-[11px]">
                Arquivo:{" "}
                <span className="text-[var(--text-primary)]">
                  content/{doc.type === "project" ? "projects" : "posts"}/
                  {targetSlug}.md
                </span>
              </span>
            </div>
          </div>
        </div>
      )}

      {/* Slide-over Drawer: Drafts + Published Articles/Projects to Edit */}
      {sidebarOpen && (
        <div className="fixed inset-0 z-50 flex">
          <div
            className="fixed inset-0 bg-black/40 backdrop-blur-[1px]"
            onClick={() => setSidebarOpen(false)}
          />
          <aside className="relative z-10 flex h-full w-full max-w-sm flex-col border-r border-[var(--border-subtle)] bg-[var(--bg-page)] shadow-2xl">
            <div className="flex items-center justify-between border-b border-[var(--border-subtle)] px-5 py-4">
              <h2 className="font-serif text-lg font-semibold text-[var(--text-primary)]">
                Seus textos
              </h2>
              <button
                type="button"
                onClick={() => setSidebarOpen(false)}
                aria-label="Fechar painel"
                className="rounded-full p-1 text-[var(--text-secondary)] hover:text-[var(--text-primary)] cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="flex gap-2 border-b border-[var(--border-subtle)] px-5 py-3">
              <button
                type="button"
                onClick={() => handleNewDraft("post")}
                className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-lg bg-[var(--text-primary)] px-3 py-2 text-xs font-medium text-[var(--bg-page)] cursor-pointer"
              >
                <Plus className="h-3.5 w-3.5" />
                Novo artigo
              </button>
              <button
                type="button"
                onClick={() => handleNewDraft("project")}
                className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-lg border border-[var(--border-subtle)] px-3 py-2 text-xs font-medium text-[var(--text-primary)] hover:border-[var(--text-primary)] cursor-pointer"
              >
                <Plus className="h-3.5 w-3.5" />
                Novo projeto
              </button>
            </div>

            <div className="flex-1 space-y-6 overflow-y-auto px-5 py-4">
              {/* Saved Drafts */}
              <section>
                <h3 className="mb-2.5 font-mono text-[11px] uppercase tracking-wider text-[var(--text-secondary)]">
                  Rascunhos salvos ({drafts.length})
                </h3>
                {drafts.length === 0 ? (
                  <p className="text-xs text-[var(--text-secondary)]">
                    Nenhum rascunho ainda. Comece a digitar e ele aparece aqui
                    automaticamente.
                  </p>
                ) : (
                  <div className="space-y-2">
                    {drafts.map((item) => {
                      const active = item.id === doc.id;
                      return (
                        <div
                          key={item.id}
                          className={`group flex items-start justify-between gap-2 rounded-lg border p-3 transition-colors ${
                            active
                              ? "border-[var(--accent)] bg-[var(--bg-subtle)]"
                              : "border-[var(--border-subtle)] hover:border-[var(--text-primary)]/40"
                          }`}
                        >
                          <button
                            type="button"
                            onClick={() => {
                              loadDraftIntoEditor(item);
                              setSidebarOpen(false);
                            }}
                            className="min-w-0 flex-1 text-left cursor-pointer"
                          >
                            <div className="flex items-center gap-1.5">
                              <span className="font-mono text-[10px] uppercase text-[var(--accent)]">
                                {item.editingSlug
                                  ? "Edição"
                                  : item.type === "project"
                                    ? "Projeto"
                                    : "Artigo"}
                              </span>
                              <span className="text-[10px] text-[var(--text-secondary)]">
                                · {formatTimeShort(item.updatedAt)}
                              </span>
                            </div>
                            <p className="mt-1 truncate text-xs font-medium text-[var(--text-primary)]">
                              {item.title || "Sem título"}
                            </p>
                          </button>

                          <button
                            type="button"
                            onClick={() => handleDeleteDraft(item.id)}
                            aria-label="Apagar rascunho"
                            className="rounded p-1 text-[var(--text-secondary)] opacity-60 transition-opacity hover:text-rose-500 group-hover:opacity-100 cursor-pointer"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      );
                    })}
                  </div>
                )}
              </section>

              {/* Published Articles to Edit */}
              <section>
                <h3 className="mb-2.5 font-mono text-[11px] uppercase tracking-wider text-[var(--text-secondary)]">
                  Artigos publicados ({publishedPosts.length})
                </h3>
                <div className="space-y-1.5">
                  {publishedPosts.map((post) => (
                    <button
                      key={post.slug}
                      type="button"
                      onClick={() => {
                        loadPublishedItem("post", post.slug, drafts);
                        setSidebarOpen(false);
                      }}
                      className="flex w-full items-center justify-between gap-2 rounded-lg px-2.5 py-2 text-left text-xs transition-colors hover:bg-[var(--bg-subtle)] cursor-pointer"
                    >
                      <span className="truncate text-[var(--text-primary)]">
                        {post.title}
                      </span>
                      <FileEdit className="h-3.5 w-3.5 shrink-0 text-[var(--text-secondary)]" />
                    </button>
                  ))}
                </div>
              </section>

              {/* Published Projects to Edit */}
              <section>
                <h3 className="mb-2.5 font-mono text-[11px] uppercase tracking-wider text-[var(--text-secondary)]">
                  Projetos publicados ({publishedProjects.length})
                </h3>
                <div className="space-y-1.5">
                  {publishedProjects.map((project) => (
                    <button
                      key={project.slug}
                      type="button"
                      onClick={() => {
                        loadPublishedItem("project", project.slug, drafts);
                        setSidebarOpen(false);
                      }}
                      className="flex w-full items-center justify-between gap-2 rounded-lg px-2.5 py-2 text-left text-xs transition-colors hover:bg-[var(--bg-subtle)] cursor-pointer"
                    >
                      <span className="truncate text-[var(--text-primary)]">
                        {project.title}
                      </span>
                      <FileEdit className="h-3.5 w-3.5 shrink-0 text-[var(--text-secondary)]" />
                    </button>
                  ))}
                </div>
              </section>
            </div>
          </aside>
        </div>
      )}

      {/* Main Writing / Preview Canvas */}
      <div
        className={`mx-auto px-4 py-8 sm:px-6 lg:px-8 ${
          viewMode === "split" ? "max-w-6xl" : "max-w-3xl"
        }`}
      >
        <div
          className={
            viewMode === "split"
              ? "grid grid-cols-1 gap-10 lg:grid-cols-2"
              : "block"
          }
        >
          {/* Editor Pane */}
          {viewMode !== "preview" && (
            <div className="space-y-4">
              {/* Quick type pill + word stats */}
              <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-[var(--text-secondary)]">
                <div className="flex items-center gap-2">
                  <span className="rounded-full bg-[var(--bg-subtle)] px-2.5 py-0.5 font-mono text-[11px] text-[var(--text-primary)]">
                    {doc.type === "project" ? "Projeto" : "Artigo"}
                  </span>
                  {doc.tags.length > 0 && (
                    <span className="truncate text-[11px]">
                      {doc.tags.join(" · ")}
                    </span>
                  )}
                </div>
                <span className="font-mono text-[11px]">
                  {words} palavras · {readingMinutes} min de leitura
                </span>
              </div>

              {/* Borderless Medium Title */}
              <input
                type="text"
                value={doc.title}
                onChange={(e) => updateDoc("title", e.target.value)}
                placeholder="Título"
                className="w-full bg-transparent font-serif text-3xl font-medium tracking-tight text-[var(--text-primary)] placeholder:text-[var(--text-secondary)]/45 focus:outline-none sm:text-4xl"
              />

              {/* Borderless Subtitle */}
              <input
                type="text"
                value={doc.subtitle}
                onChange={(e) => updateDoc("subtitle", e.target.value)}
                placeholder={
                  doc.type === "project"
                    ? "Resumo curto do projeto..."
                    : "Subtítulo ou resumo do artigo..."
                }
                className="w-full bg-transparent font-serif text-xl text-[var(--text-secondary)] placeholder:text-[var(--text-secondary)]/45 focus:outline-none"
              />

              {/* Subtle Formatting Toolbar */}
              <div className="flex flex-wrap items-center gap-1 border-y border-[var(--border-subtle)] py-2 text-[var(--text-secondary)]">
                <button
                  type="button"
                  onClick={() => insertMarkdown("\n## ", "\n", "Subtítulo")}
                  title="Título H2"
                  className="rounded-md p-1.5 hover:bg-[var(--bg-subtle)] hover:text-[var(--text-primary)] cursor-pointer"
                >
                  <Heading2 className="h-4 w-4" />
                </button>
                <button
                  type="button"
                  onClick={() => insertMarkdown("\n### ", "\n", "Seção")}
                  title="Título H3"
                  className="rounded-md p-1.5 hover:bg-[var(--bg-subtle)] hover:text-[var(--text-primary)] cursor-pointer"
                >
                  <Heading3 className="h-4 w-4" />
                </button>
                <span className="mx-1 h-4 w-px bg-[var(--border-subtle)]" />
                <button
                  type="button"
                  onClick={() => insertMarkdown("**", "**", "texto em negrito")}
                  title="Negrito"
                  className="rounded-md p-1.5 hover:bg-[var(--bg-subtle)] hover:text-[var(--text-primary)] cursor-pointer"
                >
                  <Bold className="h-4 w-4" />
                </button>
                <button
                  type="button"
                  onClick={() => insertMarkdown("*", "*", "texto em itálico")}
                  title="Itálico"
                  className="rounded-md p-1.5 hover:bg-[var(--bg-subtle)] hover:text-[var(--text-primary)] cursor-pointer"
                >
                  <Italic className="h-4 w-4" />
                </button>
                <button
                  type="button"
                  onClick={() => insertMarkdown("\n> ", "\n", "Citação marcante")}
                  title="Citação"
                  className="rounded-md p-1.5 hover:bg-[var(--bg-subtle)] hover:text-[var(--text-primary)] cursor-pointer"
                >
                  <Quote className="h-4 w-4" />
                </button>
                <button
                  type="button"
                  onClick={() => insertMarkdown("\n- ", "", "Item da lista")}
                  title="Lista"
                  className="rounded-md p-1.5 hover:bg-[var(--bg-subtle)] hover:text-[var(--text-primary)] cursor-pointer"
                >
                  <List className="h-4 w-4" />
                </button>
                <button
                  type="button"
                  onClick={() =>
                    insertMarkdown("\n```ts\n", "\n```\n", "// seu código aqui")
                  }
                  title="Bloco de código"
                  className="rounded-md p-1.5 hover:bg-[var(--bg-subtle)] hover:text-[var(--text-primary)] cursor-pointer"
                >
                  <Code2 className="h-4 w-4" />
                </button>
                <button
                  type="button"
                  onClick={() => insertMarkdown("[", "](https://)", "texto do link")}
                  title="Link"
                  className="rounded-md p-1.5 hover:bg-[var(--bg-subtle)] hover:text-[var(--text-primary)] cursor-pointer"
                >
                  <Link2 className="h-4 w-4" />
                </button>
                <span className="mx-1 h-4 w-px bg-[var(--border-subtle)]" />
                <input
                  ref={inlineImageInputRef}
                  type="file"
                  accept="image/jpeg,image/png,image/webp,image/gif"
                  className="hidden"
                  onChange={(e) => handleInlineImageUpload(e.target.files?.[0])}
                />
                <button
                  type="button"
                  disabled={uploadingInline}
                  onClick={() => inlineImageInputRef.current?.click()}
                  title="Enviar e inserir imagem no artigo"
                  className="inline-flex items-center gap-1.5 rounded-md px-2 py-1.5 text-xs hover:bg-[var(--bg-subtle)] hover:text-[var(--text-primary)] disabled:opacity-60 cursor-pointer"
                >
                  {uploadingInline ? (
                    <Loader2 className="h-4 w-4 animate-spin" />
                  ) : (
                    <ImagePlus className="h-4 w-4" />
                  )}
                  <span className="hidden sm:inline">
                    {uploadingInline ? "Enviando..." : "Imagem"}
                  </span>
                </button>
              </div>

              {/* Distraction-Free Serif Writing Area */}
              <textarea
                ref={textareaRef}
                value={doc.content}
                onChange={(e) => updateDoc("content", e.target.value)}
                placeholder="Conte sua história... (suporta Markdown completo — cada digitação salva automaticamente como rascunho)"
                className="min-h-[420px] w-full resize-none bg-transparent font-serif text-[19px] leading-[1.82] text-[var(--text-primary)] placeholder:text-[var(--text-secondary)]/45 focus:outline-none"
              />
            </div>
          )}

          {/* Live Editorial Preview Pane */}
          {viewMode !== "write" && (
            <div
              className={
                viewMode === "split"
                  ? "border-t border-[var(--border-subtle)] pt-8 lg:border-t-0 lg:border-l lg:pt-0 lg:pl-10"
                  : ""
              }
            >
              <p className="mb-4 font-mono text-[11px] uppercase tracking-widest text-[var(--accent)]">
                Pré-visualização editorial
              </p>
              <h1 className="font-serif text-3xl font-semibold tracking-tight text-[var(--text-primary)] sm:text-4xl">
                {doc.title || "Seu título aparece aqui"}
              </h1>
              {doc.subtitle && (
                <p className="mt-3 font-serif text-xl leading-relaxed text-[var(--text-secondary)]">
                  {doc.subtitle}
                </p>
              )}
              {doc.tags.length > 0 && (
                <div className="mt-4 flex flex-wrap gap-2">
                  {doc.tags.map((tag) => (
                    <span
                      key={tag}
                      className="rounded-full bg-[var(--bg-subtle)] px-2.5 py-1 text-xs text-[var(--text-secondary)]"
                    >
                      {tag}
                    </span>
                  ))}
                </div>
              )}
              <div className="mt-8 border-t border-[var(--border-subtle)] pt-8">
                {doc.content.trim() ? (
                  <MarkdownRenderer content={doc.content} />
                ) : (
                  <p className="font-serif text-lg italic text-[var(--text-secondary)]">
                    Comece a escrever para ver a prévia em tempo real...
                  </p>
                )}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
