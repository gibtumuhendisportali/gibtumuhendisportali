import Link from "next/link";
import { redirect } from "next/navigation";
import {
  getDictionary,
  type FeaturedAnnouncement,
  type MeResponse,
} from "@gibtu/shared";
import { AdminAnnouncementClient } from "../../../components/admin/AdminAnnouncementClient";
import { ApiClientError, apiRequest } from "../../../lib/api/client";
import { createServerSupabaseClient } from "../../../lib/supabase/server";

export const dynamic = "force-dynamic";

export default async function AdminAnnouncementPage() {
  const dict = getDictionary("tr");
  const supabase = await createServerSupabaseClient();

  if (!supabase) {
    redirect("/login?next=/admin/announcement");
  }

  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    redirect("/login?next=/admin/announcement");
  }

  if (!user.email_confirmed_at) {
    redirect("/verify-email");
  }

  const {
    data: { session },
  } = await supabase.auth.getSession();

  if (!session?.access_token) {
    redirect("/login?next=/admin/announcement");
  }

  let meData: MeResponse;
  try {
    meData = await apiRequest<MeResponse>("/v1/me", {
      accessToken: session.access_token,
    });
  } catch (err) {
    if (err instanceof ApiClientError && err.status === 401) {
      redirect("/login?next=/admin/announcement");
    }
    throw err;
  }

  if (!meData.onboarded || !meData.user) {
    redirect("/onboarding");
  }

  if (
    meData.user.role !== "platform_admin" ||
    meData.user.verificationStatus !== "verified"
  ) {
    redirect("/dashboard");
  }

  const announcement = await apiRequest<FeaturedAnnouncement>("/v1/admin/announcement", {
    accessToken: session.access_token,
  });

  return (
    <div className="min-h-screen flex flex-col bg-paper text-ink">
      <header className="border-b border-border bg-surface">
        <div className="mx-auto flex max-w-4xl items-center justify-between gap-4 px-6 py-5">
          <Link href="/" className="font-heading text-lg font-semibold tracking-tight text-navy">
            {dict.common.brandName}
          </Link>
          <div className="flex flex-wrap items-center gap-3">
            <Link
              href="/admin/verifications"
              className="btn-press rounded-lg border border-border bg-paper px-3.5 py-1.5 text-sm font-medium text-navy hover:border-navy"
            >
              {dict.dashboard.adminQueueLink}
            </Link>
            <Link
              href="/dashboard"
              className="btn-press rounded-lg border border-border bg-paper px-3.5 py-1.5 text-sm font-medium text-navy hover:border-navy"
            >
              {dict.adminAnnouncement.backToDashboard}
            </Link>
          </div>
        </div>
      </header>

      <main className="mx-auto w-full max-w-4xl flex-1 px-6 py-10">
        <p className="text-xs font-medium uppercase tracking-widest text-brass">
          {dict.adminAnnouncement.eyebrow}
        </p>
        <h1 className="mt-2 font-heading text-3xl font-semibold text-navy">
          {dict.adminAnnouncement.title}
        </h1>
        <p className="mt-2 max-w-2xl text-sm text-muted">
          {dict.adminAnnouncement.subtitle}
        </p>

        <div className="mt-8">
          <AdminAnnouncementClient initial={announcement} dict={dict.adminAnnouncement} />
        </div>
      </main>
    </div>
  );
}
