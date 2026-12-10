import { siteConfig } from "@/lib/site";

interface AuthorAvatarProps {
  size?: "xs" | "sm" | "md" | "lg";
}

const sizes = {
  xs: "h-5 w-5",
  sm: "h-10 w-10",
  md: "h-12 w-12",
  lg: "h-16 w-16",
};

export function AuthorAvatar({ size = "sm" }: AuthorAvatarProps) {
  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img
      src={siteConfig.avatarUrl}
      alt={siteConfig.fullName}
      className={`${sizes[size]} shrink-0 rounded-full border border-[var(--border-subtle)] object-cover bg-[var(--bg-subtle)]`}
    />
  );
}
