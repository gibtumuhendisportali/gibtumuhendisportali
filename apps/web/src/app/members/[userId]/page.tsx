import Image from "next/image";
import Link from "next/link";
import { redirect } from "next/navigation";
import {
  getDictionary,
  type EmploymentStatus,
  type MemberProfileDetail,
  type MeResponse,
} from "@gibtu/shared";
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
    <div className="min-h-screen flex flex-col bg-paper text-ink">
      <header className="border-b border-border bg-surface">
        <div className="mx-auto flex max-w-4xl items-center justify-between gap-4 px-6 py-5">
          <Link href="/" className="font-heading text-lg font-semibold tracking-tight text-navy">
            {dict.common.brandName}
          </Link>
          <div className="flex flex-wrap items-center gap-3">
            <Link
              href="/directory"
              className="border border-border bg-paper px-3.5 py-1.5 text-sm font-medium text-navy hover:border-navy"
            >
              {dict.memberProfile.backToDirectory}
            </Link>
            <Link
              href="/dashboard"
              className="border border-border bg-paper px-3.5 py-1.5 text-sm font-medium text-navy hover:border-navy"
            >
              {dict.profile.backToDashboard}
            </Link>
          </div>
        </div>
      </header>

      <main className="mx-auto w-full max-w-4xl flex-1 px-6 py-10 space-y-6">
        <section className="border border-border bg-surface p-6 sm:p-8">
          <div className="flex flex-col gap-6 sm:flex-row sm:items-center">
            {avatarUrl ? (
              <Image
                src={avatarUrl}
                alt={member.fullName}
                width={88}
                height={88}
                unoptimized
                className="h-20 w-20 shrink-0 border border-border object-cover"
              />
            ) : (
              <div className="flex h-20 w-20 shrink-0 items-center justify-center border border-border bg-paper font-heading text-2xl font-semibold text-navy">
                {member.fullName.charAt(0).toUpperCase()}
              </div>
            )}

            <div className="min-w-0 flex-1">
              <p className="text-xs font-medium uppercase tracking-widest text-brass">
                {dict.memberProfile.eyebrow} ·{" "}
                {member.userType === "alumni"
                  ? dict.dashboard.userTypeAlumni
                  : dict.dashboard.userTypeStudent}
              </p>
              <h1 className="mt-1 font-heading text-3xl font-semibold text-navy">
                {member.fullName}
              </h1>
              <p className="mt-1 text-sm text-muted">
                {member.department} · {member.entryYear}
                {member.graduationYear ? ` – ${member.graduationYear}` : ""}
              </p>
              {(member.jobTitle || member.company || member.city) && (
                <p className="mt-2 text-sm font-medium text-ink">
                  {[member.jobTitle, member.company, member.city].filter(Boolean).join(" · ")}
                </p>
              )}
              {member.headline && (
                <p className="mt-1 text-sm text-muted">{member.headline}</p>
              )}
            </div>
          </div>

          {employmentLabel && (
            <div className="mt-5 inline-block border border-brass bg-paper px-3 py-1 text-xs font-medium text-navy">
              {dict.memberProfile.employmentLabel}: {employmentLabel}
            </div>
          )}

          {member.bio && (
            <p className="mt-5 border-t border-border pt-5 text-sm leading-relaxed text-ink">
              {member.bio}
            </p>
          )}
        </section>

        <div className="grid gap-6 md:grid-cols-2">
          <section className="border border-border bg-surface p-6">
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
                    className="border border-border bg-paper px-2.5 py-1 text-xs font-medium text-navy"
                  >
                    {skill}
                  </span>
                ))}
              </div>
            )}
          </section>

          <section className="border border-border bg-surface p-6">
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
                    className="border border-brass/50 bg-paper px-2.5 py-1 text-xs font-medium text-navy"
                  >
                    {interest}
                  </span>
                ))}
              </div>
            )}
          </section>
        </div>

        <section className="border border-border bg-surface p-6">
          <h2 className="font-heading text-lg font-semibold text-navy">
            {dict.memberProfile.badgesTitle}
          </h2>
          {member.badges.length === 0 ? (
            <p className="mt-3 text-sm text-muted">{dict.memberProfile.noBadges}</p>
          ) : (
            <div className="mt-4 grid gap-3 sm:grid-cols-2">
              {member.badges.map((badge) => (
                <div key={badge.id} className="border border-brass bg-paper p-4">
                  <p className="font-heading text-base font-semibold text-navy">
                    {badge.badgeTitle}
                  </p>
                  {badge.badgeDescription && (
                    <p className="mt-1 text-xs text-muted">{badge.badgeDescription}</p>
                  )}
                  <p className="mt-2 text-[11px] text-brass">
                    {new Date(badge.awardedAt).toLocaleDateString("tr-TR")}
                  </p>
                </div>
              ))}
            </div>
          )}
        </section>

        {(cvUrl || member.contactEmail || member.phone || member.linkedinUrl || member.githubUrl || member.websiteUrl) && (
          <section className="grid gap-6 md:grid-cols-2">
            {(member.contactEmail || member.phone || cvUrl) && (
              <div className="border border-border bg-surface p-6 space-y-3">
                <h2 className="font-heading text-lg font-semibold text-navy">
                  {dict.memberProfile.contactTitle}
                </h2>
                {member.contactEmail && (
                  <p className="text-sm text-ink">
                    <span className="text-muted">E-posta: </span>
                    <a href={`mailto:${member.contactEmail}`} className="text-navy underline">
                      {member.contactEmail}
                    </a>
                  </p>
                )}
                {member.phone && (
                  <p className="text-sm text-ink">
                    <span className="text-muted">Telefon: </span>
                    <span className="text-navy">{member.phone}</span>
                  </p>
                )}
                {cvUrl && (
                  <div className="pt-2">
                    <a
                      href={cvUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-block border border-navy bg-navy px-4 py-2 text-xs font-medium text-surface hover:bg-navy/90"
                    >
                      {dict.memberProfile.downloadCvButton}
                    </a>
                  </div>
                )}
              </div>
            )}

            {(member.linkedinUrl || member.githubUrl || member.websiteUrl) && (
              <div className="border border-border bg-surface p-6 space-y-3">
                <h2 className="font-heading text-lg font-semibold text-navy">
                  {dict.memberProfile.linksTitle}
                </h2>
                <div className="flex flex-wrap gap-3 text-sm">
                  {member.linkedinUrl && (
                    <a
                      href={member.linkedinUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="border border-border bg-paper px-3 py-1.5 text-navy hover:border-navy"
                    >
                      LinkedIn
                    </a>
                  )}
                  {member.githubUrl && (
                    <a
                      href={member.githubUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="border border-border bg-paper px-3 py-1.5 text-navy hover:border-navy"
                    >
                      GitHub
                    </a>
                  )}
                  {member.websiteUrl && (
                    <a
                      href={member.websiteUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="border border-border bg-paper px-3 py-1.5 text-navy hover:border-navy"
                    >
                      Web Sitesi
                    </a>
                  )}
                </div>
              </div>
            )}
          </section>
        )}
      </main>
    </div>
  );
}
