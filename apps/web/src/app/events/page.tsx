import Link from "next/link";
import { redirect } from "next/navigation";
import {
  getDictionary,
  type EventsListResponse,
  type MeResponse,
} from "@gibtu/shared";
import { EventsClient } from "../../components/events/EventsClient";
import { PortalShell } from "../../components/portal/PortalShell";
import { ApiClientError, apiRequest } from "../../lib/api/client";
import { createServerSupabaseClient } from "../../lib/supabase/server";

export const dynamic = "force-dynamic";

export default async function EventsPage() {
  const dict = getDictionary("tr");
  const supabase = await createServerSupabaseClient();

  if (!supabase) {
    redirect("/login?next=/events");
  }

  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    redirect("/login?next=/events");
  }

  if (!user.email_confirmed_at) {
    redirect("/verify-email");
  }

  const {
    data: { session },
  } = await supabase.auth.getSession();

  if (!session?.access_token) {
    redirect("/login?next=/events");
  }

  let meData: MeResponse;
  try {
    meData = await apiRequest<MeResponse>("/v1/me", {
      accessToken: session.access_token,
    });
  } catch (err) {
    if (err instanceof ApiClientError && err.status === 401) {
      redirect("/login?next=/events");
    }
    throw err;
  }

  if (!meData.onboarded || !meData.user) {
    redirect("/onboarding");
  }

  const isVerifiedMember = meData.user.verificationStatus === "verified";
  if (!isVerifiedMember) {
    redirect("/dashboard");
  }

  const eventsData = await apiRequest<EventsListResponse>("/v1/events", {
    accessToken: session.access_token,
  });

  const canCreatePlatformWide = meData.user.role === "platform_admin";
  const manageableCommunities = meData.user.communityPermissions.map((perm) => ({
    communityId: perm.communityId,
    communityName: perm.communityName,
  }));

  return (
    <PortalShell me={meData.user} profile={meData.profile} activeNav="events">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <p className="text-xs font-medium uppercase tracking-widest text-brass">
            {dict.events.eyebrow}
          </p>
          <h1 className="mt-2 font-heading text-3xl font-semibold text-navy">
            {dict.events.title}
          </h1>
          <p className="mt-2 max-w-2xl text-sm text-muted">{dict.events.subtitle}</p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Link
            href="/tickets"
            className="btn-press rounded-lg border border-border bg-surface px-3.5 py-2 text-xs font-medium text-navy hover:border-navy"
          >
            {dict.dashboard.ticketsLink}
          </Link>
        </div>
      </div>

      <div className="mt-8">
        <EventsClient
          initialEvents={eventsData.items}
          dict={dict.events}
          canCreatePlatformWide={canCreatePlatformWide}
          manageableCommunities={manageableCommunities}
          isVerifiedMember={isVerifiedMember}
        />
      </div>

      <div className="mt-10 flex flex-wrap items-center justify-between gap-4 rounded-xl border border-brass bg-surface p-5 shadow-sm">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.14em] text-brass">QR Katılım</p>
          <p className="mt-1 text-sm text-muted">Etkinlik alanındaki QR kodu okutarak katılımınızı tescil edin.</p>
        </div>
        <Link
          href="/events/self-check-in"
          className="btn-press rounded-lg border border-brass bg-brass px-4 py-2 text-xs font-medium text-navy transition-opacity hover:opacity-90"
        >
          {dict.events.selfCheckInLink}
        </Link>
      </div>
    </PortalShell>
  );
}
