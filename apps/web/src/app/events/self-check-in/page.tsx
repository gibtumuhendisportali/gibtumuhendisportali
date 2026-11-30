import { redirect } from "next/navigation";
import { getDictionary, type MeResponse } from "@gibtu/shared";
import { SelfCheckInClient } from "../../../components/events/SelfCheckInClient";
import { PortalShell } from "../../../components/portal/PortalShell";
import { ApiClientError, apiRequest } from "../../../lib/api/client";
import { createServerSupabaseClient } from "../../../lib/supabase/server";

export const dynamic = "force-dynamic";

export default async function EventSelfCheckInPage(props: {
  searchParams: Promise<{ code?: string }>;
}) {
  const sp = await props.searchParams;
  const initialCode = sp.code ?? "";
  const dict = getDictionary("tr");
  const supabase = await createServerSupabaseClient();

  if (!supabase) {
    redirect(`/login?next=${encodeURIComponent(initialCode ? `/events/self-check-in?code=${initialCode}` : "/events/self-check-in")}`);
  }

  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    redirect(`/login?next=${encodeURIComponent(initialCode ? `/events/self-check-in?code=${initialCode}` : "/events/self-check-in")}`);
  }

  if (!user.email_confirmed_at) {
    redirect("/verify-email");
  }

  const {
    data: { session },
  } = await supabase.auth.getSession();

  if (!session?.access_token) {
    redirect("/login?next=/events/self-check-in");
  }

  let meData: MeResponse;
  try {
    meData = await apiRequest<MeResponse>("/v1/me", {
      accessToken: session.access_token,
    });
  } catch (err) {
    if (err instanceof ApiClientError && err.status === 401) {
      redirect("/login?next=/events/self-check-in");
    }
    throw err;
  }

  if (!meData.onboarded || !meData.user) {
    redirect("/onboarding");
  }

  if (meData.user.verificationStatus !== "verified") {
    redirect("/dashboard");
  }

  return (
    <PortalShell me={meData.user} profile={meData.profile} activeNav="selfCheckIn">
      <div className="mx-auto max-w-3xl">
        <p className="text-xs font-medium uppercase tracking-widest text-brass">
          {dict.selfCheckIn.eyebrow}
        </p>
        <h1 className="mt-2 font-heading text-3xl font-semibold text-navy">
          {dict.selfCheckIn.title}
        </h1>
        <p className="mt-2 max-w-2xl text-sm text-muted">{dict.selfCheckIn.subtitle}</p>

        <div className="mt-8">
          <SelfCheckInClient initialCode={initialCode} dict={dict.selfCheckIn} />
        </div>
      </div>
    </PortalShell>
  );
}
