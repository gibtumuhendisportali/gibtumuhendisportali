import Link from "next/link";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { getDictionary, type MeResponse, type VenueQrResponse } from "@gibtu/shared";
import { QrCodeCanvas } from "../../../../components/tickets/QrCodeCanvas";
import { ApiClientError, apiRequest } from "../../../../lib/api/client";
import { createServerSupabaseClient } from "../../../../lib/supabase/server";

export const dynamic = "force-dynamic";

export default async function EventVenueQrPage(props: {
  params: Promise<{ eventId: string }>;
}) {
  const { eventId } = await props.params;
  const dict = getDictionary("tr");
  const supabase = await createServerSupabaseClient();

  if (!supabase) {
    redirect(`/login?next=/events/${eventId}/venue-qr`);
  }

  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    redirect(`/login?next=/events/${eventId}/venue-qr`);
  }

  if (!user.email_confirmed_at) {
    redirect("/verify-email");
  }

  const {
    data: { session },
  } = await supabase.auth.getSession();

  if (!session?.access_token) {
    redirect(`/login?next=/events/${eventId}/venue-qr`);
  }

  let meData: MeResponse;
  try {
    meData = await apiRequest<MeResponse>("/v1/me", {
      accessToken: session.access_token,
    });
  } catch (err) {
    if (err instanceof ApiClientError && err.status === 401) {
      redirect(`/login?next=/events/${eventId}/venue-qr`);
    }
    throw err;
  }

  if (!meData.onboarded || !meData.user) {
    redirect("/onboarding");
  }

  if (meData.user.verificationStatus !== "verified") {
    redirect("/dashboard");
  }

  let venueQr: VenueQrResponse;
  try {
    venueQr = await apiRequest<VenueQrResponse>(
      `/v1/events/${encodeURIComponent(eventId)}/venue-qr`,
      { accessToken: session.access_token },
    );
  } catch (err) {
    if (err instanceof ApiClientError && (err.status === 403 || err.status === 404)) {
      redirect("/events");
    }
    throw err;
  }

  const hdrs = await headers();
  const host = hdrs.get("x-forwarded-host") ?? hdrs.get("host") ?? "gibtumuhendisportali.com";
  const proto = hdrs.get("x-forwarded-proto") ?? (host.startsWith("localhost") || host.startsWith("127.0.0.1") ? "http" : "https");
  const checkInUrl = `${proto}://${host}/events/self-check-in?code=${encodeURIComponent(venueQr.checkinCode)}`;

  return (
    <div className="min-h-screen flex flex-col bg-paper text-ink">
      <header className="border-b border-border bg-surface">
        <div className="mx-auto flex max-w-4xl items-center justify-between gap-4 px-6 py-5">
          <Link href="/" className="font-heading text-lg font-semibold tracking-tight text-navy">
            {dict.common.brandName}
          </Link>
          <div className="flex flex-wrap items-center gap-3">
            <Link
              href={`/events/${eventId}/attendees`}
              className="btn-press rounded-lg border border-border bg-paper px-3.5 py-1.5 text-sm font-medium text-navy hover:border-navy"
            >
              {dict.events.attendeesLink}
            </Link>
            <Link
              href="/events"
              className="btn-press rounded-lg border border-border bg-paper px-3.5 py-1.5 text-sm font-medium text-navy hover:border-navy"
            >
              {dict.dashboard.eventsLink}
            </Link>
          </div>
        </div>
      </header>

      <main className="mx-auto w-full max-w-3xl flex-1 px-6 py-10 text-center">
        <p className="text-xs font-medium uppercase tracking-widest text-brass">
          {dict.selfCheckIn.venueQrEyebrow}
        </p>
        <h1 className="mt-2 font-heading text-3xl font-semibold text-navy">
          {venueQr.eventTitle}
        </h1>
        <p className="mx-auto mt-2 max-w-xl text-sm text-muted">
          {dict.selfCheckIn.venueQrHint}
        </p>

        {venueQr.badgeTitle && (
          <p className="mt-4 inline-block border border-brass bg-surface px-3 py-1 text-xs font-medium text-navy">
            {dict.selfCheckIn.badgeAwardedLabel}: {venueQr.badgeTitle}
          </p>
        )}

        <div className="mx-auto mt-8 max-w-sm border border-navy bg-surface p-6 space-y-4">
          <QrCodeCanvas
            token={checkInUrl}
            label={venueQr.eventTitle}
            copyLabel={dict.selfCheckIn.venueQrCodeLabel}
          />
          <div className="border-t border-border pt-4">
            <p className="text-xs uppercase tracking-wide text-muted">
              {dict.selfCheckIn.venueQrCodeLabel}
            </p>
            <p className="mt-1 font-mono text-2xl font-bold tracking-wider text-navy">
              {venueQr.checkinCode}
            </p>
          </div>
        </div>
      </main>
    </div>
  );
}
