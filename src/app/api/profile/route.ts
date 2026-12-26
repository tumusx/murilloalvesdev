import { NextRequest, NextResponse } from "next/server";
import { revalidatePath } from "next/cache";
import { getSiteProfile, saveSiteProfile } from "@/lib/profile";
import { isServerAdminAuthenticated } from "@/lib/auth";
import type { SiteProfile } from "@/lib/site";

export async function GET() {
  const profile = await getSiteProfile();
  return NextResponse.json({ profile });
}

export async function PUT(req: NextRequest) {
  if (!(await isServerAdminAuthenticated())) {
    return NextResponse.json({ error: "Não autorizado." }, { status: 401 });
  }

  try {
    const body = (await req.json()) as { profile?: SiteProfile } | SiteProfile;
    const rawProfile =
      body && typeof body === "object" && "profile" in body && body.profile
        ? body.profile
        : (body as SiteProfile);

    const saved = await saveSiteProfile(rawProfile);

    revalidatePath("/", "layout");
    revalidatePath("/");
    revalidatePath("/sobre");
    revalidatePath("/projetos");
    revalidatePath("/admin");

    return NextResponse.json({ ok: true, profile: saved });
  } catch (err) {
    return NextResponse.json(
      { error: "Não foi possível salvar o perfil.", detail: String(err) },
      { status: 500 }
    );
  }
}
