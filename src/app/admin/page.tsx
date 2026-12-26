import { Suspense } from "react";
import Link from "next/link";
import type { Metadata } from "next";
import { desc } from "drizzle-orm";
import { auth } from "@clerk/nextjs/server";
import { UserButton } from "@clerk/nextjs";
import { ShieldAlert } from "lucide-react";
import {
  formatDatePtBr,
  getAllPosts,
  getAllProjects,
} from "@/lib/content";
import { getSiteProfile, listMediaItems } from "@/lib/profile";
import { isServerAdminAuthenticated } from "@/lib/auth";
import { ensureDbReady } from "@/db";
import { drafts } from "@/db/schema";
import { AdminDashboard, type AdminDraftMeta } from "@/components/AdminDashboard";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Admin",
  description: "Painel de administração do murilloalvesdev.",
};

async function loadDrafts(): Promise<AdminDraftMeta[]> {
  try {
    const db = await ensureDbReady();
    const rows = await db
      .select({
        id: drafts.id,
        type: drafts.type,
        editingSlug: drafts.editingSlug,
        title: drafts.title,
        updatedAt: drafts.updatedAt,
      })
      .from(drafts)
      .orderBy(desc(drafts.updatedAt));

    return rows.map((row) => ({
      id: row.id,
      type: row.type === "project" ? "project" : "post",
      editingSlug: row.editingSlug || undefined,
      title: row.title,
      updatedAt: row.updatedAt,
    }));
  } catch {
    return [];
  }
}

export default async function AdminPage() {
  await auth.protect();

  const isAdmin = await isServerAdminAuthenticated();
  if (!isAdmin) {
    return (
      <div className="mx-auto flex min-h-[70vh] max-w-md flex-col justify-center px-4 py-16 text-center">
        <div className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] p-8">
          <div className="mx-auto inline-flex h-11 w-11 items-center justify-center rounded-full bg-rose-500/10 text-rose-500">
            <ShieldAlert className="h-5 w-5" />
          </div>
          <h1 className="mt-4 font-serif text-2xl font-semibold text-[var(--text-primary)]">
            Acesso restrito ao autor
          </h1>
          <p className="mt-2 text-sm leading-relaxed text-[var(--text-secondary)]">
            Esta conta não tem permissão para acessar o painel administrativo do{" "}
            <strong className="text-[var(--text-primary)]">murilloalvesdev</strong>.
          </p>
          <div className="mt-6 flex items-center justify-center gap-4">
            <UserButton />
            <Link
              href="/"
              className="rounded-full border border-[var(--border-subtle)] px-4 py-2 text-xs font-medium text-[var(--text-primary)] hover:border-[var(--text-primary)]"
            >
              Voltar aos artigos
            </Link>
          </div>
        </div>
      </div>
    );
  }

  const [rawPosts, rawProjects, profile, mediaItems, draftItems] =
    await Promise.all([
      getAllPosts(),
      getAllProjects(),
      getSiteProfile(),
      listMediaItems(),
      loadDrafts(),
    ]);

  const initialPosts = rawPosts.map((post) => ({
    ...post,
    formattedDate: formatDatePtBr(post.date),
  }));

  const initialProjects = rawProjects.map((project) => ({
    ...project,
    formattedDate: formatDatePtBr(project.date),
  }));

  return (
    <Suspense
      fallback={
        <div className="mx-auto max-w-6xl px-4 py-16 text-center text-sm text-[var(--text-secondary)]">
          Carregando painel admin...
        </div>
      }
    >
      <AdminDashboard
        initialPosts={initialPosts}
        initialProjects={initialProjects}
        initialDrafts={draftItems}
        initialProfile={profile}
        initialMedia={mediaItems}
      />
    </Suspense>
  );
}
