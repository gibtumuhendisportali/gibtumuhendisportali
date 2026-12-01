"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import type { Dictionary, FeaturedAnnouncement } from "@gibtu/shared";
import { portalFetch, toastTechnicalError } from "@/components/toast/feedback";
import { useToast } from "@/components/toast/ToastProvider";
import { FloatingLabelInput } from "@/components/forms/FloatingLabelInput";
import { BurstCheckbox } from "@/components/forms/BurstCheckbox";

interface AdminAnnouncementClientProps {
  initial: FeaturedAnnouncement;
  dict: Dictionary["adminAnnouncement"];
}

export function AdminAnnouncementClient({ initial, dict }: AdminAnnouncementClientProps) {
  const router = useRouter();
  const [isVisible, setIsVisible] = useState(initial.isVisible);
  const [eyebrow, setEyebrow] = useState(initial.eyebrow);
  const [dayNumber, setDayNumber] = useState(initial.dayNumber);
  const [monthLabel, setMonthLabel] = useState(initial.monthLabel);
  const [dayCaption, setDayCaption] = useState(initial.dayCaption);
  const [statusBadge, setStatusBadge] = useState(initial.statusBadge);
  const [title, setTitle] = useState(initial.title);
  const [description, setDescription] = useState(initial.description);
  const [note, setNote] = useState(initial.note);
  const [ctaLabel, setCtaLabel] = useState(initial.ctaLabel);
  const [ctaHref, setCtaHref] = useState(initial.ctaHref);

  const [saving, setSaving] = useState(false);
  const toast = useToast();

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setSaving(true);

    try {
      const response = await portalFetch(toast, "/api/portal/admin/announcement", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          isVisible,
          eyebrow,
          dayNumber,
          monthLabel,
          dayCaption,
          statusBadge,
          title,
          description,
          note,
          ctaLabel,
          ctaHref,
        }),
      });

      if (!response) return;

      toast.success(dict.saveSuccess);
      router.refresh();
    } catch {
      toastTechnicalError(toast);
    } finally {
      setSaving(false);
    }
  }

  return (
    <form
      onSubmit={(e) => void handleSubmit(e)}
      className="space-y-5 border border-border bg-surface p-6"
    >
      <label className="flex items-center gap-3 border border-border bg-paper px-4 py-3 text-sm font-medium text-navy">
        <BurstCheckbox checked={isVisible} onChange={(e) => setIsVisible(e.target.checked)} />
        <span>{dict.isVisibleLabel}</span>
      </label>

      <div className="grid gap-x-4 gap-y-6 pt-3 md:grid-cols-2">
        <div>
          <FloatingLabelInput
            id="announcement-eyebrow"
            label={dict.eyebrowLabel}
            type="text"
            required
            value={eyebrow}
            onChange={(e) => setEyebrow(e.target.value)}
          />
        </div>

        <div>
          <FloatingLabelInput
            id="announcement-statusBadge"
            label={dict.statusBadgeLabel}
            type="text"
            required
            value={statusBadge}
            onChange={(e) => setStatusBadge(e.target.value)}
          />
        </div>

        <div className="grid grid-cols-2 gap-3">
          <div>
            <FloatingLabelInput
              id="announcement-dayNumber"
              label={dict.dayNumberLabel}
              type="text"
              required
              value={dayNumber}
              onChange={(e) => setDayNumber(e.target.value)}
            />
          </div>
          <div>
            <FloatingLabelInput
              id="announcement-month"
              label={dict.monthLabel}
              type="text"
              required
              value={monthLabel}
              onChange={(e) => setMonthLabel(e.target.value)}
            />
          </div>
        </div>

        <div>
          <FloatingLabelInput
            id="announcement-dayCaption"
            label={dict.dayCaptionLabel}
            type="text"
            required
            value={dayCaption}
            onChange={(e) => setDayCaption(e.target.value)}
          />
        </div>

        <div className="md:col-span-2">
          <FloatingLabelInput
            id="announcement-title"
            label={dict.titleLabel}
            type="text"
            required
            value={title}
            onChange={(e) => setTitle(e.target.value)}
          />
        </div>

        <div className="relative md:col-span-2">
          <label
            htmlFor="announcement-description"
            className="pointer-events-none absolute -top-2 left-2.5 z-10 bg-paper px-1 text-xs font-medium text-navy"
          >
            {dict.descriptionLabel}
          </label>
          <textarea
            id="announcement-description"
            required
            rows={3}
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            className="block w-full rounded-lg border border-border bg-paper px-3.5 py-3 text-sm text-ink transition-colors duration-150 focus:border-navy focus:outline-none"
          />
        </div>

        <div className="relative md:col-span-2">
          <label
            htmlFor="announcement-note"
            className="pointer-events-none absolute -top-2 left-2.5 z-10 bg-paper px-1 text-xs font-medium text-navy"
          >
            {dict.noteLabel}
          </label>
          <textarea
            id="announcement-note"
            rows={2}
            value={note}
            onChange={(e) => setNote(e.target.value)}
            className="block w-full rounded-lg border border-border bg-paper px-3.5 py-3 text-sm text-ink transition-colors duration-150 focus:border-navy focus:outline-none"
          />
        </div>

        <div>
          <FloatingLabelInput
            id="announcement-cta"
            label={dict.ctaLabel}
            type="text"
            required
            value={ctaLabel}
            onChange={(e) => setCtaLabel(e.target.value)}
          />
        </div>

        <div>
          <FloatingLabelInput
            id="announcement-ctaHref"
            label={dict.ctaHrefLabel}
            type="text"
            required
            value={ctaHref}
            onChange={(e) => setCtaHref(e.target.value)}
          />
        </div>
      </div>

      <div>
        <button
          type="submit"
          disabled={saving}
          className="rounded-lg border border-navy bg-navy px-5 py-2.5 text-sm font-medium text-surface transition-colors hover:bg-navy/90 disabled:opacity-60"
        >
          {saving ? dict.savingButton : dict.saveButton}
        </button>
      </div>
    </form>
  );
}
