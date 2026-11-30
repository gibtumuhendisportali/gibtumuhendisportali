import { redirect } from "next/navigation";
import { getDictionary, type MeResponse } from "@gibtu/shared";
import { PortalShell } from "@/components/portal/PortalShell";
import { ProfileEditorClient } from "@/components/profile/ProfileEditorClient";
import { apiRequest } from "@/lib/api/client";
import { createServerSupabaseClient } from "@/lib/supabase/server";

export const dynamic = "force-dynamic";

export default async function ProfilePage() {
  const dict = getDictionary("tr");
  const supabase = await createServerSupabaseClient();

  if (!supabase) {
    redirect("/login");
  }

  const {
    data: { user },
    error,
  } = await supabase.auth.getUser();

  if (error || !user) {
    redirect("/login?next=/profile");
  }

  if (!user.email_confirmed_at) {
    redirect(`/auth/verify?email=${encodeURIComponent(user.email ?? "")}`);
  }

  const {
    data: { session },
  } = await supabase.auth.getSession();

  if (!session?.access_token) {
    redirect("/login");
  }

  let me: MeResponse | null = null;
  try {
    me = await apiRequest<MeResponse>("/v1/me", {
      method: "GET",
      accessToken: session.access_token,
      cache: "no-store",
    });
  } catch {
    redirect("/dashboard");
  }

  if (!me.onboarded || !me.user || !me.profile) {
    redirect("/onboarding");
  }

  if (me.user.verificationStatus !== "verified") {
    redirect("/dashboard");
  }

  return (
    <PortalShell me={me.user} profile={me.profile} activeNav="profile">
      <div className="mx-auto max-w-4xl">
        <p className="text-xs font-semibold uppercase tracking-[0.14em] text-brass">
          {dict.profile.eyebrow}
        </p>
        <h1 className="mt-2 font-heading text-3xl font-semibold text-navy">
          {dict.profile.title}
        </h1>
        <p className="mt-2 text-sm text-ink-muted">{dict.profile.subtitle}</p>

        <ProfileEditorClient initialProfile={me.profile} />
      </div>
    </PortalShell>
  );
}
