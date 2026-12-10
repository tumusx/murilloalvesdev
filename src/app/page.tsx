import {
  formatDatePtBr,
  getAllPosts,
  getAllProjects,
  getAllTags,
} from "@/lib/content";
import { HomeFeed } from "@/components/HomeFeed";

export const dynamic = "force-dynamic";

export default function HomePage() {
  const posts = getAllPosts().map((post) => ({
    ...post,
    formattedDate: formatDatePtBr(post.date),
  }));
  const projects = getAllProjects();
  const tags = getAllTags();

  return <HomeFeed posts={posts} projects={projects} tags={tags} />;
}
