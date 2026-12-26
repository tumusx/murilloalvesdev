import { desc, eq } from "drizzle-orm";
import { ensureDbReady } from "@/db";
import { media, siteProfile } from "@/db/schema";
import {
  siteConfig,
  type EducationItem,
  type ExperienceItem,
  type ExpertiseGroup,
  type SiteProfile,
} from "@/lib/site";

const PROFILE_SINGLETON_ID = "default";

export interface MediaItemMeta {
  id: string;
  filename: string;
  mimeType: string;
  sizeBytes: number;
  createdAt: string;
  url: string;
}

function mergeProfile(raw: unknown): SiteProfile {
  if (!raw || typeof raw !== "object") {
    return siteConfig;
  }
  const input = raw as Partial<SiteProfile>;

  const safeString = (val: unknown, fallback: string) =>
    typeof val === "string" ? val : fallback;

  const safeStringArray = (val: unknown, fallback: string[]) =>
    Array.isArray(val) ? val.map((item) => String(item)) : fallback;

  const safeExpertise = (val: unknown, fallback: ExpertiseGroup[]) => {
    if (!Array.isArray(val)) return fallback;
    return val
      .filter((g) => g && typeof g === "object")
      .map((g) => {
        const group = g as Partial<ExpertiseGroup>;
        return {
          title: typeof group.title === "string" ? group.title : "",
          items: Array.isArray(group.items)
            ? group.items.map((i) => String(i).trim()).filter(Boolean)
            : [],
        };
      });
  };

  const safeExperience = (val: unknown, fallback: ExperienceItem[]) => {
    if (!Array.isArray(val)) return fallback;
    return val
      .filter((e) => e && typeof e === "object")
      .map((e) => {
        const job = e as Partial<ExperienceItem>;
        return {
          role: typeof job.role === "string" ? job.role : "",
          company: typeof job.company === "string" ? job.company : "",
          period: typeof job.period === "string" ? job.period : "",
          location: typeof job.location === "string" ? job.location : "",
          highlights: Array.isArray(job.highlights)
            ? job.highlights.map((h) => String(h).trim()).filter(Boolean)
            : [],
          tags: Array.isArray(job.tags)
            ? job.tags.map((t) => String(t).trim()).filter(Boolean)
            : [],
        };
      });
  };

  const safeEducation = (val: unknown, fallback: EducationItem[]) => {
    if (!Array.isArray(val)) return fallback;
    return val
      .filter((e) => e && typeof e === "object")
      .map((e) => {
        const edu = e as Partial<EducationItem>;
        return {
          institution: typeof edu.institution === "string" ? edu.institution : "",
          degree: typeof edu.degree === "string" ? edu.degree : "",
          period: typeof edu.period === "string" ? edu.period : "",
          focus: typeof edu.focus === "string" ? edu.focus : undefined,
        };
      });
  };

  const links =
    input.links && typeof input.links === "object" ? input.links : undefined;

  return {
    brand: safeString(input.brand, siteConfig.brand),
    authorName: safeString(input.authorName, siteConfig.authorName),
    fullName: safeString(input.fullName, siteConfig.fullName),
    handle: safeString(input.handle, siteConfig.handle),
    githubHandle: safeString(input.githubHandle, siteConfig.githubHandle),
    company: safeString(input.company, siteConfig.company),
    role: safeString(input.role, siteConfig.role),
    headline: safeString(input.headline, siteConfig.headline),
    homeTitle: safeString(input.homeTitle, siteConfig.homeTitle),
    avatarUrl: safeString(input.avatarUrl, siteConfig.avatarUrl),
    location: safeString(input.location, siteConfig.location),
    tagline: safeString(input.tagline, siteConfig.tagline),
    bio: safeString(input.bio, siteConfig.bio),
    aboutParagraphs: safeStringArray(
      input.aboutParagraphs,
      siteConfig.aboutParagraphs
    ),
    links: {
      github: safeString(links?.github, siteConfig.links.github),
      linkedin: safeString(links?.linkedin, siteConfig.links.linkedin),
      youtube: safeString(links?.youtube, siteConfig.links.youtube),
      email: safeString(links?.email, siteConfig.links.email || ""),
    },
    expertise: safeExpertise(input.expertise, siteConfig.expertise),
    experience: safeExperience(input.experience, siteConfig.experience),
    education: safeEducation(input.education, siteConfig.education),
  };
}

export async function getSiteProfile(): Promise<SiteProfile> {
  try {
    const db = await ensureDbReady();
    const rows = await db
      .select()
      .from(siteProfile)
      .where(eq(siteProfile.id, PROFILE_SINGLETON_ID))
      .limit(1);

    if (!rows[0]) {
      return siteConfig;
    }

    const parsed = JSON.parse(rows[0].dataJson);
    return mergeProfile(parsed);
  } catch {
    return siteConfig;
  }
}

export async function saveSiteProfile(
  input: SiteProfile
): Promise<SiteProfile> {
  const normalized = mergeProfile(input);
  const db = await ensureDbReady();
  const now = new Date().toISOString();
  const dataJson = JSON.stringify(normalized);

  await db
    .insert(siteProfile)
    .values({
      id: PROFILE_SINGLETON_ID,
      dataJson,
      updatedAt: now,
    })
    .onConflictDoUpdate({
      target: siteProfile.id,
      set: {
        dataJson,
        updatedAt: now,
      },
    });

  return normalized;
}

export async function listMediaItems(): Promise<MediaItemMeta[]> {
  const db = await ensureDbReady();
  const rows = await db
    .select({
      id: media.id,
      filename: media.filename,
      mimeType: media.mimeType,
      sizeBytes: media.sizeBytes,
      createdAt: media.createdAt,
    })
    .from(media)
    .orderBy(desc(media.createdAt));

  return rows.map((row) => ({
    ...row,
    url: `/api/media/${row.id}`,
  }));
}
