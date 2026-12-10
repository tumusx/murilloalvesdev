import { Suspense } from "react";
import type { Metadata } from "next";
import { getAllPosts, getAllProjects } from "@/lib/content";
import { isAuthConfigured, isServerAdminAuthenticated } from "@/lib/auth";
import { WriteEditor } from "@/components/WriteEditor";
import { AdminLogin } from "@/components/AdminLogin";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Escrever",
  description: "Editor estilo Medium com rascunho automático e publicação direta.",
};

export default async function WritePage() {
  const authenticated = await isServerAdminAuthenticated();

  if (!authenticated) {
    return <AdminLogin />;
  }

  const publishedPosts = getAllPosts();
  const publishedProjects = getAllProjects();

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
        authEnabled={isAuthConfigured()}
      />
    </Suspense>
  );
}
