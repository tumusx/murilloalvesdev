"use client";

import { useRef, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import {
  ArrowDown,
  ArrowUp,
  Briefcase,
  Check,
  Clock,
  Copy,
  ExternalLink,
  FileEdit,
  FileText,
  FolderGit2,
  Image as ImageIcon,
  Loader2,
  Plus,
  Save,
  Star,
  Trash2,
  Upload,
  User,
} from "lucide-react";
import type { PostMeta, ProjectMeta } from "@/lib/content";
import type { MediaItemMeta } from "@/lib/profile";
import type {
  EducationItem,
  ExperienceItem,
  ExpertiseGroup,
  SiteProfile,
} from "@/lib/site";
import { uploadImageFile } from "@/lib/image-upload";
import { AuthorAvatar } from "@/components/AuthorAvatar";
import { CoverArtwork } from "@/components/CoverArtwork";

export interface AdminDraftMeta {
  id: string;
  type: "post" | "project";
  editingSlug?: string;
  title: string;
  updatedAt: string;
}

type AdminTab = "posts" | "projects" | "profile" | "career" | "media";

interface AdminDashboardProps {
  initialPosts: (PostMeta & { formattedDate: string })[];
  initialProjects: (ProjectMeta & { formattedDate: string })[];
  initialDrafts: AdminDraftMeta[];
  initialProfile: SiteProfile;
  initialMedia: MediaItemMeta[];
}

const VALID_TABS: AdminTab[] = ["posts", "projects", "profile", "career", "media"];

function formatDateTimeShort(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return iso;
  return new Intl.DateTimeFormat("pt-BR", {
    day: "2-digit",
    month: "short",
    hour: "2-digit",
    minute: "2-digit",
  }).format(date);
}

function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  const kb = bytes / 1024;
  if (kb < 1024) return `${kb.toFixed(1)} KB`;
  return `${(kb / 1024).toFixed(2)} MB`;
}

export function AdminDashboard({
  initialPosts,
  initialProjects,
  initialDrafts,
  initialProfile,
  initialMedia,
}: AdminDashboardProps) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const paramTab = searchParams.get("tab") as AdminTab | null;
  const initialTab: AdminTab =
    paramTab && VALID_TABS.includes(paramTab) ? paramTab : "posts";

  const [activeTab, setActiveTab] = useState<AdminTab>(initialTab);
  const [posts, setPosts] = useState(initialPosts);
  const [projects, setProjects] = useState(initialProjects);
  const [drafts, setDrafts] = useState(initialDrafts);
  const [profile, setProfile] = useState<SiteProfile>(initialProfile);
  const [mediaItems, setMediaItems] = useState(initialMedia);

  const [savingProfile, setSavingProfile] = useState(false);
  const [uploadingAvatar, setUploadingAvatar] = useState(false);
  const [uploadingMedia, setUploadingMedia] = useState(false);
  const [busyKey, setBusyKey] = useState<string | null>(null);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<{
    kind: "success" | "error";
    text: string;
  } | null>(null);

  const avatarInputRef = useRef<HTMLInputElement | null>(null);
  const mediaInputRef = useRef<HTMLInputElement | null>(null);

  const showToast = (kind: "success" | "error", text: string) => {
    setFeedback({ kind, text });
    setTimeout(() => {
      setFeedback((curr) => (curr?.text === text ? null : curr));
    }, 4000);
  };

  const selectTab = (tab: AdminTab) => {
    setActiveTab(tab);
    router.replace(`/admin?tab=${tab}`, { scroll: false });
  };

  // --- Posts & Projects Actions ---
  const handleToggleFeatured = async (
    type: "post" | "project",
    slug: string,
    nextValue: boolean
  ) => {
    setBusyKey(`feat-${type}-${slug}`);
    try {
      const res = await fetch("/api/content", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ type, slug, featured: nextValue }),
      });
      if (!res.ok) throw new Error("Falha ao atualizar destaque.");

      if (type === "post") {
        setPosts((prev) =>
          prev.map((p) => (p.slug === slug ? { ...p, featured: nextValue } : p))
        );
      } else {
        setProjects((prev) =>
          prev.map((p) => (p.slug === slug ? { ...p, featured: nextValue } : p))
        );
      }
      showToast(
        "success",
        nextValue ? "Marcado como destaque!" : "Removido dos destaques."
      );
      router.refresh();
    } catch {
      showToast("error", "Não foi possível atualizar o destaque.");
    } finally {
      setBusyKey(null);
    }
  };

  const handleDeleteContent = async (
    type: "post" | "project",
    slug: string,
    title: string
  ) => {
    const label = type === "post" ? "artigo" : "projeto";
    if (!window.confirm(`Tem certeza que deseja excluir o ${label} "${title}"?`)) {
      return;
    }

    setBusyKey(`del-${type}-${slug}`);
    try {
      const res = await fetch(
        `/api/content?type=${type}&slug=${encodeURIComponent(slug)}`,
        { method: "DELETE" }
      );
      if (!res.ok) throw new Error("Erro ao excluir");

      if (type === "post") {
        setPosts((prev) => prev.filter((p) => p.slug !== slug));
      } else {
        setProjects((prev) => prev.filter((p) => p.slug !== slug));
      }
      showToast("success", `${type === "post" ? "Artigo" : "Projeto"} excluído.`);
      router.refresh();
    } catch {
      showToast("error", `Não foi possível excluir o ${label}.`);
    } finally {
      setBusyKey(null);
    }
  };

  const handleDeleteDraft = async (id: string) => {
    if (!window.confirm("Apagar este rascunho permanentemente?")) return;
    setBusyKey(`draft-${id}`);
    try {
      const res = await fetch(`/api/drafts?id=${encodeURIComponent(id)}`, {
        method: "DELETE",
      });
      if (!res.ok) throw new Error("Erro ao excluir rascunho");
      setDrafts((prev) => prev.filter((d) => d.id !== id));
      showToast("success", "Rascunho apagado.");
    } catch {
      showToast("error", "Não foi possível apagar o rascunho.");
    } finally {
      setBusyKey(null);
    }
  };

  // --- Profile Save ---
  const saveProfileToServer = async (nextProfile: SiteProfile) => {
    setSavingProfile(true);
    try {
      const res = await fetch("/api/profile", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ profile: nextProfile }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        throw new Error(data.error || "Erro ao salvar perfil.");
      }
      if (data.profile) {
        setProfile(data.profile as SiteProfile);
      }
      showToast("success", "Alterações salvas e publicadas no site!");
      router.refresh();
    } catch (err) {
      showToast(
        "error",
        err instanceof Error ? err.message : "Erro ao salvar alterações."
      );
    } finally {
      setSavingProfile(false);
    }
  };

  const handleAvatarUpload = async (file: File | undefined) => {
    if (!file) return;
    setUploadingAvatar(true);
    try {
      const uploaded = await uploadImageFile(file, { maxDimension: 512 });
      setMediaItems((prev) => [uploaded, ...prev]);
      const updatedProfile: SiteProfile = {
        ...profile,
        avatarUrl: uploaded.url,
      };
      setProfile(updatedProfile);
      await saveProfileToServer(updatedProfile);
    } catch (err) {
      showToast(
        "error",
        err instanceof Error ? err.message : "Erro ao enviar foto de perfil."
      );
    } finally {
      setUploadingAvatar(false);
      if (avatarInputRef.current) avatarInputRef.current.value = "";
    }
  };

  // --- Media Library Actions ---
  const handleMediaUpload = async (files: FileList | null) => {
    if (!files || files.length === 0) return;
    setUploadingMedia(true);
    try {
      const uploadedList: MediaItemMeta[] = [];
      for (const file of Array.from(files)) {
        const item = await uploadImageFile(file, { maxDimension: 1400 });
        uploadedList.push(item);
      }
      setMediaItems((prev) => [...uploadedList, ...prev]);
      showToast(
        "success",
        uploadedList.length === 1
          ? "Foto enviada com sucesso!"
          : `${uploadedList.length} fotos enviadas com sucesso!`
      );
    } catch (err) {
      showToast(
        "error",
        err instanceof Error ? err.message : "Erro ao enviar imagem."
      );
    } finally {
      setUploadingMedia(false);
      if (mediaInputRef.current) mediaInputRef.current.value = "";
    }
  };

  const handleDeleteMedia = async (item: MediaItemMeta) => {
    if (!window.confirm(`Excluir a imagem "${item.filename}"?`)) return;
    setBusyKey(`media-${item.id}`);
    try {
      const res = await fetch(`/api/media/${encodeURIComponent(item.id)}`, {
        method: "DELETE",
      });
      if (!res.ok) throw new Error("Erro ao excluir");
      setMediaItems((prev) => prev.filter((m) => m.id !== item.id));
      showToast("success", "Imagem removida da biblioteca.");
    } catch {
      showToast("error", "Não foi possível excluir a imagem.");
    } finally {
      setBusyKey(null);
    }
  };

  const handleUseAsAvatar = async (url: string) => {
    const updated = { ...profile, avatarUrl: url };
    setProfile(updated);
    await saveProfileToServer(updated);
  };

  const copyText = async (key: string, text: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedId(key);
      setTimeout(() => setCopiedId((c) => (c === key ? null : c)), 1800);
    } catch {
      showToast("error", "Não foi possível copiar para a área de transferência.");
    }
  };

  // --- Profile Field Helpers ---
  const updateProfileField = <K extends keyof SiteProfile>(
    key: K,
    value: SiteProfile[K]
  ) => {
    setProfile((prev) => ({ ...prev, [key]: value }));
  };

  const updateLinkField = (
    key: keyof SiteProfile["links"],
    value: string
  ) => {
    setProfile((prev) => ({
      ...prev,
      links: { ...prev.links, [key]: value },
    }));
  };

  // --- Expertise Helpers ---
  const updateExpertise = (
    index: number,
    patch: Partial<ExpertiseGroup>
  ) => {
    setProfile((prev) => {
      const next = [...prev.expertise];
      next[index] = { ...next[index], ...patch };
      return { ...prev, expertise: next };
    });
  };

  const moveItem = <T,>(list: T[], index: number, delta: number): T[] => {
    const target = index + delta;
    if (target < 0 || target >= list.length) return list;
    const copy = [...list];
    const [removed] = copy.splice(index, 1);
    copy.splice(target, 0, removed);
    return copy;
  };

  // --- Experience Helpers ---
  const updateExperience = (
    index: number,
    patch: Partial<ExperienceItem>
  ) => {
    setProfile((prev) => {
      const next = [...prev.experience];
      next[index] = { ...next[index], ...patch };
      return { ...prev, experience: next };
    });
  };

  // --- Education Helpers ---
  const updateEducation = (
    index: number,
    patch: Partial<EducationItem>
  ) => {
    setProfile((prev) => {
      const next = [...prev.education];
      next[index] = { ...next[index], ...patch };
      return { ...prev, education: next };
    });
  };

  const tabs: { id: AdminTab; label: string; icon: typeof FileText; count?: number }[] = [
    { id: "posts", label: "Artigos", icon: FileText, count: posts.length },
    { id: "projects", label: "Projetos", icon: FolderGit2, count: projects.length },
    { id: "profile", label: "Perfil & Fotos", icon: User },
    { id: "career", label: "Carreira & Formação", icon: Briefcase },
    { id: "media", label: "Mídia", icon: ImageIcon, count: mediaItems.length },
  ];

  const inputClass =
    "w-full rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-page)] px-3 py-2 text-sm text-[var(--text-primary)] placeholder:text-[var(--text-secondary)]/50 focus:border-[var(--text-primary)] focus:outline-none";
  const labelClass =
    "mb-1 block text-xs font-medium text-[var(--text-secondary)]";

  return (
    <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6 lg:px-8">
      {/* Header */}
      <header className="flex flex-col justify-between gap-6 border-b border-[var(--border-subtle)] pb-8 sm:flex-row sm:items-end">
        <div>
          <p className="font-mono text-xs uppercase tracking-widest text-[var(--accent)]">
            Painel Admin · {profile.brand}
          </p>
          <h1 className="mt-2 font-serif text-3xl font-medium tracking-tight text-[var(--text-primary)] sm:text-4xl">
            Gerencie seu blog, projetos e perfil.
          </h1>
          <p className="mt-2 text-sm text-[var(--text-secondary)]">
            Edite qualquer artigo publicado, troque sua foto, atualize sua página Sobre e organize sua biblioteca de imagens.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <Link
            href="/escrever?new=project"
            className="inline-flex items-center gap-1.5 rounded-full border border-[var(--border-subtle)] px-4 py-2 text-xs font-medium text-[var(--text-primary)] transition-colors hover:border-[var(--text-primary)]"
          >
            <Plus className="h-3.5 w-3.5" />
            <span>Novo projeto</span>
          </Link>
          <Link
            href="/escrever"
            className="inline-flex items-center gap-1.5 rounded-full bg-[var(--accent)] px-4 py-2 text-xs font-medium text-white transition-colors hover:bg-[var(--accent-hover)] dark:text-zinc-950"
          >
            <Plus className="h-3.5 w-3.5" />
            <span>Escrever artigo</span>
          </Link>
        </div>
      </header>

      {/* Summary Metrics */}
      <div className="mt-6 grid grid-cols-2 gap-3 sm:grid-cols-4">
        <button
          type="button"
          onClick={() => selectTab("posts")}
          className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] p-4 text-left transition-colors hover:border-[var(--text-primary)]/40 cursor-pointer"
        >
          <p className="font-mono text-[11px] uppercase tracking-wider text-[var(--text-secondary)]">
            Artigos publicados
          </p>
          <p className="mt-1 font-serif text-3xl font-semibold text-[var(--text-primary)]">
            {posts.length}
          </p>
        </button>
        <button
          type="button"
          onClick={() => selectTab("posts")}
          className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] p-4 text-left transition-colors hover:border-[var(--text-primary)]/40 cursor-pointer"
        >
          <p className="font-mono text-[11px] uppercase tracking-wider text-[var(--text-secondary)]">
            Rascunhos salvos
          </p>
          <p className="mt-1 font-serif text-3xl font-semibold text-[var(--text-primary)]">
            {drafts.length}
          </p>
        </button>
        <button
          type="button"
          onClick={() => selectTab("projects")}
          className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] p-4 text-left transition-colors hover:border-[var(--text-primary)]/40 cursor-pointer"
        >
          <p className="font-mono text-[11px] uppercase tracking-wider text-[var(--text-secondary)]">
            Projetos
          </p>
          <p className="mt-1 font-serif text-3xl font-semibold text-[var(--text-primary)]">
            {projects.length}
          </p>
        </button>
        <button
          type="button"
          onClick={() => selectTab("media")}
          className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] p-4 text-left transition-colors hover:border-[var(--text-primary)]/40 cursor-pointer"
        >
          <p className="font-mono text-[11px] uppercase tracking-wider text-[var(--text-secondary)]">
            Fotos enviadas
          </p>
          <p className="mt-1 font-serif text-3xl font-semibold text-[var(--text-primary)]">
            {mediaItems.length}
          </p>
        </button>
      </div>

      {/* Feedback Banner */}
      {feedback && (
        <div
          className={`mt-5 flex items-center justify-between rounded-xl border px-4 py-3 text-xs font-medium ${
            feedback.kind === "success"
              ? "border-emerald-500/30 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300"
              : "border-rose-500/30 bg-rose-500/10 text-rose-700 dark:text-rose-300"
          }`}
        >
          <span>{feedback.text}</span>
          <button
            type="button"
            onClick={() => setFeedback(null)}
            className="text-current opacity-70 hover:opacity-100 cursor-pointer"
          >
            Fechar
          </button>
        </div>
      )}

      {/* Navigation Tabs */}
      <nav
        className="no-scrollbar mt-8 flex items-center gap-6 overflow-x-auto border-b border-[var(--border-subtle)] text-sm"
        aria-label="Seções do painel"
      >
        {tabs.map((tab) => {
          const Icon = tab.icon;
          const active = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => selectTab(tab.id)}
              className={`relative inline-flex shrink-0 items-center gap-2 pb-3.5 transition-colors cursor-pointer ${
                active
                  ? "font-medium text-[var(--text-primary)]"
                  : "text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
              }`}
            >
              <Icon className="h-4 w-4" />
              <span>{tab.label}</span>
              {typeof tab.count === "number" && (
                <span className="rounded-full bg-[var(--bg-subtle)] px-1.5 py-0.5 font-mono text-[10px] text-[var(--text-secondary)]">
                  {tab.count}
                </span>
              )}
              {active && (
                <span className="absolute right-0 bottom-0 left-0 h-[2px] bg-[var(--accent)]" />
              )}
            </button>
          );
        })}
      </nav>

      {/* TAB 1: ARTIGOS & RASCUNHOS */}
      {activeTab === "posts" && (
        <div className="mt-8 space-y-10">
          <section>
            <div className="mb-4 flex items-center justify-between">
              <h2 className="text-sm font-semibold uppercase tracking-wider text-[var(--text-secondary)]">
                Artigos publicados ({posts.length})
              </h2>
              <Link
                href="/escrever"
                className="text-xs font-medium text-[var(--accent)] hover:underline"
              >
                + Novo artigo
              </Link>
            </div>

            {posts.length === 0 ? (
              <div className="rounded-2xl border border-dashed border-[var(--border-subtle)] p-10 text-center">
                <p className="font-serif text-xl text-[var(--text-primary)]">
                  Nenhum artigo publicado ainda
                </p>
                <Link
                  href="/escrever"
                  className="mt-4 inline-flex items-center gap-1.5 rounded-full bg-[var(--accent)] px-4 py-2 text-xs font-medium text-white dark:text-zinc-950"
                >
                  <Plus className="h-3.5 w-3.5" />
                  Escrever primeiro artigo
                </Link>
              </div>
            ) : (
              <div className="divide-y divide-[var(--border-subtle)] rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)]">
                {posts.map((post) => (
                  <div
                    key={post.slug}
                    className="flex flex-col gap-4 p-4 sm:flex-row sm:items-center sm:p-5"
                  >
                    <Link
                      href={`/posts/${post.slug}`}
                      className="hidden sm:block shrink-0"
                    >
                      {post.coverImage ? (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img
                          src={post.coverImage}
                          alt={post.title}
                          className="h-16 w-24 rounded-lg border border-[var(--border-subtle)] object-cover bg-[var(--bg-subtle)]"
                        />
                      ) : (
                        <div className="w-24 overflow-hidden rounded-lg">
                          <CoverArtwork
                            accent={post.coverAccent}
                            label={post.tags[0] || "Artigo"}
                            compact
                          />
                        </div>
                      )}
                    </Link>

                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-2 text-[11px] text-[var(--text-secondary)]">
                        <time dateTime={post.date}>{post.formattedDate}</time>
                        <span>·</span>
                        <span className="inline-flex items-center gap-1">
                          <Clock className="h-3 w-3" />
                          {post.readingTimeMinutes} min
                        </span>
                        {post.source && (
                          <>
                            <span>·</span>
                            <span className="rounded-full bg-[var(--bg-subtle)] px-2 py-0.5 font-mono text-[10px]">
                              {post.source}
                            </span>
                          </>
                        )}
                        {post.featured && (
                          <span className="rounded-full bg-amber-500/15 px-2 py-0.5 font-mono text-[10px] font-medium text-amber-700 dark:text-amber-300">
                            Destaque
                          </span>
                        )}
                      </div>
                      <h3 className="mt-1 truncate font-sans text-sm font-semibold text-[var(--text-primary)]">
                        {post.title}
                      </h3>
                      <div className="mt-1.5 flex flex-wrap gap-1.5">
                        {post.tags.slice(0, 3).map((tag) => (
                          <span
                            key={tag}
                            className="rounded-full bg-[var(--bg-subtle)] px-2 py-0.5 text-[10px] text-[var(--text-secondary)]"
                          >
                            {tag}
                          </span>
                        ))}
                      </div>
                    </div>

                    <div className="flex shrink-0 flex-wrap items-center gap-2">
                      <button
                        type="button"
                        disabled={busyKey === `feat-post-${post.slug}`}
                        onClick={() =>
                          handleToggleFeatured("post", post.slug, !post.featured)
                        }
                        title={
                          post.featured
                            ? "Remover dos destaques"
                            : "Destacar na Home"
                        }
                        className={`inline-flex h-8 w-8 items-center justify-center rounded-full border transition-colors cursor-pointer disabled:opacity-50 ${
                          post.featured
                            ? "border-amber-500/40 bg-amber-500/10 text-amber-600 dark:text-amber-300"
                            : "border-[var(--border-subtle)] text-[var(--text-secondary)] hover:border-[var(--text-primary)] hover:text-[var(--text-primary)]"
                        }`}
                      >
                        <Star
                          className={`h-3.5 w-3.5 ${
                            post.featured ? "fill-current" : ""
                          }`}
                        />
                      </button>

                      <Link
                        href={`/escrever?edit=${encodeURIComponent(post.slug)}&type=post`}
                        className="inline-flex items-center gap-1.5 rounded-full border border-[var(--border-subtle)] px-3 py-1.5 text-xs font-medium text-[var(--text-primary)] transition-colors hover:border-[var(--text-primary)]"
                      >
                        <FileEdit className="h-3.5 w-3.5" />
                        <span>Editar</span>
                      </Link>

                      <Link
                        href={`/posts/${post.slug}`}
                        title="Abrir página publicada"
                        className="inline-flex h-8 w-8 items-center justify-center rounded-full border border-[var(--border-subtle)] text-[var(--text-secondary)] transition-colors hover:border-[var(--text-primary)] hover:text-[var(--text-primary)]"
                      >
                        <ExternalLink className="h-3.5 w-3.5" />
                      </Link>

                      <button
                        type="button"
                        disabled={busyKey === `del-post-${post.slug}`}
                        onClick={() =>
                          handleDeleteContent("post", post.slug, post.title)
                        }
                        title="Excluir artigo"
                        className="inline-flex h-8 w-8 items-center justify-center rounded-full border border-[var(--border-subtle)] text-[var(--text-secondary)] transition-colors hover:border-rose-500/50 hover:text-rose-600 dark:hover:text-rose-400 cursor-pointer disabled:opacity-50"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </section>

          {/* Drafts */}
          <section>
            <h2 className="mb-4 text-sm font-semibold uppercase tracking-wider text-[var(--text-secondary)]">
              Rascunhos salvos ({drafts.length})
            </h2>
            {drafts.length === 0 ? (
              <p className="rounded-xl border border-dashed border-[var(--border-subtle)] p-6 text-center text-xs text-[var(--text-secondary)]">
                Nenhum rascunho em andamento.
              </p>
            ) : (
              <div className="divide-y divide-[var(--border-subtle)] rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)]">
                {drafts.map((draft) => (
                  <div
                    key={draft.id}
                    className="flex flex-col gap-3 p-4 sm:flex-row sm:items-center sm:justify-between"
                  >
                    <div className="min-w-0">
                      <div className="flex items-center gap-2 text-[11px] text-[var(--text-secondary)]">
                        <span className="font-mono uppercase text-[var(--accent)]">
                          {draft.editingSlug
                            ? "Edição em andamento"
                            : draft.type === "project"
                              ? "Projeto"
                              : "Artigo"}
                        </span>
                        <span>·</span>
                        <span>{formatDateTimeShort(draft.updatedAt)}</span>
                      </div>
                      <p className="mt-1 truncate text-sm font-medium text-[var(--text-primary)]">
                        {draft.title || "Sem título"}
                      </p>
                    </div>

                    <div className="flex items-center gap-2">
                      <Link
                        href={
                          draft.editingSlug
                            ? `/escrever?edit=${encodeURIComponent(draft.editingSlug)}&type=${draft.type}`
                            : "/escrever"
                        }
                        className="inline-flex items-center gap-1.5 rounded-full border border-[var(--border-subtle)] px-3 py-1.5 text-xs font-medium text-[var(--text-primary)] hover:border-[var(--text-primary)]"
                      >
                        <FileEdit className="h-3.5 w-3.5" />
                        <span>Continuar escrevendo</span>
                      </Link>
                      <button
                        type="button"
                        disabled={busyKey === `draft-${draft.id}`}
                        onClick={() => handleDeleteDraft(draft.id)}
                        title="Apagar rascunho"
                        className="inline-flex h-8 w-8 items-center justify-center rounded-full border border-[var(--border-subtle)] text-[var(--text-secondary)] hover:border-rose-500/50 hover:text-rose-600 cursor-pointer"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </section>
        </div>
      )}

      {/* TAB 2: PROJETOS */}
      {activeTab === "projects" && (
        <div className="mt-8">
          <div className="mb-4 flex items-center justify-between">
            <h2 className="text-sm font-semibold uppercase tracking-wider text-[var(--text-secondary)]">
              Projetos publicados ({projects.length})
            </h2>
            <Link
              href="/escrever?new=project"
              className="text-xs font-medium text-[var(--accent)] hover:underline"
            >
              + Novo projeto
            </Link>
          </div>

          {projects.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-[var(--border-subtle)] p-10 text-center">
              <p className="font-serif text-xl text-[var(--text-primary)]">
                Nenhum projeto publicado ainda
              </p>
              <Link
                href="/escrever?new=project"
                className="mt-4 inline-flex items-center gap-1.5 rounded-full bg-[var(--accent)] px-4 py-2 text-xs font-medium text-white dark:text-zinc-950"
              >
                <Plus className="h-3.5 w-3.5" />
                Adicionar primeiro projeto
              </Link>
            </div>
          ) : (
            <div className="divide-y divide-[var(--border-subtle)] rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)]">
              {projects.map((project) => (
                <div
                  key={project.slug}
                  className="flex flex-col gap-4 p-4 sm:flex-row sm:items-center sm:p-5"
                >
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2 text-[11px] text-[var(--text-secondary)]">
                      <span className="rounded-full bg-[var(--bg-subtle)] px-2.5 py-0.5 font-mono">
                        {project.status}
                      </span>
                      <span>·</span>
                      <time dateTime={project.date}>{project.formattedDate}</time>
                      {project.featured && (
                        <span className="rounded-full bg-amber-500/15 px-2 py-0.5 font-mono text-[10px] font-medium text-amber-700 dark:text-amber-300">
                          Destaque
                        </span>
                      )}
                    </div>
                    <h3 className="mt-1.5 text-sm font-semibold text-[var(--text-primary)]">
                      {project.title}
                    </h3>
                    <p className="mt-1 line-clamp-1 text-xs text-[var(--text-secondary)]">
                      {project.tagline}
                    </p>
                    <div className="mt-2 flex flex-wrap gap-1.5">
                      {project.stack.slice(0, 5).map((tech) => (
                        <span
                          key={tech}
                          className="rounded-md bg-[var(--bg-subtle)] px-2 py-0.5 font-mono text-[10px] text-[var(--text-secondary)]"
                        >
                          {tech}
                        </span>
                      ))}
                    </div>
                  </div>

                  <div className="flex shrink-0 items-center gap-2">
                    <button
                      type="button"
                      disabled={busyKey === `feat-project-${project.slug}`}
                      onClick={() =>
                        handleToggleFeatured(
                          "project",
                          project.slug,
                          !project.featured
                        )
                      }
                      title={
                        project.featured
                          ? "Remover dos destaques"
                          : "Destacar na Home"
                      }
                      className={`inline-flex h-8 w-8 items-center justify-center rounded-full border transition-colors cursor-pointer disabled:opacity-50 ${
                        project.featured
                          ? "border-amber-500/40 bg-amber-500/10 text-amber-600 dark:text-amber-300"
                          : "border-[var(--border-subtle)] text-[var(--text-secondary)] hover:border-[var(--text-primary)] hover:text-[var(--text-primary)]"
                      }`}
                    >
                      <Star
                        className={`h-3.5 w-3.5 ${
                          project.featured ? "fill-current" : ""
                        }`}
                      />
                    </button>

                    <Link
                      href={`/escrever?edit=${encodeURIComponent(project.slug)}&type=project`}
                      className="inline-flex items-center gap-1.5 rounded-full border border-[var(--border-subtle)] px-3 py-1.5 text-xs font-medium text-[var(--text-primary)] hover:border-[var(--text-primary)]"
                    >
                      <FileEdit className="h-3.5 w-3.5" />
                      <span>Editar</span>
                    </Link>

                    <Link
                      href={`/projetos/${project.slug}`}
                      title="Abrir projeto"
                      className="inline-flex h-8 w-8 items-center justify-center rounded-full border border-[var(--border-subtle)] text-[var(--text-secondary)] hover:border-[var(--text-primary)] hover:text-[var(--text-primary)]"
                    >
                      <ExternalLink className="h-3.5 w-3.5" />
                    </Link>

                    <button
                      type="button"
                      disabled={busyKey === `del-project-${project.slug}`}
                      onClick={() =>
                        handleDeleteContent(
                          "project",
                          project.slug,
                          project.title
                        )
                      }
                      title="Excluir projeto"
                      className="inline-flex h-8 w-8 items-center justify-center rounded-full border border-[var(--border-subtle)] text-[var(--text-secondary)] hover:border-rose-500/50 hover:text-rose-600 cursor-pointer disabled:opacity-50"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* TAB 3: PERFIL & FOTOS */}
      {activeTab === "profile" && (
        <div className="mt-8 space-y-8">
          {/* Avatar Card */}
          <section className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] p-6">
            <h2 className="text-sm font-semibold text-[var(--text-primary)]">
              Foto de perfil (Avatar)
            </h2>
            <p className="mt-1 text-xs text-[var(--text-secondary)]">
              Exibida na Home, nos artigos e na página Sobre. Envie uma imagem do seu computador ou cole uma URL externa.
            </p>
            <div className="mt-5 flex flex-col gap-5 sm:flex-row sm:items-center">
              <AuthorAvatar
                size="lg"
                avatarUrl={profile.avatarUrl}
                alt={profile.fullName}
              />
              <div className="flex-1 space-y-3">
                <div className="flex flex-wrap items-center gap-2.5">
                  <input
                    ref={avatarInputRef}
                    type="file"
                    accept="image/jpeg,image/png,image/webp,image/gif"
                    className="hidden"
                    onChange={(e) => handleAvatarUpload(e.target.files?.[0])}
                  />
                  <button
                    type="button"
                    disabled={uploadingAvatar}
                    onClick={() => avatarInputRef.current?.click()}
                    className="inline-flex items-center gap-2 rounded-full bg-[var(--accent)] px-4 py-2 text-xs font-medium text-white transition-colors hover:bg-[var(--accent-hover)] disabled:opacity-60 dark:text-zinc-950 cursor-pointer"
                  >
                    {uploadingAvatar ? (
                      <Loader2 className="h-3.5 w-3.5 animate-spin" />
                    ) : (
                      <Upload className="h-3.5 w-3.5" />
                    )}
                    <span>
                      {uploadingAvatar ? "Enviando foto..." : "Enviar nova foto"}
                    </span>
                  </button>
                  <button
                    type="button"
                    onClick={() => selectTab("media")}
                    className="rounded-full border border-[var(--border-subtle)] px-3.5 py-2 text-xs font-medium text-[var(--text-secondary)] hover:border-[var(--text-primary)] hover:text-[var(--text-primary)] cursor-pointer"
                  >
                    Escolher da biblioteca
                  </button>
                </div>
                <input
                  type="text"
                  value={profile.avatarUrl}
                  onChange={(e) =>
                    updateProfileField("avatarUrl", e.target.value)
                  }
                  placeholder="https://... ou /api/media/..."
                  className={inputClass}
                />
              </div>
            </div>
          </section>

          {/* Identity & Texts */}
          <section className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] p-6 space-y-5">
            <h2 className="text-sm font-semibold text-[var(--text-primary)]">
              Identidade e textos principais
            </h2>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <label className={labelClass}>Nome do site (marca)</label>
                <input
                  type="text"
                  value={profile.brand}
                  onChange={(e) => updateProfileField("brand", e.target.value)}
                  className={inputClass}
                />
              </div>
              <div>
                <label className={labelClass}>Handle (@usuario)</label>
                <input
                  type="text"
                  value={profile.handle}
                  onChange={(e) => updateProfileField("handle", e.target.value)}
                  className={inputClass}
                />
              </div>
              <div>
                <label className={labelClass}>Nome curto (autor)</label>
                <input
                  type="text"
                  value={profile.authorName}
                  onChange={(e) =>
                    updateProfileField("authorName", e.target.value)
                  }
                  className={inputClass}
                />
              </div>
              <div>
                <label className={labelClass}>Nome completo</label>
                <input
                  type="text"
                  value={profile.fullName}
                  onChange={(e) =>
                    updateProfileField("fullName", e.target.value)
                  }
                  className={inputClass}
                />
              </div>
              <div>
                <label className={labelClass}>Cargo / Título</label>
                <input
                  type="text"
                  value={profile.role}
                  onChange={(e) => updateProfileField("role", e.target.value)}
                  className={inputClass}
                />
              </div>
              <div>
                <label className={labelClass}>Empresa atual</label>
                <input
                  type="text"
                  value={profile.company}
                  onChange={(e) =>
                    updateProfileField("company", e.target.value)
                  }
                  className={inputClass}
                />
              </div>
              <div>
                <label className={labelClass}>Localização</label>
                <input
                  type="text"
                  value={profile.location}
                  onChange={(e) =>
                    updateProfileField("location", e.target.value)
                  }
                  className={inputClass}
                />
              </div>
              <div>
                <label className={labelClass}>Usuário do GitHub</label>
                <input
                  type="text"
                  value={profile.githubHandle}
                  onChange={(e) =>
                    updateProfileField("githubHandle", e.target.value)
                  }
                  className={inputClass}
                />
              </div>
            </div>

            <div>
              <label className={labelClass}>Título principal da Home</label>
              <input
                type="text"
                value={profile.homeTitle}
                onChange={(e) =>
                  updateProfileField("homeTitle", e.target.value)
                }
                className={inputClass}
              />
            </div>

            <div>
              <label className={labelClass}>
                Bio curta (exibida na Home e no rodapé dos artigos)
              </label>
              <textarea
                rows={3}
                value={profile.bio}
                onChange={(e) => updateProfileField("bio", e.target.value)}
                className={inputClass}
              />
            </div>

            <div>
              <label className={labelClass}>
                Descrição SEO (meta description)
              </label>
              <textarea
                rows={2}
                value={profile.tagline}
                onChange={(e) => updateProfileField("tagline", e.target.value)}
                className={inputClass}
              />
            </div>
          </section>

          {/* Social Links */}
          <section className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] p-6 space-y-4">
            <h2 className="text-sm font-semibold text-[var(--text-primary)]">
              Links e redes sociais
            </h2>
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <label className={labelClass}>URL do GitHub</label>
                <input
                  type="url"
                  value={profile.links.github}
                  onChange={(e) => updateLinkField("github", e.target.value)}
                  className={inputClass}
                />
              </div>
              <div>
                <label className={labelClass}>URL do LinkedIn</label>
                <input
                  type="url"
                  value={profile.links.linkedin}
                  onChange={(e) => updateLinkField("linkedin", e.target.value)}
                  className={inputClass}
                />
              </div>
              <div>
                <label className={labelClass}>URL do YouTube</label>
                <input
                  type="url"
                  value={profile.links.youtube}
                  onChange={(e) => updateLinkField("youtube", e.target.value)}
                  className={inputClass}
                />
              </div>
              <div>
                <label className={labelClass}>E-mail público (opcional)</label>
                <input
                  type="email"
                  value={profile.links.email || ""}
                  onChange={(e) => updateLinkField("email", e.target.value)}
                  placeholder="contato@murilloalves.dev"
                  className={inputClass}
                />
              </div>
            </div>
          </section>

          {/* About Paragraphs */}
          <section className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] p-6 space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="text-sm font-semibold text-[var(--text-primary)]">
                Parágrafos da página Sobre
              </h2>
              <button
                type="button"
                onClick={() =>
                  updateProfileField("aboutParagraphs", [
                    ...profile.aboutParagraphs,
                    "",
                  ])
                }
                className="inline-flex items-center gap-1 rounded-full border border-[var(--border-subtle)] px-3 py-1 text-xs font-medium text-[var(--text-primary)] hover:border-[var(--text-primary)] cursor-pointer"
              >
                <Plus className="h-3.5 w-3.5" />
                <span>Adicionar parágrafo</span>
              </button>
            </div>

            <div className="space-y-3">
              {profile.aboutParagraphs.map((para, idx) => (
                <div key={idx} className="flex gap-2">
                  <textarea
                    rows={3}
                    value={para}
                    onChange={(e) => {
                      const next = [...profile.aboutParagraphs];
                      next[idx] = e.target.value;
                      updateProfileField("aboutParagraphs", next);
                    }}
                    className={inputClass}
                  />
                  <button
                    type="button"
                    onClick={() => {
                      const next = profile.aboutParagraphs.filter(
                        (_, i) => i !== idx
                      );
                      updateProfileField("aboutParagraphs", next);
                    }}
                    title="Remover parágrafo"
                    className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-[var(--border-subtle)] text-[var(--text-secondary)] hover:border-rose-500/50 hover:text-rose-600 cursor-pointer"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              ))}
            </div>
          </section>

          <div className="flex justify-end gap-3">
            <Link
              href="/sobre"
              className="inline-flex items-center gap-1.5 rounded-full border border-[var(--border-subtle)] px-4 py-2.5 text-xs font-medium text-[var(--text-primary)] hover:border-[var(--text-primary)]"
            >
              <ExternalLink className="h-3.5 w-3.5" />
              <span>Ver página Sobre</span>
            </Link>
            <button
              type="button"
              disabled={savingProfile}
              onClick={() => saveProfileToServer(profile)}
              className="inline-flex items-center gap-2 rounded-full bg-[var(--accent)] px-6 py-2.5 text-xs font-medium text-white transition-colors hover:bg-[var(--accent-hover)] disabled:opacity-60 dark:text-zinc-950 cursor-pointer"
            >
              {savingProfile ? (
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
              ) : (
                <Save className="h-3.5 w-3.5" />
              )}
              <span>{savingProfile ? "Salvando..." : "Salvar perfil"}</span>
            </button>
          </div>
        </div>
      )}

      {/* TAB 4: CARREIRA & FORMAÇÃO */}
      {activeTab === "career" && (
        <div className="mt-8 space-y-10">
          {/* Expertise */}
          <section className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] p-6 space-y-5">
            <div className="flex items-center justify-between">
              <h2 className="text-sm font-semibold text-[var(--text-primary)]">
                Especialidades & Tecnologias
              </h2>
              <button
                type="button"
                onClick={() =>
                  updateProfileField("expertise", [
                    ...profile.expertise,
                    { title: "Nova categoria", items: [] },
                  ])
                }
                className="inline-flex items-center gap-1 rounded-full border border-[var(--border-subtle)] px-3 py-1 text-xs font-medium text-[var(--text-primary)] hover:border-[var(--text-primary)] cursor-pointer"
              >
                <Plus className="h-3.5 w-3.5" />
                <span>Adicionar grupo</span>
              </button>
            </div>

            <div className="space-y-4">
              {profile.expertise.map((group, idx) => (
                <div
                  key={idx}
                  className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-subtle)] p-4 space-y-3"
                >
                  <div className="flex items-center gap-2">
                    <input
                      type="text"
                      value={group.title}
                      onChange={(e) =>
                        updateExpertise(idx, { title: e.target.value })
                      }
                      placeholder="Nome da categoria"
                      className={inputClass}
                    />
                    <button
                      type="button"
                      onClick={() =>
                        updateProfileField(
                          "expertise",
                          profile.expertise.filter((_, i) => i !== idx)
                        )
                      }
                      className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-page)] text-[var(--text-secondary)] hover:text-rose-600 cursor-pointer"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                  <div>
                    <label className={labelClass}>
                      Itens (separados por vírgula)
                    </label>
                    <input
                      type="text"
                      value={group.items.join(", ")}
                      onChange={(e) =>
                        updateExpertise(idx, {
                          items: e.target.value
                            .split(",")
                            .map((s) => s.trim())
                            .filter(Boolean),
                        })
                      }
                      placeholder="Kotlin, Jetpack Compose, SwiftUI"
                      className={inputClass}
                    />
                  </div>
                </div>
              ))}
            </div>
          </section>

          {/* Experience */}
          <section className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] p-6 space-y-5">
            <div className="flex items-center justify-between">
              <h2 className="text-sm font-semibold text-[var(--text-primary)]">
                Experiência Profissional
              </h2>
              <button
                type="button"
                onClick={() =>
                  updateProfileField("experience", [
                    {
                      role: "Cargo",
                      company: "Empresa",
                      period: "2026 – Atual",
                      location: "Remoto",
                      highlights: [],
                      tags: [],
                    },
                    ...profile.experience,
                  ])
                }
                className="inline-flex items-center gap-1 rounded-full border border-[var(--border-subtle)] px-3 py-1 text-xs font-medium text-[var(--text-primary)] hover:border-[var(--text-primary)] cursor-pointer"
              >
                <Plus className="h-3.5 w-3.5" />
                <span>Adicionar experiência</span>
              </button>
            </div>

            <div className="space-y-4">
              {profile.experience.map((job, idx) => (
                <div
                  key={idx}
                  className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-subtle)] p-4 space-y-3"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-mono text-[11px] text-[var(--accent)]">
                      #{idx + 1} · {job.company || "Nova experiência"}
                    </span>
                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        disabled={idx === 0}
                        onClick={() =>
                          updateProfileField(
                            "experience",
                            moveItem(profile.experience, idx, -1)
                          )
                        }
                        title="Mover para cima"
                        className="inline-flex h-7 w-7 items-center justify-center rounded-md border border-[var(--border-subtle)] bg-[var(--bg-page)] text-[var(--text-secondary)] disabled:opacity-30 cursor-pointer"
                      >
                        <ArrowUp className="h-3.5 w-3.5" />
                      </button>
                      <button
                        type="button"
                        disabled={idx === profile.experience.length - 1}
                        onClick={() =>
                          updateProfileField(
                            "experience",
                            moveItem(profile.experience, idx, 1)
                          )
                        }
                        title="Mover para baixo"
                        className="inline-flex h-7 w-7 items-center justify-center rounded-md border border-[var(--border-subtle)] bg-[var(--bg-page)] text-[var(--text-secondary)] disabled:opacity-30 cursor-pointer"
                      >
                        <ArrowDown className="h-3.5 w-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          updateProfileField(
                            "experience",
                            profile.experience.filter((_, i) => i !== idx)
                          )
                        }
                        title="Remover experiência"
                        className="inline-flex h-7 w-7 items-center justify-center rounded-md border border-[var(--border-subtle)] bg-[var(--bg-page)] text-[var(--text-secondary)] hover:text-rose-600 cursor-pointer"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                    <div>
                      <label className={labelClass}>Cargo</label>
                      <input
                        type="text"
                        value={job.role}
                        onChange={(e) =>
                          updateExperience(idx, { role: e.target.value })
                        }
                        className={inputClass}
                      />
                    </div>
                    <div>
                      <label className={labelClass}>Empresa</label>
                      <input
                        type="text"
                        value={job.company}
                        onChange={(e) =>
                          updateExperience(idx, { company: e.target.value })
                        }
                        className={inputClass}
                      />
                    </div>
                    <div>
                      <label className={labelClass}>Período</label>
                      <input
                        type="text"
                        value={job.period}
                        onChange={(e) =>
                          updateExperience(idx, { period: e.target.value })
                        }
                        className={inputClass}
                      />
                    </div>
                    <div>
                      <label className={labelClass}>Localização</label>
                      <input
                        type="text"
                        value={job.location}
                        onChange={(e) =>
                          updateExperience(idx, { location: e.target.value })
                        }
                        className={inputClass}
                      />
                    </div>
                  </div>

                  <div>
                    <label className={labelClass}>
                      Destaques / Atividades (um item por linha)
                    </label>
                    <textarea
                      rows={3}
                      value={job.highlights.join("\n")}
                      onChange={(e) =>
                        updateExperience(idx, {
                          highlights: e.target.value
                            .split("\n")
                            .map((line) => line.trim())
                            .filter(Boolean),
                        })
                      }
                      className={inputClass}
                    />
                  </div>

                  <div>
                    <label className={labelClass}>
                      Tags / Tecnologias (separadas por vírgula)
                    </label>
                    <input
                      type="text"
                      value={job.tags.join(", ")}
                      onChange={(e) =>
                        updateExperience(idx, {
                          tags: e.target.value
                            .split(",")
                            .map((t) => t.trim())
                            .filter(Boolean),
                        })
                      }
                      className={inputClass}
                    />
                  </div>
                </div>
              ))}
            </div>
          </section>

          {/* Education */}
          <section className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] p-6 space-y-5">
            <div className="flex items-center justify-between">
              <h2 className="text-sm font-semibold text-[var(--text-primary)]">
                Formação Acadêmica
              </h2>
              <button
                type="button"
                onClick={() =>
                  updateProfileField("education", [
                    {
                      institution: "Instituição",
                      degree: "Curso / Grau",
                      period: "2026 – 2027",
                      focus: "",
                    },
                    ...profile.education,
                  ])
                }
                className="inline-flex items-center gap-1 rounded-full border border-[var(--border-subtle)] px-3 py-1 text-xs font-medium text-[var(--text-primary)] hover:border-[var(--text-primary)] cursor-pointer"
              >
                <Plus className="h-3.5 w-3.5" />
                <span>Adicionar formação</span>
              </button>
            </div>

            <div className="space-y-4">
              {profile.education.map((edu, idx) => (
                <div
                  key={idx}
                  className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-subtle)] p-4 space-y-3"
                >
                  <div className="flex justify-end">
                    <button
                      type="button"
                      onClick={() =>
                        updateProfileField(
                          "education",
                          profile.education.filter((_, i) => i !== idx)
                        )
                      }
                      title="Remover formação"
                      className="inline-flex h-7 w-7 items-center justify-center rounded-md border border-[var(--border-subtle)] bg-[var(--bg-page)] text-[var(--text-secondary)] hover:text-rose-600 cursor-pointer"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                  <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                    <div>
                      <label className={labelClass}>Instituição</label>
                      <input
                        type="text"
                        value={edu.institution}
                        onChange={(e) =>
                          updateEducation(idx, { institution: e.target.value })
                        }
                        className={inputClass}
                      />
                    </div>
                    <div>
                      <label className={labelClass}>Período</label>
                      <input
                        type="text"
                        value={edu.period}
                        onChange={(e) =>
                          updateEducation(idx, { period: e.target.value })
                        }
                        className={inputClass}
                      />
                    </div>
                  </div>
                  <div>
                    <label className={labelClass}>Curso / Título</label>
                    <input
                      type="text"
                      value={edu.degree}
                      onChange={(e) =>
                        updateEducation(idx, { degree: e.target.value })
                      }
                      className={inputClass}
                    />
                  </div>
                  <div>
                    <label className={labelClass}>Foco / Áreas (opcional)</label>
                    <input
                      type="text"
                      value={edu.focus || ""}
                      onChange={(e) =>
                        updateEducation(idx, { focus: e.target.value })
                      }
                      className={inputClass}
                    />
                  </div>
                </div>
              ))}
            </div>
          </section>

          <div className="flex justify-end">
            <button
              type="button"
              disabled={savingProfile}
              onClick={() => saveProfileToServer(profile)}
              className="inline-flex items-center gap-2 rounded-full bg-[var(--accent)] px-6 py-2.5 text-xs font-medium text-white transition-colors hover:bg-[var(--accent-hover)] disabled:opacity-60 dark:text-zinc-950 cursor-pointer"
            >
              {savingProfile ? (
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
              ) : (
                <Save className="h-3.5 w-3.5" />
              )}
              <span>
                {savingProfile ? "Salvando..." : "Salvar carreira e formação"}
              </span>
            </button>
          </div>
        </div>
      )}

      {/* TAB 5: MÍDIA / FOTOS */}
      {activeTab === "media" && (
        <div className="mt-8 space-y-6">
          <div className="flex flex-col justify-between gap-4 rounded-2xl border border-dashed border-[var(--border-subtle)] bg-[var(--bg-subtle)] p-6 sm:flex-row sm:items-center">
            <div>
              <h2 className="text-sm font-semibold text-[var(--text-primary)]">
                Biblioteca de fotos e imagens
              </h2>
              <p className="mt-1 text-xs text-[var(--text-secondary)]">
                Envie JPG, PNG, WebP ou GIF (até 2 MB; redimensionadas automaticamente). Ficam salvas direto no banco e prontas para usar no avatar, capa ou dentro dos artigos.
              </p>
            </div>
            <div>
              <input
                ref={mediaInputRef}
                type="file"
                multiple
                accept="image/jpeg,image/png,image/webp,image/gif"
                className="hidden"
                onChange={(e) => handleMediaUpload(e.target.files)}
              />
              <button
                type="button"
                disabled={uploadingMedia}
                onClick={() => mediaInputRef.current?.click()}
                className="inline-flex items-center gap-2 rounded-full bg-[var(--accent)] px-5 py-2.5 text-xs font-medium text-white transition-colors hover:bg-[var(--accent-hover)] disabled:opacity-60 dark:text-zinc-950 cursor-pointer"
              >
                {uploadingMedia ? (
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                ) : (
                  <Upload className="h-3.5 w-3.5" />
                )}
                <span>{uploadingMedia ? "Enviando..." : "Enviar fotos"}</span>
              </button>
            </div>
          </div>

          {mediaItems.length === 0 ? (
            <div className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] p-12 text-center">
              <ImageIcon className="mx-auto h-8 w-8 text-[var(--text-secondary)]/50" />
              <p className="mt-3 font-serif text-xl text-[var(--text-primary)]">
                Nenhuma foto enviada ainda
              </p>
              <p className="mt-1 text-xs text-[var(--text-secondary)]">
                Clique em &quot;Enviar fotos&quot; acima ou envie direto pelo editor de artigos.
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
              {mediaItems.map((item) => {
                const isAvatar = profile.avatarUrl === item.url;
                return (
                  <div
                    key={item.id}
                    className="overflow-hidden rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)]"
                  >
                    <div className="relative h-44 w-full bg-[var(--bg-subtle)]">
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img
                        src={item.url}
                        alt={item.filename}
                        className="h-full w-full object-cover"
                      />
                      {isAvatar && (
                        <span className="absolute top-2.5 left-2.5 rounded-full bg-[var(--accent)] px-2.5 py-0.5 text-[10px] font-medium text-white dark:text-zinc-950">
                          Avatar atual
                        </span>
                      )}
                    </div>

                    <div className="p-4 space-y-3">
                      <div>
                        <p className="truncate text-xs font-medium text-[var(--text-primary)]">
                          {item.filename}
                        </p>
                        <p className="mt-0.5 font-mono text-[10px] text-[var(--text-secondary)]">
                          {formatBytes(item.sizeBytes)} ·{" "}
                          {formatDateTimeShort(item.createdAt)}
                        </p>
                      </div>

                      <div className="flex flex-wrap items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => copyText(`url-${item.id}`, item.url)}
                          className="inline-flex items-center gap-1 rounded-full border border-[var(--border-subtle)] px-2.5 py-1 text-[11px] text-[var(--text-primary)] hover:border-[var(--text-primary)] cursor-pointer"
                        >
                          {copiedId === `url-${item.id}` ? (
                            <Check className="h-3 w-3 text-[var(--accent)]" />
                          ) : (
                            <Copy className="h-3 w-3" />
                          )}
                          <span>
                            {copiedId === `url-${item.id}`
                              ? "Copiado"
                              : "URL"}
                          </span>
                        </button>

                        <button
                          type="button"
                          onClick={() =>
                            copyText(
                              `md-${item.id}`,
                              `![${item.filename}](${item.url})`
                            )
                          }
                          className="inline-flex items-center gap-1 rounded-full border border-[var(--border-subtle)] px-2.5 py-1 text-[11px] text-[var(--text-primary)] hover:border-[var(--text-primary)] cursor-pointer"
                        >
                          {copiedId === `md-${item.id}` ? (
                            <Check className="h-3 w-3 text-[var(--accent)]" />
                          ) : (
                            <Copy className="h-3 w-3" />
                          )}
                          <span>
                            {copiedId === `md-${item.id}`
                              ? "Copiado"
                              : "Markdown"}
                          </span>
                        </button>

                        <button
                          type="button"
                          disabled={savingProfile || isAvatar}
                          onClick={() => handleUseAsAvatar(item.url)}
                          className="inline-flex items-center gap-1 rounded-full border border-[var(--border-subtle)] px-2.5 py-1 text-[11px] text-[var(--text-primary)] hover:border-[var(--accent)] hover:text-[var(--accent)] disabled:opacity-50 cursor-pointer"
                        >
                          <User className="h-3 w-3" />
                          <span>{isAvatar ? "Em uso" : "Usar avatar"}</span>
                        </button>

                        <button
                          type="button"
                          disabled={busyKey === `media-${item.id}`}
                          onClick={() => handleDeleteMedia(item)}
                          title="Excluir foto"
                          className="ml-auto inline-flex h-7 w-7 items-center justify-center rounded-full border border-[var(--border-subtle)] text-[var(--text-secondary)] hover:border-rose-500/50 hover:text-rose-600 cursor-pointer"
                        >
                          <Trash2 className="h-3 w-3" />
                        </button>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
