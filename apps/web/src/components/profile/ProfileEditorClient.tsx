"use client";

import { useState, type ChangeEvent, type FormEvent } from "react";
import Image from "next/image";
import {
  EMPLOYMENT_STATUSES,
  getDictionary,
  profileUpdateSchema,
  type EmploymentStatus,
  type MeResponse,
} from "@gibtu/shared";
import { portalFetch, toastTechnicalError } from "@/components/toast/feedback";
import { useToast } from "@/components/toast/ToastProvider";
import { FloatingLabelInput } from "@/components/forms/FloatingLabelInput";
import { BurstCheckbox } from "@/components/forms/BurstCheckbox";

const dict = getDictionary("tr");

function avatarKeyToUrl(avatarKey: string | null): string | null {
  if (!avatarKey) return null;
  // avatars/{userId}/{filename} -> /api/portal/media/avatar/{userId}/{filename}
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

interface ProfileEditorClientProps {
  initialProfile: NonNullable<MeResponse["profile"]>;
}

export function ProfileEditorClient({ initialProfile }: ProfileEditorClientProps) {
  const [fullName, setFullName] = useState(initialProfile.fullName);
  const [headline, setHeadline] = useState(initialProfile.headline ?? "");
  const [company, setCompany] = useState(initialProfile.company ?? "");
  const [jobTitle, setJobTitle] = useState(initialProfile.jobTitle ?? "");
  const [employmentStatus, setEmploymentStatus] = useState<string>(
    initialProfile.employmentStatus ?? "",
  );
  const [city, setCity] = useState(initialProfile.city ?? "");
  const [bio, setBio] = useState(initialProfile.bio ?? "");
  const [skillsText, setSkillsText] = useState(initialProfile.skills.join(", "));
  const [interestsText, setInterestsText] = useState(initialProfile.interests.join(", "));
  const [contactEmail, setContactEmail] = useState(initialProfile.contactEmail ?? "");
  const [phone, setPhone] = useState(initialProfile.phone ?? "");
  const [linkedinUrl, setLinkedinUrl] = useState(initialProfile.linkedinUrl ?? "");
  const [githubUrl, setGithubUrl] = useState(initialProfile.githubUrl ?? "");
  const [websiteUrl, setWebsiteUrl] = useState(initialProfile.websiteUrl ?? "");

  const [directoryVisible, setDirectoryVisible] = useState(initialProfile.directoryVisible);
  const [showContactInfo, setShowContactInfo] = useState(initialProfile.showContactInfo);
  const [showProfessionalLinks, setShowProfessionalLinks] = useState(
    initialProfile.showProfessionalLinks,
  );
  const [showCv, setShowCv] = useState(initialProfile.showCv);

  const [avatarKey, setAvatarKey] = useState<string | null>(initialProfile.avatarKey);
  const [avatarBusy, setAvatarBusy] = useState(false);
  const [cvKey, setCvKey] = useState<string | null>(initialProfile.cvKey);
  const [cvBusy, setCvBusy] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const toast = useToast();

  const avatarUrl = avatarKeyToUrl(avatarKey);
  const cvUrl = cvKeyToUrl(cvKey);

  async function handleAvatarUpload(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    if (!file) return;
    setAvatarBusy(true);

    try {
      const formData = new FormData();
      formData.append("file", file);

      const response = await portalFetch(toast, "/api/portal/profile/avatar", {
        method: "POST",
        body: formData,
      });
      if (!response) return;

      const body = (await response.json()) as { avatarKey?: string | null };
      if (!body.avatarKey) {
        toastTechnicalError(toast);
        return;
      }

      setAvatarKey(body.avatarKey);
      toast.success(dict.profile.avatarSuccess);
    } catch {
      toastTechnicalError(toast);
    } finally {
      setAvatarBusy(false);
      event.target.value = "";
    }
  }

  async function handleAvatarRemove() {
    setAvatarBusy(true);

    try {
      const response = await portalFetch(toast, "/api/portal/profile/avatar", {
        method: "DELETE",
      });
      if (!response) return;
      setAvatarKey(null);
      toast.success(dict.profile.avatarRemoved);
    } catch {
      toastTechnicalError(toast);
    } finally {
      setAvatarBusy(false);
    }
  }

  async function handleCvUpload(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    if (!file) return;
    setCvBusy(true);

    try {
      const formData = new FormData();
      formData.append("file", file);

      const response = await portalFetch(toast, "/api/portal/profile/cv", {
        method: "POST",
        body: formData,
      });
      if (!response) return;

      const body = (await response.json()) as { cvKey?: string | null };
      if (!body.cvKey) {
        toastTechnicalError(toast);
        return;
      }

      setCvKey(body.cvKey);
      toast.success(dict.profile.cvSuccess);
    } catch {
      toastTechnicalError(toast);
    } finally {
      setCvBusy(false);
      event.target.value = "";
    }
  }

  async function handleCvRemove() {
    setCvBusy(true);

    try {
      const response = await portalFetch(toast, "/api/portal/profile/cv", {
        method: "DELETE",
      });
      if (!response) return;
      setCvKey(null);
      toast.success(dict.profile.cvRemoved);
    } catch {
      toastTechnicalError(toast);
    } finally {
      setCvBusy(false);
    }
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    const skills = skillsText
      .split(",")
      .map((s) => s.trim())
      .filter(Boolean);

    const interests = interestsText
      .split(",")
      .map((s) => s.trim())
      .filter(Boolean);

    const parsed = profileUpdateSchema.safeParse({
      fullName,
      headline,
      company,
      jobTitle,
      employmentStatus: employmentStatus === "" ? null : (employmentStatus as EmploymentStatus),
      city,
      bio,
      skills,
      interests,
      contactEmail,
      phone,
      linkedinUrl,
      githubUrl,
      websiteUrl,
      directoryVisible,
      showContactInfo,
      showProfessionalLinks,
      showCv,
    });

    if (!parsed.success) {
      toast.warning(parsed.error.issues[0]?.message ?? dict.auth.genericError);
      return;
    }

    setIsSaving(true);
    try {
      const response = await portalFetch(toast, "/api/portal/profile", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(parsed.data),
      });
      if (!response) return;

      toast.success(dict.profile.saveSuccess);
    } catch {
      toastTechnicalError(toast);
    } finally {
      setIsSaving(false);
    }
  }

  return (
    <div className="mt-8 space-y-8">
      {/* Avatar Section */}
      <section className="border border-border bg-surface p-6">
        <h2 className="font-heading text-lg font-semibold text-navy">
          {dict.profile.avatarSectionTitle}
        </h2>
        <div className="mt-4 flex flex-col gap-5 sm:flex-row sm:items-center">
          <div className="flex h-20 w-20 shrink-0 items-center justify-center overflow-hidden border border-border bg-paper text-lg font-semibold text-navy">
            {avatarUrl ? (
              <Image
                src={avatarUrl}
                alt={fullName}
                width={80}
                height={80}
                unoptimized
                className="h-full w-full object-cover"
              />
            ) : (
              <span>{fullName.slice(0, 1).toUpperCase()}</span>
            )}
          </div>
          <div className="space-y-3">
            <p className="text-xs text-ink-muted">{dict.profile.avatarHint}</p>
            <div className="flex flex-wrap items-center gap-3">
              <label className="cursor-pointer border border-navy bg-navy px-4 py-2 text-xs font-medium text-paper hover:opacity-90">
                <span>
                  {avatarBusy ? dict.profile.avatarUploading : dict.profile.avatarUploadButton}
                </span>
                <input
                  type="file"
                  accept="image/jpeg,image/png,image/webp"
                  disabled={avatarBusy}
                  onChange={handleAvatarUpload}
                  className="hidden"
                />
              </label>
              {avatarKey && (
                <button
                  type="button"
                  disabled={avatarBusy}
                  onClick={handleAvatarRemove}
                  className="rounded-lg border border-border bg-paper px-4 py-2 text-xs font-medium text-ink hover:border-navy disabled:opacity-60"
                >
                  {dict.profile.avatarRemoveButton}
                </button>
              )}
            </div>
          </div>
        </div>
      </section>

      <form onSubmit={handleSubmit} noValidate className="space-y-8">
        {/* Basic Professional Details */}
        <section className="border border-border bg-surface p-6 space-y-4">
          <h2 className="font-heading text-lg font-semibold text-navy">
            {dict.profile.basicSectionTitle}
          </h2>

          <div className="grid gap-4 sm:grid-cols-2">
            <FloatingLabelInput
              id="fullName"
              label={dict.profile.fullNameLabel}
              type="text"
              required
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
            />

            <FloatingLabelInput
              id="headline"
              label={dict.profile.headlineLabel}
              type="text"
              value={headline}
              onChange={(e) => setHeadline(e.target.value)}
            />

            <FloatingLabelInput
              id="company"
              label={dict.profile.companyLabel}
              type="text"
              value={company}
              onChange={(e) => setCompany(e.target.value)}
            />

            <FloatingLabelInput
              id="jobTitle"
              label={dict.profile.jobTitleLabel}
              type="text"
              value={jobTitle}
              onChange={(e) => setJobTitle(e.target.value)}
            />

            <div className="relative">
              <label
                htmlFor="employmentStatus"
                className="pointer-events-none absolute -top-2 left-2.5 bg-paper px-1 text-xs font-medium text-navy"
              >
                {dict.profile.employmentStatusLabel}
              </label>
              <select
                id="employmentStatus"
                value={employmentStatus}
                onChange={(e) => setEmploymentStatus(e.target.value)}
                className="block w-full rounded-lg border border-border bg-paper px-3.5 py-3 text-sm text-ink transition-colors duration-150 focus:border-navy focus:outline-none"
              >
                <option value="">{dict.profile.employmentStatusPlaceholder}</option>
                {EMPLOYMENT_STATUSES.map((status) => {
                  const labels: Record<EmploymentStatus, string> = {
                    working: dict.profile.employmentStatusWorking,
                    seeking_job: dict.profile.employmentStatusSeekingJob,
                    seeking_internship: dict.profile.employmentStatusSeekingInternship,
                    studying: dict.profile.employmentStatusStudying,
                    entrepreneur: dict.profile.employmentStatusEntrepreneur,
                    academic: dict.profile.employmentStatusAcademic,
                  };
                  return (
                    <option key={status} value={status}>
                      {labels[status]}
                    </option>
                  );
                })}
              </select>
            </div>

            <FloatingLabelInput
              id="city"
              label={dict.profile.cityLabel}
              type="text"
              value={city}
              onChange={(e) => setCity(e.target.value)}
            />
          </div>

          <div className="relative">
            <label
              htmlFor="bio"
              className="pointer-events-none absolute -top-2 left-2.5 bg-paper px-1 text-xs font-medium text-navy"
            >
              {dict.profile.bioLabel}
            </label>
            <textarea
              id="bio"
              rows={3}
              maxLength={600}
              value={bio}
              onChange={(e) => setBio(e.target.value)}
              className="block w-full rounded-lg border border-border bg-paper px-3.5 py-3 text-sm text-ink transition-colors duration-150 focus:border-navy focus:outline-none"
            />
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <FloatingLabelInput
              id="skills"
              label={dict.profile.skillsLabel}
              hint={dict.profile.skillsHint}
              type="text"
              value={skillsText}
              onChange={(e) => setSkillsText(e.target.value)}
            />

            <FloatingLabelInput
              id="interests"
              label={dict.profile.interestsLabel}
              hint={dict.profile.interestsHint}
              type="text"
              value={interestsText}
              onChange={(e) => setInterestsText(e.target.value)}
            />
          </div>
        </section>

        {/* CV Section */}
        <section className="border border-border bg-surface p-6 space-y-3">
          <h2 className="font-heading text-lg font-semibold text-navy">
            {dict.profile.cvSectionTitle}
          </h2>
          <p className="text-xs text-ink-muted">{dict.profile.cvHint}</p>
          <div className="flex flex-wrap items-center gap-3">
            <label className="cursor-pointer border border-navy bg-navy px-4 py-2 text-xs font-medium text-paper transition-opacity hover:opacity-90">
              {cvBusy ? dict.profile.cvUploading : dict.profile.cvUploadButton}
              <input
                type="file"
                accept="application/pdf"
                disabled={cvBusy}
                onChange={(e) => void handleCvUpload(e)}
                className="hidden"
              />
            </label>
            {cvUrl && (
              <>
                <a
                  href={cvUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="btn-press rounded-lg border border-border bg-paper px-4 py-2 text-xs font-medium text-navy hover:border-navy"
                >
                  {dict.profile.cvViewLink}
                </a>
                <button
                  type="button"
                  disabled={cvBusy}
                  onClick={() => void handleCvRemove()}
                  className="rounded-lg border border-border bg-paper px-4 py-2 text-xs font-medium text-muted hover:border-red-400 hover:text-red-800"
                >
                  {dict.profile.cvRemoveButton}
                </button>
              </>
            )}
          </div>
        </section>

        {/* Contact & Professional Links */}
        <section className="border border-border bg-surface p-6 space-y-4">
          <h2 className="font-heading text-lg font-semibold text-navy">
            {dict.profile.contactLinksSectionTitle}
          </h2>

          <div className="grid gap-4 sm:grid-cols-2">
            <FloatingLabelInput
              id="contactEmail"
              label={dict.profile.contactEmailLabel}
              type="email"
              value={contactEmail}
              onChange={(e) => setContactEmail(e.target.value)}
            />

            <FloatingLabelInput
              id="phone"
              label={dict.profile.phoneLabel}
              type="tel"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
            />

            <FloatingLabelInput
              id="linkedinUrl"
              label={dict.profile.linkedinLabel}
              type="url"
              value={linkedinUrl}
              onChange={(e) => setLinkedinUrl(e.target.value)}
            />

            <FloatingLabelInput
              id="githubUrl"
              label={dict.profile.githubLabel}
              type="url"
              value={githubUrl}
              onChange={(e) => setGithubUrl(e.target.value)}
            />

            <FloatingLabelInput
              id="websiteUrl"
              label={dict.profile.websiteLabel}
              type="url"
              value={websiteUrl}
              onChange={(e) => setWebsiteUrl(e.target.value)}
            />
          </div>
        </section>

        {/* KVKK Privacy Controls */}
        <section className="border border-navy bg-surface p-6 space-y-4">
          <h2 className="font-heading text-lg font-semibold text-navy">
            {dict.profile.privacySectionTitle}
          </h2>

          <label className="flex items-start gap-3 border-t border-border pt-4">
            <BurstCheckbox
              checked={directoryVisible}
              onChange={(e) => setDirectoryVisible(e.target.checked)}
              className="mt-1"
            />
            <span>
              <span className="block text-sm font-medium text-navy">
                {dict.profile.directoryVisibleLabel}
              </span>
              <span className="mt-0.5 block text-xs text-ink-muted">
                {dict.profile.directoryVisibleHint}
              </span>
            </span>
          </label>

          <label className="flex items-start gap-3 border-t border-border pt-4">
            <BurstCheckbox
              checked={showContactInfo}
              onChange={(e) => setShowContactInfo(e.target.checked)}
              className="mt-1"
            />
            <span>
              <span className="block text-sm font-medium text-navy">
                {dict.profile.showContactLabel}
              </span>
              <span className="mt-0.5 block text-xs text-ink-muted">
                {dict.profile.showContactHint}
              </span>
            </span>
          </label>

          <label className="flex items-start gap-3 border-t border-border pt-4">
            <BurstCheckbox
              checked={showProfessionalLinks}
              onChange={(e) => setShowProfessionalLinks(e.target.checked)}
              className="mt-1"
            />
            <span>
              <span className="block text-sm font-medium text-navy">
                {dict.profile.showLinksLabel}
              </span>
              <span className="mt-0.5 block text-xs text-ink-muted">
                {dict.profile.showLinksHint}
              </span>
            </span>
          </label>

          <label className="flex items-start gap-3 border-t border-border pt-4">
            <BurstCheckbox
              checked={showCv}
              onChange={(e) => setShowCv(e.target.checked)}
              className="mt-1"
            />
            <span>
              <span className="block text-sm font-medium text-navy">
                {dict.profile.showCvLabel}
              </span>
              <span className="mt-0.5 block text-xs text-ink-muted">{dict.profile.showCvHint}</span>
            </span>
          </label>
        </section>

        <button
          type="submit"
          disabled={isSaving}
          className="rounded-lg border border-navy bg-navy px-7 py-3 text-sm font-medium text-paper transition-opacity hover:opacity-90 disabled:opacity-60"
        >
          {isSaving ? dict.profile.savingButton : dict.profile.saveButton}
        </button>
      </form>
    </div>
  );
}
