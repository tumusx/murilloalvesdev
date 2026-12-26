import { auth, currentUser } from "@clerk/nextjs/server";

const DEFAULT_ADMIN_EMAILS = ["mugrillo1456@gmail.com"];

export function getAllowedAdminEmails(): string[] {
  const raw = process.env.ADMIN_EMAILS;
  if (!raw || !raw.trim()) {
    return DEFAULT_ADMIN_EMAILS;
  }
  return raw
    .split(",")
    .map((e) => e.trim().toLowerCase())
    .filter(Boolean);
}

export async function isServerAdminAuthenticated(): Promise<boolean> {
  try {
    const { isAuthenticated, userId } = await auth();
    if (!isAuthenticated || !userId) {
      return false;
    }

    const user = await currentUser();
    if (!user) return false;

    const allowed = getAllowedAdminEmails();
    const userEmails = user.emailAddresses.map((e) =>
      e.emailAddress.trim().toLowerCase()
    );

    return userEmails.some((email) => allowed.includes(email));
  } catch {
    return false;
  }
}
