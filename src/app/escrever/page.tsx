import { Suspense } from "react";
import Link from "next/link";
import type { Metadata } from "next";
import { auth } from "@clerk/nextjs/server";
import { UserButton } from "@clerk/nextjs";
import { ShieldAlert } from "lucide-react";
import { getAllPosts, getAllProjects } from "@/lib/content";
import { isServerAdminAuthenticated } from "@/lib/auth";
import { WriteEditor } from "@/components/WriteEditor";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Escrever",
  description: "Editor estilo Medium com rascunho automático e publicação direta.",
};

export default async function WritePage() {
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
            Esta conta não tem permissão para publicar ou editar conteúdo no{" "}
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

  const [publishedPosts, publishedProjects] = await Promise.all([
    getAllPosts(),
    getAllProjects(),
  ]);

  return (
    <Suspense
      fallback={
        <div className="mx-auto max-w-3xl px-4 py-16 text-center text-sm text-[var(--text-secondary)]">
          Carregando editor...
        </div>
      }
    >
      <WriteEditor
        publishedPosts={publishedPosts}
        publishedProjects={publishedProjects}
      />
    </Suspense>
  );
}
