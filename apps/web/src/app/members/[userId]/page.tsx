import Image from "next/image";
import Link from "next/link";
import { redirect } from "next/navigation";
import {
  getDictionary,
  type EmploymentStatus,
  type MemberProfileDetail,
  type MeResponse,
} from "@gibtu/shared";
import { PortalShell } from "../../../components/portal/PortalShell";
import { ApiClientError, apiRequest } from "../../../lib/api/client";
import { createServerSupabaseClient } from "../../../lib/supabase/server";

export const dynamic = "force-dynamic";

function avatarKeyToUrl(avatarKey: string | null): string | null {
  if (!avatarKey) return null;
  const parts = avatarKey.split("/");
  if (parts.length !== 3 || parts[0] !== "avatars") return null;
  return `/api/portal/media/avatar/${encodeURIComponent(parts[1] ?? "")}/${encodeURIComponent(parts[2] ?? "")}`;
}

function cvKeyToUrl(cvKey: string | null): string | null {
  if (!cvKey) return null;
  const parts = cvKey.split("/");
  if (parts.length !== 3 || parts[0] !== "cvs") return null;
  return `/api/portal/media/cv/${encodeURIComponent(parts[1] ?? "")}/${encodeURIComponent(parts[2] ?? "")}`;
}

function getEmploymentLabel(
  status: EmploymentStatus | null,
  profileDict: ReturnType<typeof getDictionary>["profile"],
): string | null {
  if (!status) return null;
  const map: Record<EmploymentStatus, string> = {
    working: profileDict.employmentStatusWorking,
    seeking_job: profileDict.employmentStatusSeekingJob,
    seeking_internship: profileDict.employmentStatusSeekingInternship,
    studying: profileDict.employmentStatusStudying,
    entrepreneur: profileDict.employmentStatusEntrepreneur,
    academic: profileDict.employmentStatusAcademic,
  };
  return map[status];
}

export default async function MemberProfilePage(props: {
  params: Promise<{ userId: string }>;
}) {
  const { userId } = await props.params;
  const dict = getDictionary("tr");
  const supabase = await createServerSupabaseClient();

  if (!supabase) {
    redirect(`/login?next=/members/${userId}`);
  }

  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    redirect(`/login?next=/members/${userId}`);
  }

  if (!user.email_confirmed_at) {
    redirect("/verify-email");
  }

  const {
    data: { session },
  } = await supabase.auth.getSession();

  if (!session?.access_token) {
    redirect(`/login?next=/members/${userId}`);
  }

  let meData: MeResponse;
  try {
    meData = await apiRequest<MeResponse>("/v1/me", {
      accessToken: session.access_token,
    });
  } catch (err) {
    if (err instanceof ApiClientError && err.status === 401) {
      redirect(`/login?next=/members/${userId}`);
    }
    throw err;
  }

  if (!meData.onboarded || !meData.user) {
    redirect("/onboarding");
  }

  if (meData.user.verificationStatus !== "verified") {
    redirect("/dashboard");
  }

  let member: MemberProfileDetail;
  try {
    member = await apiRequest<MemberProfileDetail>(
      `/v1/directory/${encodeURIComponent(userId)}`,
      { accessToken: session.access_token },
    );
  } catch (err) {
    if (err instanceof ApiClientError && (err.status === 403 || err.status === 404)) {
      redirect("/directory");
    }
    throw err;
  }

  const avatarUrl = avatarKeyToUrl(member.avatarKey);
  const cvUrl = cvKeyToUrl(member.cvKey);
  const employmentLabel = getEmploymentLabel(member.employmentStatus, dict.profile);

  return (
    <PortalShell
      me={meData.user}
      profile={meData.profile}
      activeNav={meData.user.id === userId ? "profile" : "directory"}
    >
      <div className="mx-auto max-w-4xl space-y-6">
        <div className="flex items-center justify-between gap-3">
          <Link
            href="/directory"
            className="btn-press inline-flex items-center gap-1.5 rounded-full border border-border bg-surface px-4 py-1.5 text-xs font-medium text-navy shadow-sm transition-colors hover:border-navy"
          >
            ← {dict.memberProfile.backToDirectory}
          </Link>
          {meData.user.id === userId && (
            <Link
              href="/profile"
              className="btn-press inline-flex items-center rounded-full bg-navy px-4 py-1.5 text-xs font-semibold text-surface shadow-sm transition-colors hover:bg-navy/90"
            >
              {dict.dashboard.editProfileLink}
            </Link>
          )}
        </div>

        <section className="overflow-hidden rounded-xl border border-border bg-surface shadow-sm">
          <div className="relative h-28 bg-gradient-to-r from-navy via-navy to-[#243b61] px-6 py-4">
            <div className="flex items-center justify-end gap-2">
              <span className="rounded-full border border-surface/25 bg-surface/10 px-3 py-1 text-[11px] font-semibold uppercase tracking-wider text-surface backdrop-blur-sm">
                {member.userType === "alumni"
                  ? dict.dashboard.userTypeAlumni
                  : dict.dashboard.userTypeStudent}
              </span>
              {employmentLabel && (
                <span className="rounded-full border border-brass/60 bg-brass/20 px-3 py-1 text-[11px] font-semibold text-surface backdrop-blur-sm">
                  {employmentLabel}
                </span>
              )}
            </div>
          </div>

          <div className="px-6 pb-6 sm:px-8 sm:pb-8">
            <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
              <div className="-mt-12 flex items-end gap-4">
                {avatarUrl ? (
                  <Image
                    src={avatarUrl}
                    alt={member.fullName}
                    width={96}
                    height={96}
                    unoptimized
                    className="h-24 w-24 shrink-0 rounded-full border-4 border-surface bg-paper object-cover shadow-md"
                  />
                ) : (
                  <div className="flex h-24 w-24 shrink-0 items-center justify-center rounded-full border-4 border-surface bg-paper font-heading text-3xl font-semibold text-navy shadow-md">
                    {member.fullName.charAt(0).toUpperCase()}
                  </div>
                )}
              </div>

              <div className="flex flex-wrap items-center gap-2">
                {member.contactEmail && (
                  <a
                    href={`mailto:${member.contactEmail}`}
                    className="btn-press rounded-full border border-border bg-paper px-3.5 py-1.5 text-xs font-medium text-navy transition-colors hover:border-navy"
                  >
                    E-posta
                  </a>
                )}
                {member.linkedinUrl && (
                  <a
                    href={member.linkedinUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="btn-press rounded-full border border-border bg-paper px-3.5 py-1.5 text-xs font-medium text-navy transition-colors hover:border-navy"
                  >
                    LinkedIn
                  </a>
                )}
                {cvUrl && (
                  <a
                    href={cvUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="btn-press rounded-full bg-navy px-3.5 py-1.5 text-xs font-semibold text-surface transition-colors hover:bg-navy/90"
                  >
                    {dict.memberProfile.downloadCvButton}
                  </a>
                )}
              </div>
            </div>

            <div className="mt-4">
              <h1 className="font-heading text-2xl font-semibold text-navy sm:text-3xl">
                {member.fullName}
              </h1>
              {member.headline && (
                <p className="mt-1 text-sm font-medium text-ink">{member.headline}</p>
              )}
              <div className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-muted">
                <span className="font-medium text-navy">{member.department}</span>
                <span>·</span>
                <span>
                  {member.entryYear}
                  {member.graduationYear ? ` – ${member.graduationYear}` : ""}
                </span>
                {(member.jobTitle || member.company) && (
                  <>
                    <span>·</span>
                    <span className="text-ink">
                      {[member.jobTitle, member.company].filter(Boolean).join(" @ ")}
                    </span>
                  </>
                )}
                {member.city && (
                  <>
                    <span>·</span>
                    <span>{member.city}</span>
                  </>
                )}
              </div>
            </div>

            {member.bio && (
              <p className="mt-5 border-t border-border pt-5 text-sm leading-relaxed text-ink">
                {member.bio}
              </p>
            )}
          </div>
        </section>

        <div className="grid gap-6 md:grid-cols-2">
          <section className="rounded-xl border border-border bg-surface p-6 shadow-sm">
            <h2 className="font-heading text-lg font-semibold text-navy">
              {dict.memberProfile.skillsTitle}
            </h2>
            {member.skills.length === 0 ? (
              <p className="mt-3 text-sm text-muted">—</p>
            ) : (
              <div className="mt-3 flex flex-wrap gap-2">
                {member.skills.map((skill) => (
                  <span
                    key={skill}
                    className="rounded-full border border-border bg-paper px-3 py-1 text-xs font-medium text-navy"
                  >
                    {skill}
                  </span>
                ))}
              </div>
            )}
          </section>

          <section className="rounded-xl border border-border bg-surface p-6 shadow-sm">
            <h2 className="font-heading text-lg font-semibold text-navy">
              {dict.memberProfile.interestsTitle}
            </h2>
            {member.interests.length === 0 ? (
              <p className="mt-3 text-sm text-muted">—</p>
            ) : (
              <div className="mt-3 flex flex-wrap gap-2">
                {member.interests.map((interest) => (
                  <span
                    key={interest}
                    className="rounded-full border border-brass/40 bg-brass/10 px-3 py-1 text-xs font-medium text-navy"
                  >
                    {interest}
                  </span>
                ))}
              </div>
            )}
          </section>
        </div>

        <section className="rounded-xl border border-border bg-surface p-6 shadow-sm">
          <div className="flex items-center justify-between gap-2">
            <h2 className="font-heading text-lg font-semibold text-navy">
              {dict.memberProfile.badgesTitle}
            </h2>
            <span className="rounded-full bg-paper px-2.5 py-0.5 text-xs font-semibold text-navy">
              {member.badges.length}
            </span>
          </div>
          {member.badges.length === 0 ? (
            <p className="mt-3 text-sm text-muted">{dict.memberProfile.noBadges}</p>
          ) : (
            <div className="mt-4 grid gap-3 sm:grid-cols-2">
              {member.badges.map((badge) => (
                <div
                  key={badge.id}
                  className="flex items-start gap-3 rounded-xl border border-brass/40 bg-paper p-4"
                >
                  <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-brass/15 text-base">
                    🏅
                  </span>
                  <div className="min-w-0">
                    <p className="font-heading text-base font-semibold text-navy">
                      {badge.badgeTitle}
                    </p>
                    {badge.badgeDescription && (
                      <p className="mt-1 text-xs text-muted">{badge.badgeDescription}</p>
                    )}
                    <p className="mt-2 text-[11px] font-medium text-brass">
                      {new Date(badge.awardedAt).toLocaleDateString("tr-TR")}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>

        {(cvUrl || member.contactEmail || member.phone || member.linkedinUrl || member.githubUrl || member.websiteUrl) && (
          <section className="grid gap-6 md:grid-cols-2">
            {(member.contactEmail || member.phone || cvUrl) && (
              <div className="space-y-3 rounded-xl border border-border bg-surface p-6 shadow-sm">
                <h2 className="font-heading text-lg font-semibold text-navy">
                  {dict.memberProfile.contactTitle}
                </h2>
                {member.contactEmail && (
                  <p className="text-sm text-ink">
                    <span className="text-muted">E-posta: </span>
                    <a href={`mailto:${member.contactEmail}`} className="font-medium text-navy underline underline-offset-2">
                      {member.contactEmail}
                    </a>
                  </p>
                )}
                {member.phone && (
                  <p className="text-sm text-ink">
                    <span className="text-muted">Telefon: </span>
                    <span className="font-medium text-navy">{member.phone}</span>
                  </p>
                )}
                {cvUrl && (
                  <div className="pt-2">
                    <a
                      href={cvUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="btn-press inline-block rounded-lg bg-navy px-4 py-2 text-xs font-semibold text-surface transition-colors hover:bg-navy/90"
                    >
                      {dict.memberProfile.downloadCvButton}
                    </a>
                  </div>
                )}
              </div>
            )}

            {(member.linkedinUrl || member.githubUrl || member.websiteUrl) && (
              <div className="space-y-3 rounded-xl border border-border bg-surface p-6 shadow-sm">
                <h2 className="font-heading text-lg font-semibold text-navy">
                  {dict.memberProfile.linksTitle}
                </h2>
                <div className="flex flex-wrap gap-2.5 text-sm">
                  {member.linkedinUrl && (
                    <a
                      href={member.linkedinUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="btn-press rounded-full border border-border bg-paper px-4 py-1.5 text-xs font-medium text-navy transition-colors hover:border-navy"
                    >
                      LinkedIn
                    </a>
                  )}
                  {member.githubUrl && (
                    <a
                      href={member.githubUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="btn-press rounded-full border border-border bg-paper px-4 py-1.5 text-xs font-medium text-navy transition-colors hover:border-navy"
                    >
                      GitHub
                    </a>
                  )}
                  {member.websiteUrl && (
                    <a
                      href={member.websiteUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="btn-press rounded-full border border-border bg-paper px-4 py-1.5 text-xs font-medium text-navy transition-colors hover:border-navy"
                    >
                      Web Sitesi
                    </a>
                  )}
                </div>
              </div>
            )}
          </section>
        )}
      </div>
    </PortalShell>
  );
}
