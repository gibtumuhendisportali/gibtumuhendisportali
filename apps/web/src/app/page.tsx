import Image from "next/image";
import Link from "next/link";
import { redirect } from "next/navigation";
import {
  getDictionary,
  type DirectoryListResponse,
  type EventsListResponse,
  type FeaturedAnnouncement,
  type MeResponse,
  type NetworkFeedResponse,
} from "@gibtu/shared";
import { HomeEventsStripClient } from "@/components/events/HomeEventsStripClient";
import { EditorialPortalVisual } from "@/components/landing/EditorialPortalVisual";
import { ScrollReveal } from "@/components/landing/ScrollReveal";
import { SiteHeader } from "@/components/landing/SiteHeader";
import { NetworkClient } from "@/components/network/NetworkClient";
import { PortalShell } from "@/components/portal/PortalShell";
import { apiRequest } from "@/lib/api/client";
import { createServerSupabaseClient } from "@/lib/supabase/server";

export const dynamic = "force-dynamic";

async function loadFeaturedAnnouncement(
  fallback: FeaturedAnnouncement,
): Promise<FeaturedAnnouncement> {
  try {
    return await apiRequest<FeaturedAnnouncement>("/v1/public/announcement", {
      cache: "no-store",
    });
  } catch {
    return fallback;
  }
}

export default async function HomePage() {
  const dict = getDictionary("tr");
  const announcement = await loadFeaturedAnnouncement({
    isVisible: true,
    eyebrow: dict.landing.featuredEvent.eyebrow,
    dayNumber: "3",
    monthLabel: "Aralık",
    dayCaption: "Dünya Mühendisler Günü",
    statusBadge: dict.landing.featuredEvent.statusBadge,
    title: dict.landing.featuredEvent.title,
    description: dict.landing.featuredEvent.description,
    note: dict.landing.featuredEvent.note,
    ctaLabel: dict.landing.featuredEvent.cta,
    ctaHref: "/register",
    updatedAt: "2026-11-29T00:00:00Z",
  });

  const supabase = await createServerSupabaseClient();
  if (supabase) {
    const {
      data: { user },
    } = await supabase.auth.getUser();

    if (user) {
      if (!user.email_confirmed_at) {
        redirect("/verify-email");
      }

      const {
        data: { session },
      } = await supabase.auth.getSession();

      if (session?.access_token) {
        let meData: MeResponse | null = null;
        try {
          meData = await apiRequest<MeResponse>("/v1/me", {
            accessToken: session.access_token,
          });
        } catch {
          meData = null;
        }

        if (meData) {
          if (!meData.onboarded || !meData.user) {
            redirect("/onboarding");
          }
          if (meData.user.verificationStatus !== "verified") {
            redirect("/dashboard");
          }

          const [feed, eventsData, directoryData] = await Promise.all([
            apiRequest<NetworkFeedResponse>("/v1/network", {
              accessToken: session.access_token,
            }).catch(() => ({ items: [] })),
            apiRequest<EventsListResponse>("/v1/events", {
              accessToken: session.access_token,
            }).catch(() => ({ items: [] })),
            apiRequest<DirectoryListResponse>("/v1/directory?pageSize=4", {
              accessToken: session.access_token,
            }).catch(() => ({ items: [], total: 0, page: 1, pageSize: 4 })),
          ]);

          const isPlatformAdmin = meData.user.role === "platform_admin";
          const isOrganizer =
            isPlatformAdmin || meData.user.communityPermissions.length > 0;
          const upcomingEvents = eventsData.items.slice(0, 4);

          const p = meData.profile;
          const profileChecks = [
            Boolean(p?.headline || p?.jobTitle),
            Boolean(p?.bio),
            (p?.skills.length ?? 0) > 0,
            (p?.interests.length ?? 0) > 0,
            Boolean(p?.cvKey),
            Boolean(p?.linkedinUrl || p?.githubUrl || p?.contactEmail),
          ];
          const completedSteps = profileChecks.filter(Boolean).length;
          const profileCompletionPct = Math.round(
            (completedSteps / profileChecks.length) * 100,
          );

          return (
            <PortalShell me={meData.user} profile={meData.profile} activeNav="feed">
              {announcement.isVisible && (
                <section className="mb-8 rounded-xl border border-navy bg-navy p-5 text-paper shadow-sm sm:p-6">
                  <div className="flex flex-col justify-between gap-4 md:flex-row md:items-center">
                    <div>
                      <span className="inline-block rounded-full border border-brass/50 px-3 py-0.5 text-[11px] font-semibold uppercase tracking-[0.14em] text-brass">
                        {announcement.eyebrow} · {announcement.dayNumber} {announcement.monthLabel}
                      </span>
                      <h2 className="mt-2 font-heading text-xl font-semibold text-paper sm:text-2xl">
                        {announcement.title}
                      </h2>
                      <p className="mt-1.5 max-w-3xl text-sm text-paper/80">
                        {announcement.description}
                      </p>
                    </div>
                    <Link
                      href="/events"
                      className="btn-press shrink-0 rounded-lg border border-brass bg-brass px-4 py-2.5 text-center text-xs font-semibold text-navy hover:opacity-90"
                    >
                      {dict.dashboard.eventsLink} →
                    </Link>
                  </div>
                </section>
              )}

              <div className="grid gap-8 lg:grid-cols-12">
                <div className="lg:col-span-8 space-y-8">
                  <HomeEventsStripClient
                    initialEvents={upcomingEvents}
                    dict={dict.events}
                  />

                  <div>
                    <div className="mb-5">
                      <p className="text-xs font-medium uppercase tracking-widest text-brass">
                        {dict.network.eyebrow}
                      </p>
                      <h1 className="mt-1 font-heading text-2xl font-semibold text-navy sm:text-3xl">
                        {dict.network.title}
                      </h1>
                      <p className="mt-1 text-sm text-muted">{dict.network.subtitle}</p>
                    </div>

                    <NetworkClient
                      initialPosts={feed.items}
                      dict={dict.network}
                      dashboardDict={dict.dashboard}
                    />
                  </div>
                </div>

                <aside className="space-y-6 lg:col-span-4">
                  {/* Profile & Completeness Card */}
                  <section className="rounded-xl border border-border bg-surface p-5 shadow-sm space-y-4">
                    <div className="flex items-center gap-3.5">
                      <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-navy font-heading text-lg font-semibold text-paper">
                        {(p?.fullName ?? meData.user.email).charAt(0).toUpperCase()}
                      </div>
                      <div className="min-w-0 flex-1">
                        <p className="text-[11px] font-semibold uppercase tracking-widest text-brass">
                          {p?.userType === "alumni"
                            ? dict.dashboard.userTypeAlumni
                            : dict.dashboard.userTypeStudent}
                        </p>
                        <h2 className="truncate font-heading text-lg font-semibold text-navy">
                          {p?.fullName ?? meData.user.email}
                        </h2>
                      </div>
                    </div>

                    {p && (
                      <p className="text-xs text-muted">
                        {p.department} · {p.entryYear}
                        {p.graduationYear ? ` – ${p.graduationYear}` : ""}
                      </p>
                    )}

                    <div className="rounded-lg bg-paper p-3 space-y-2">
                      <div className="flex items-center justify-between text-xs">
                        <span className="font-medium text-navy">Profil Doluluğu</span>
                        <span className="font-semibold text-brass">{profileCompletionPct}%</span>
                      </div>
                      <div className="h-1.5 w-full overflow-hidden rounded-full bg-border">
                        <div
                          className="h-full bg-navy transition-all"
                          style={{ width: `${profileCompletionPct}%` }}
                        />
                      </div>
                      {profileCompletionPct < 100 && (
                        <p className="text-[11px] text-muted">
                          Beceri, ilgi alanı veya CV ekleyerek ağda daha kolay bulunun.
                        </p>
                      )}
                    </div>

                    <div className="flex flex-wrap gap-2">
                      <Link
                        href={`/members/${meData.user.id}`}
                        className="btn-press rounded-lg bg-navy px-3 py-1.5 text-xs font-medium text-surface"
                      >
                        Profilim & Rozetlerim
                      </Link>
                      <Link
                        href="/profile"
                        className="btn-press rounded-lg border border-border bg-paper px-3 py-1.5 text-xs font-medium text-navy hover:border-navy"
                      >
                        {dict.dashboard.editProfileLink}
                      </Link>
                      <Link
                        href="/tickets"
                        className="btn-press rounded-lg border border-border bg-paper px-3 py-1.5 text-xs font-medium text-navy hover:border-navy"
                      >
                        {dict.dashboard.ticketsLink}
                      </Link>
                    </div>
                  </section>

                  {/* Network Discovery Card */}
                  <section className="rounded-xl border border-border bg-surface p-5 shadow-sm space-y-3">
                    <div className="flex items-center justify-between">
                      <h2 className="font-heading text-lg font-semibold text-navy">
                        Mezun & Öğrenci Ağı
                      </h2>
                      <Link href="/directory" className="text-xs font-medium text-brass hover:underline">
                        Tümü ({directoryData.total}) →
                      </Link>
                    </div>
                    {directoryData.items.length === 0 ? (
                      <p className="text-xs text-muted">
                        Profilinizi dizinde görünür yaparak ağda yer alabilirsiniz.
                      </p>
                    ) : (
                      <div className="space-y-3">
                        {directoryData.items.map((m) => (
                          <Link
                            key={m.userId}
                            href={`/members/${m.userId}`}
                            className="flex items-center gap-3 rounded-lg border border-transparent p-2 transition-colors hover:border-border hover:bg-paper"
                          >
                            <div
                              className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-xs font-semibold ${
                                m.userType === "alumni"
                                  ? "bg-navy text-paper"
                                  : "border border-brass bg-paper text-navy"
                              }`}
                            >
                              {m.fullName.charAt(0).toUpperCase()}
                            </div>
                            <div className="min-w-0 flex-1">
                              <div className="flex items-center justify-between gap-2">
                                <p className="truncate font-heading text-sm font-semibold text-navy">
                                  {m.fullName}
                                </p>
                                <span className="shrink-0 rounded-full bg-brass/15 px-2 py-0.5 text-[10px] font-semibold text-navy">
                                  {m.userType === "alumni"
                                    ? dict.dashboard.userTypeAlumni
                                    : dict.dashboard.userTypeStudent}
                                </span>
                              </div>
                              <p className="truncate text-xs text-muted">
                                {m.jobTitle || m.headline || m.department}
                              </p>
                            </div>
                          </Link>
                        ))}
                      </div>
                    )}
                  </section>

                  {/* Founding Communities & Badges Info */}
                  <section className="rounded-xl border border-border bg-surface p-5 shadow-sm space-y-2.5">
                    <p className="text-[11px] font-semibold uppercase tracking-widest text-brass">
                      Kurucu Topluluklar
                    </p>
                    <h2 className="font-heading text-base font-semibold text-navy">
                      YAZEK &amp; REP
                    </h2>
                    <p className="text-xs leading-relaxed text-muted">
                      Etkinliklerde salondaki QR kodu okutarak katılımınızı tescilleyin ve profilinizde sergilenecek etkinlik rozetleri kazanın.
                    </p>
                    <Link
                      href="/events/self-check-in"
                      className="btn-press inline-block rounded-lg border border-brass bg-paper px-3 py-1.5 text-xs font-medium text-navy hover:bg-brass/10"
                    >
                      QR ile Katılım Tescille →
                    </Link>
                  </section>

                  {isOrganizer && (
                    <section className="rounded-xl border border-brass bg-surface p-5 shadow-sm space-y-3">
                      <h2 className="font-heading text-lg font-semibold text-navy">
                        Yönetim Araçları
                      </h2>
                      <div className="flex flex-col gap-2">
                        <Link
                          href="/events"
                          className="btn-press rounded-lg border border-border bg-paper px-3 py-2 text-xs font-medium text-navy hover:border-navy"
                        >
                          Etkinlik & Salon QR Yönetimi
                        </Link>
                        <Link
                          href="/check-in"
                          className="btn-press rounded-lg border border-border bg-paper px-3 py-2 text-xs font-medium text-navy hover:border-navy"
                        >
                          {dict.dashboard.checkInLink}
                        </Link>
                        {isPlatformAdmin && (
                          <>
                            <Link
                              href="/admin/verifications"
                              className="btn-press rounded-lg border border-border bg-paper px-3 py-2 text-xs font-medium text-navy hover:border-navy"
                            >
                              {dict.dashboard.adminQueueLink}
                            </Link>
                            <Link
                              href="/admin/communities"
                              className="btn-press rounded-lg border border-border bg-paper px-3 py-2 text-xs font-medium text-navy hover:border-navy"
                            >
                              {dict.dashboard.adminCommunitiesLink}
                            </Link>
                            <Link
                              href="/admin/announcement"
                              className="btn-press rounded-lg border border-border bg-paper px-3 py-2 text-xs font-medium text-navy hover:border-navy"
                            >
                              {dict.dashboard.adminAnnouncementLink}
                            </Link>
                          </>
                        )}
                      </div>
                    </section>
                  )}
                </aside>
              </div>
            </PortalShell>
          );
        }
      }
    }
  }

  return (
    <div id="ana-sayfa" className="min-h-screen flex flex-col bg-paper text-ink">
      <SiteHeader />
      <ScrollReveal />

      <main className="flex-1 overflow-x-clip">
        {/* 1. Asimetrik Editoryal Hero */}
        <section className="editorial-grid-bg border-b border-border">
          <div className="mx-auto grid max-w-6xl gap-10 px-4 py-10 sm:px-6 sm:py-14 lg:grid-cols-12 lg:items-center lg:gap-14 lg:py-20">
            <div data-reveal="left" className="lg:col-span-7">
              <div className="inline-flex items-center gap-2.5 border-b border-brass pb-2">
                <span className="text-[11px] font-semibold uppercase tracking-[0.16em] text-brass">
                  {dict.common.phaseZeroBadge}
                </span>
              </div>

              <h1 className="mt-5 font-heading text-3xl font-semibold leading-[1.12] tracking-[-0.02em] text-navy sm:text-5xl lg:text-[3.35rem]">
                {dict.landing.headline}
              </h1>
              <p className="mt-5 max-w-2xl text-base leading-relaxed text-ink-muted sm:text-lg">
                {dict.landing.lead}
              </p>

              <div className="mt-8 flex flex-col gap-3 sm:flex-row sm:flex-wrap sm:items-center sm:gap-4">
                <Link
                  href="/register"
                  className="rounded-lg btn-press w-full border border-navy bg-navy px-7 py-3.5 text-center text-sm font-medium text-paper hover:opacity-90 sm:w-auto"
                >
                  {dict.landing.primaryCta}
                </Link>
                <Link
                  href="/login"
                  className="rounded-lg btn-press w-full border border-navy bg-surface px-7 py-3.5 text-center text-sm font-medium text-navy hover:bg-navy hover:text-paper sm:w-auto"
                >
                  {dict.landing.secondaryCta}
                </Link>
                <a
                  href="#moduller"
                  className="pt-1 text-center text-sm font-medium text-ink-muted underline underline-offset-4 hover:text-navy sm:ml-2 sm:pt-0 sm:text-left"
                >
                  {dict.landing.exploreLink}
                </a>
              </div>

              {/* Öğrenci <-> Mezun Köprüsü */}
              <div className="mt-10 grid gap-6 border-t border-border pt-7 sm:grid-cols-2">
                <div>
                  <p className="text-xs font-semibold uppercase tracking-[0.14em] text-brass">
                    {dict.landing.bridge.studentTitle}
                  </p>
                  <p className="mt-1.5 text-sm leading-relaxed text-ink-muted">
                    {dict.landing.bridge.studentBody}
                  </p>
                </div>
                <div className="sm:border-l sm:border-border sm:pl-6">
                  <p className="text-xs font-semibold uppercase tracking-[0.14em] text-brass">
                    {dict.landing.bridge.alumniTitle}
                  </p>
                  <p className="mt-1.5 text-sm leading-relaxed text-ink-muted">
                    {dict.landing.bridge.alumniBody}
                  </p>
                </div>
              </div>
            </div>

            <div
              data-reveal="right"
              style={{ "--reveal-delay": "120ms" } as React.CSSProperties}
              className="lg:col-span-5"
            >
              <EditorialPortalVisual />
            </div>
          </div>
        </section>

        {/* 2. Portal Modülleri — Kartsız, Çizgili Editoryal Prospektüs Düzeni */}
        <section id="moduller" className="border-b border-border bg-surface py-12 sm:py-16 lg:py-20">
          <div className="mx-auto max-w-6xl px-4 sm:px-6">
            <div className="flex flex-col justify-between gap-4 pb-8 md:flex-row md:items-end">
              <div className="max-w-2xl">
                <p className="text-xs font-semibold uppercase tracking-[0.15em] text-brass">
                  01 — {dict.nav.network}
                </p>
                <h2 className="mt-2 font-heading text-2xl font-semibold tracking-tight text-navy sm:text-3xl">
                  {dict.landing.modulesHeading}
                </h2>
              </div>
              <p className="max-w-md text-sm leading-relaxed text-ink-muted">
                {dict.landing.modulesSubheading}
              </p>
            </div>

            <div className="mt-6 grid gap-10 md:grid-cols-3 md:gap-8">
              {dict.landing.modules.map((mod, i) => (
                <article
                  key={mod.index}
                  data-reveal="right"
                  style={{ "--reveal-delay": `${i * 120}ms` } as React.CSSProperties}
                  className="border-t-2 border-navy pt-6"
                >
                  <span className="text-xs font-semibold tracking-[0.16em] text-brass">
                    {mod.index}
                  </span>
                  <h3 className="mt-3 font-heading text-xl font-semibold text-navy">
                    {mod.title}
                  </h3>
                  <p className="mt-3 text-sm leading-relaxed text-ink-muted">
                    {mod.description}
                  </p>
                </article>
              ))}
            </div>
          </div>
        </section>

        {/* 3. Üyelik Süreci — İki Sütunlu Defter (Ledger) Akışı */}
        <section id="uyelik-sureci" className="border-b border-border py-12 sm:py-16 lg:py-20">
          <div className="mx-auto grid max-w-6xl gap-10 px-4 sm:px-6 lg:grid-cols-12 lg:gap-14">
            <div data-reveal="left" className="lg:col-span-5">
              <p className="text-xs font-semibold uppercase tracking-[0.15em] text-brass">
                02 — {dict.landing.processHeading}
              </p>
              <h2 className="mt-2 font-heading text-2xl font-semibold tracking-tight text-navy sm:text-3xl">
                {dict.landing.processHeading}
              </h2>
              <p className="mt-3 text-sm leading-relaxed text-ink-muted sm:text-base">
                {dict.landing.processSubheading}
              </p>
              <p className="mt-6 border-l-2 border-brass pl-4 text-xs leading-relaxed text-ink-muted">
                {dict.common.institutionNotice}
              </p>
            </div>

            <ol className="divide-y divide-border border-y border-border lg:col-span-7">
              {dict.landing.processSteps.map((step, i) => (
                <li
                  key={step.step}
                  data-reveal="right"
                  style={{ "--reveal-delay": `${i * 100}ms` } as React.CSSProperties}
                  className="grid gap-2 py-6 sm:grid-cols-12 sm:items-baseline sm:gap-6"
                >
                  <span className="text-xs font-semibold uppercase tracking-[0.14em] text-brass sm:col-span-3">
                    {step.step}
                  </span>
                  <div className="sm:col-span-9">
                    <h3 className="font-heading text-lg font-semibold text-navy">
                      {step.title}
                    </h3>
                    <p className="mt-1.5 text-sm leading-relaxed text-ink-muted">
                      {step.description}
                    </p>
                  </div>
                </li>
              ))}
            </ol>
          </div>
        </section>

        {/* 4. Kurucu Katkı Sağlayan Topluluklar */}
        <section id="kurucu-topluluklar" className="border-b border-border bg-surface py-12 sm:py-16 lg:py-20">
          <div className="mx-auto max-w-6xl px-4 sm:px-6">
            <div className="max-w-3xl">
              <p className="text-xs font-semibold uppercase tracking-[0.15em] text-brass">
                03 — {dict.nav.about}
              </p>
              <h2 className="mt-2 font-heading text-2xl font-semibold tracking-tight text-navy sm:text-3xl">
                {dict.landing.foundingHeading}
              </h2>
              <p className="mt-3 text-sm leading-relaxed text-ink-muted sm:text-base">
                {dict.landing.foundingDescription}
              </p>
            </div>

            <div className="mt-10 grid gap-8 md:grid-cols-2">
              <article
                data-reveal="left"
                className="flex flex-col gap-5 border border-border bg-paper p-6 sm:flex-row sm:items-start sm:p-7"
              >
                <div className="h-24 w-24 shrink-0 overflow-hidden rounded-full border border-border bg-navy">
                  <Image
                    src="/brand/yazek-logo.jpg"
                    alt="YAZEK — GİBTÜ Yapay Zeka Öğrenci Topluluğu Logosu"
                    width={1024}
                    height={1024}
                    className="h-full w-full object-cover"
                  />
                </div>
                <div>
                  <p className="text-xs font-semibold uppercase tracking-[0.14em] text-brass">
                    {dict.landing.communities.yazekRole}
                  </p>
                  <h3 className="mt-1.5 font-heading text-2xl font-semibold text-navy">
                    {dict.landing.communities.yazekName}
                  </h3>
                  <p className="mt-0.5 text-sm font-medium text-sage">
                    {dict.landing.communities.yazekDescription}
                  </p>
                  <p className="mt-3 text-sm leading-relaxed text-ink-muted">
                    {dict.landing.communities.yazekFocus}
                  </p>
                </div>
              </article>

              <article
                data-reveal="right"
                style={{ "--reveal-delay": "120ms" } as React.CSSProperties}
                className="flex flex-col gap-5 border border-border bg-paper p-6 sm:flex-row sm:items-start sm:p-7"
              >
                <div className="flex h-28 w-28 shrink-0 items-center justify-center">
                  <Image
                    src="/brand/rep-logo.png"
                    alt="REP Kulübü Logosu"
                    width={258}
                    height={203}
                    className="h-full w-full object-contain"
                  />
                </div>
                <div>
                  <p className="text-xs font-semibold uppercase tracking-[0.14em] text-brass">
                    {dict.landing.communities.repRole}
                  </p>
                  <h3 className="mt-1.5 font-heading text-2xl font-semibold text-navy">
                    {dict.landing.communities.repName}
                  </h3>
                  <p className="mt-0.5 text-sm font-medium text-sage">
                    {dict.landing.communities.repDescription}
                  </p>
                  <p className="mt-3 text-sm leading-relaxed text-ink-muted">
                    {dict.landing.communities.repFocus}
                  </p>
                </div>
              </article>
            </div>

            <p className="mt-8 border-l-2 border-sage pl-4 text-sm leading-relaxed text-ink-muted">
              {dict.landing.foundingGovernanceNote}
            </p>
          </div>
        </section>

        {/* 5. Dinamik Öne Çıkan Duyuru / Etkinlik Tanıtım Alanı */}
        <section id="etkinlikler" className="border-b border-border py-12 sm:py-16 lg:py-20">
          <div className="mx-auto max-w-6xl px-4 sm:px-6">
            <div className="mb-8 max-w-3xl">
              <p className="text-xs font-semibold uppercase tracking-[0.15em] text-brass">
                04 — {dict.nav.events}
              </p>
              <h2 className="mt-2 font-heading text-2xl font-semibold tracking-tight text-navy sm:text-3xl">
                {dict.landing.featuredEvent.heading}
              </h2>
            </div>
            {!announcement.isVisible ? (
              <div
                data-reveal="up"
                className="rounded-xl border border-border bg-surface px-6 py-10 text-center sm:px-10"
              >
                <p className="text-4xl" aria-hidden="true">
                  🌤️
                </p>
                <h3 className="mt-4 font-heading text-xl font-semibold text-navy">
                  {dict.landing.featuredEvent.emptyTitle}
                </h3>
                <p className="mx-auto mt-3 max-w-xl text-sm leading-relaxed text-ink-muted">
                  {dict.landing.featuredEvent.emptyBody}
                </p>
              </div>
            ) : (
              <div
                data-reveal="up"
                className="grid border border-navy bg-navy text-paper lg:grid-cols-12"
              >
                <div className="flex flex-col justify-between border-b border-paper/20 p-7 sm:p-8 lg:col-span-4 lg:border-b-0 lg:border-r lg:p-10">
                  <span className="text-xs font-semibold uppercase tracking-[0.16em] text-brass">
                    {announcement.eyebrow}
                  </span>
                  <div className="my-6 sm:my-8">
                    <p className="font-heading text-5xl font-semibold tracking-tight text-paper sm:text-6xl">
                      {announcement.dayNumber}
                    </p>
                    <p className="mt-1 font-heading text-xl font-semibold uppercase tracking-[0.14em] text-brass">
                      {announcement.monthLabel}
                    </p>
                    <p className="mt-3 text-xs uppercase tracking-[0.14em] text-paper/70">
                      {announcement.dayCaption}
                    </p>
                  </div>
                  <div className="h-px w-16 bg-brass/70" aria-hidden="true" />
                </div>

                <div className="flex flex-col justify-between p-7 sm:p-8 lg:col-span-8 lg:p-10">
                  <div>
                    <span className="inline-block border border-brass/60 px-3 py-1 text-xs font-medium text-brass">
                      {announcement.statusBadge}
                    </span>
                    <h2 className="mt-5 font-heading text-2xl font-semibold tracking-tight text-paper sm:text-3xl">
                      {announcement.title}
                    </h2>
                    <p className="mt-4 max-w-2xl text-base leading-relaxed text-paper/85">
                      {announcement.description}
                    </p>
                    {announcement.note && (
                      <p className="mt-4 max-w-2xl border-l-2 border-brass/60 pl-4 text-xs leading-relaxed text-paper/70">
                        {announcement.note}
                      </p>
                    )}
                  </div>

                  <div className="mt-8">
                    {announcement.ctaHref.startsWith("/") ? (
                      <Link
                        href={announcement.ctaHref}
                        className="btn-press rounded-lg inline-block w-full border border-brass bg-brass px-6 py-3 text-center text-sm font-medium text-navy transition-opacity hover:opacity-90 sm:w-auto"
                      >
                        {announcement.ctaLabel}
                      </Link>
                    ) : (
                      <a
                        href={announcement.ctaHref}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="btn-press rounded-lg inline-block w-full border border-brass bg-brass px-6 py-3 text-center text-sm font-medium text-navy transition-opacity hover:opacity-90 sm:w-auto"
                      >
                        {announcement.ctaLabel}
                      </a>
                    )}
                  </div>
                </div>
              </div>
            )}
          </div>
        </section>
      </main>

      {/* 6. Kurumsal Footer ve KVKK Bağlantıları */}
      <footer className="bg-surface">
        <div className="mx-auto max-w-6xl px-4 py-12 sm:px-6">
          <div className="grid gap-10 md:grid-cols-12">
            <div className="md:col-span-5">
              <Image
                src="/brand/gibtu-logo.png"
                alt="Gaziantep İslam Bilim ve Teknoloji Üniversitesi Logosu"
                width={1024}
                height={490}
                className="h-10 w-auto object-contain"
              />
              <p className="mt-4 font-heading text-base font-semibold text-navy">
                {dict.common.brandName}
              </p>
              <p className="mt-2 max-w-sm text-sm leading-relaxed text-ink-muted">
                {dict.landing.footer.aboutText}
              </p>
            </div>

            <div className="md:col-span-2">
              <h3 className="text-xs font-semibold uppercase tracking-[0.14em] text-navy">
                {dict.landing.footer.navigationHeading}
              </h3>
              <ul className="mt-3 space-y-2 text-sm text-ink-muted">
                <li>
                  <a href="#ana-sayfa" className="hover:text-navy">
                    {dict.nav.home}
                  </a>
                </li>
                <li>
                  <a href="#moduller" className="hover:text-navy">
                    {dict.nav.network}
                  </a>
                </li>
                <li>
                  <a href="#kurucu-topluluklar" className="hover:text-navy">
                    {dict.nav.about}
                  </a>
                </li>
                <li>
                  <a href="#etkinlikler" className="hover:text-navy">
                    {dict.nav.events}
                  </a>
                </li>
              </ul>
            </div>

            <div className="md:col-span-2">
              <h3 className="text-xs font-semibold uppercase tracking-[0.14em] text-navy">
                {dict.landing.footer.accountHeading}
              </h3>
              <ul className="mt-3 space-y-2 text-sm text-ink-muted">
                <li>
                  <Link href="/login" className="hover:text-navy">
                    {dict.common.login}
                  </Link>
                </li>
                <li>
                  <Link href="/register" className="hover:text-navy">
                    {dict.common.register}
                  </Link>
                </li>
              </ul>
            </div>

            <div className="md:col-span-3">
              <h3 className="text-xs font-semibold uppercase tracking-[0.14em] text-navy">
                {dict.landing.footer.privacyHeading}
              </h3>
              <p className="mt-3 text-xs leading-relaxed text-ink-muted">
                {dict.landing.footer.privacySummary}
              </p>
              <Link
                href="/kvkk"
                className="mt-3 inline-block text-xs font-medium text-navy underline underline-offset-4 hover:text-brass"
              >
                {dict.landing.footer.kvkkLink}
              </Link>
            </div>
          </div>

          <div className="mt-10 border-t border-border pt-6 text-xs text-ink-muted">
            {dict.landing.footer.copyright}
          </div>
        </div>
      </footer>
    </div>
  );
}
