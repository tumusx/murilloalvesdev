import {
  formatDatePtBr,
  getAllPosts,
  getAllProjects,
  getAllTags,
} from "@/lib/content";
import { getSiteProfile } from "@/lib/profile";
import { isServerAdminAuthenticated } from "@/lib/auth";
import { HomeFeed } from "@/components/HomeFeed";

export const dynamic = "force-dynamic";

export default async function HomePage() {
  const [rawPosts, projects, tags, profile, isAdmin] = await Promise.all([
    getAllPosts(),
    getAllProjects(),
    getAllTags(),
    getSiteProfile(),
    isServerAdminAuthenticated(),
  ]);
  const posts = rawPosts.map((post) => ({
    ...post,
    formattedDate: formatDatePtBr(post.date),
  }));

  return (
    <HomeFeed
      posts={posts}
      projects={projects}
      tags={tags}
      profile={profile}
      isAdmin={isAdmin}
    />
  );
}
