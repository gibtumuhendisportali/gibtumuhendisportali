"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import type { Dictionary, FeaturedAnnouncement } from "@gibtu/shared";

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
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setSaving(true);
    setMessage(null);
    setError(null);

    try {
      const response = await fetch("/api/portal/admin/announcement", {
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

      const payload = (await response.json().catch(() => ({}))) as {
        error?: { message?: string };
      };

      if (!response.ok) {
        setError(payload.error?.message ?? "Duyuru kaydedilemedi.");
        return;
      }

      setMessage(dict.saveSuccess);
      router.refresh();
    } catch {
      setError("Bağlantı hatası oluştu.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <form onSubmit={(e) => void handleSubmit(e)} className="space-y-5 border border-border bg-surface p-6">
      {message && (
        <div className="border border-sage bg-paper px-4 py-3 text-sm text-navy">
          {message}
        </div>
      )}
      {error && (
        <div className="border border-red-300 bg-red-50 px-4 py-3 text-sm text-red-900">
          {error}
        </div>
      )}

      <label className="flex items-center gap-3 border border-border bg-paper px-4 py-3 text-sm font-medium text-navy">
        <input
          type="checkbox"
          checked={isVisible}
          onChange={(e) => setIsVisible(e.target.checked)}
          className="h-4 w-4 accent-navy"
        />
        <span>{dict.isVisibleLabel}</span>
      </label>

      <div className="grid gap-4 md:grid-cols-2">
        <div>
          <label className="mb-1.5 block text-xs font-medium uppercase tracking-wide text-muted">
            {dict.eyebrowLabel}
          </label>
          <input
            type="text"
            required
            value={eyebrow}
            onChange={(e) => setEyebrow(e.target.value)}
            className="w-full border border-border bg-paper px-3 py-2 text-sm text-ink focus:border-navy focus:outline-none"
          />
        </div>

        <div>
          <label className="mb-1.5 block text-xs font-medium uppercase tracking-wide text-muted">
            {dict.statusBadgeLabel}
          </label>
          <input
            type="text"
            required
            value={statusBadge}
            onChange={(e) => setStatusBadge(e.target.value)}
            className="w-full border border-border bg-paper px-3 py-2 text-sm text-ink focus:border-navy focus:outline-none"
          />
        </div>

        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className="mb-1.5 block text-xs font-medium uppercase tracking-wide text-muted">
              {dict.dayNumberLabel}
            </label>
            <input
              type="text"
              required
              value={dayNumber}
              onChange={(e) => setDayNumber(e.target.value)}
              className="w-full border border-border bg-paper px-3 py-2 text-sm text-ink focus:border-navy focus:outline-none"
            />
          </div>
          <div>
            <label className="mb-1.5 block text-xs font-medium uppercase tracking-wide text-muted">
              {dict.monthLabel}
            </label>
            <input
              type="text"
              required
              value={monthLabel}
              onChange={(e) => setMonthLabel(e.target.value)}
              className="w-full border border-border bg-paper px-3 py-2 text-sm text-ink focus:border-navy focus:outline-none"
            />
          </div>
        </div>

        <div>
          <label className="mb-1.5 block text-xs font-medium uppercase tracking-wide text-muted">
            {dict.dayCaptionLabel}
          </label>
          <input
            type="text"
            required
            value={dayCaption}
            onChange={(e) => setDayCaption(e.target.value)}
            className="w-full border border-border bg-paper px-3 py-2 text-sm text-ink focus:border-navy focus:outline-none"
          />
        </div>

        <div className="md:col-span-2">
          <label className="mb-1.5 block text-xs font-medium uppercase tracking-wide text-muted">
            {dict.titleLabel}
          </label>
          <input
            type="text"
            required
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            className="w-full border border-border bg-paper px-3 py-2 text-sm text-ink focus:border-navy focus:outline-none"
          />
        </div>

        <div className="md:col-span-2">
          <label className="mb-1.5 block text-xs font-medium uppercase tracking-wide text-muted">
            {dict.descriptionLabel}
          </label>
          <textarea
            required
            rows={3}
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            className="w-full border border-border bg-paper px-3 py-2 text-sm text-ink focus:border-navy focus:outline-none"
          />
        </div>

        <div className="md:col-span-2">
          <label className="mb-1.5 block text-xs font-medium uppercase tracking-wide text-muted">
            {dict.noteLabel}
          </label>
          <textarea
            rows={2}
            value={note}
            onChange={(e) => setNote(e.target.value)}
            className="w-full border border-border bg-paper px-3 py-2 text-sm text-ink focus:border-navy focus:outline-none"
          />
        </div>

        <div>
          <label className="mb-1.5 block text-xs font-medium uppercase tracking-wide text-muted">
            {dict.ctaLabel}
          </label>
          <input
            type="text"
            required
            value={ctaLabel}
            onChange={(e) => setCtaLabel(e.target.value)}
            className="w-full border border-border bg-paper px-3 py-2 text-sm text-ink focus:border-navy focus:outline-none"
          />
        </div>

        <div>
          <label className="mb-1.5 block text-xs font-medium uppercase tracking-wide text-muted">
            {dict.ctaHrefLabel}
          </label>
          <input
            type="text"
            required
            value={ctaHref}
            onChange={(e) => setCtaHref(e.target.value)}
            className="w-full border border-border bg-paper px-3 py-2 font-mono text-sm text-ink focus:border-navy focus:outline-none"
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
