"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import type { Dictionary, EventItem } from "@gibtu/shared";
import { portalFetch, toastTechnicalError } from "@/components/toast/feedback";
import { useToast } from "@/components/toast/ToastProvider";
import { FloatingLabelInput } from "@/components/forms/FloatingLabelInput";

interface ManageableCommunity {
  communityId: string;
  communityName: string;
}

interface EventsClientProps {
  initialEvents: EventItem[];
  dict: Dictionary["events"];
  canCreatePlatformWide: boolean;
  manageableCommunities: ManageableCommunity[];
  isVerifiedMember: boolean;
}

function formatDateTimeRange(startsAt: string, endsAt: string): string {
  const start = new Date(startsAt);
  const end = new Date(endsAt);
  const datePart = start.toLocaleDateString("tr-TR", {
    day: "2-digit",
    month: "long",
    year: "numeric",
  });
  const startTime = start.toLocaleTimeString("tr-TR", {
    hour: "2-digit",
    minute: "2-digit",
  });
  const endTime = end.toLocaleTimeString("tr-TR", {
    hour: "2-digit",
    minute: "2-digit",
  });
  return `${datePart} · ${startTime} – ${endTime}`;
}

export function EventsClient({
  initialEvents,
  dict,
  canCreatePlatformWide,
  manageableCommunities,
  isVerifiedMember,
}: EventsClientProps) {
  const router = useRouter();
  const [events, setEvents] = useState<EventItem[]>(initialEvents);
  const [busyEventId, setBusyEventId] = useState<string | null>(null);
  const toast = useToast();

  const canCreate = canCreatePlatformWide || manageableCommunities.length > 0;
  const manageableCommunityIds = new Set(manageableCommunities.map((comm) => comm.communityId));
  const defaultCommunityId = canCreatePlatformWide
    ? ""
    : (manageableCommunities[0]?.communityId ?? "");

  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [communityId, setCommunityId] = useState(defaultCommunityId);
  const [location, setLocation] = useState("");
  const [startsAt, setStartsAt] = useState("");
  const [endsAt, setEndsAt] = useState("");
  const [capacity, setCapacity] = useState("60");
  const [badgeTitle, setBadgeTitle] = useState("");
  const [badgeDescription, setBadgeDescription] = useState("");
  const [creating, setCreating] = useState(false);

  async function handleRegister(eventId: string) {
    setBusyEventId(eventId);
    try {
      const response = await portalFetch(toast, `/api/portal/events/${eventId}/register`, {
        method: "POST",
      });
      if (!response) return;

      setEvents((prev) =>
        prev.map((item) =>
          item.id === eventId
            ? {
                ...item,
                registeredCount: item.registeredCount + 1,
                myRegistrationStatus: "confirmed",
                myTicketStatus: "active",
              }
            : item,
        ),
      );
      toast.success(dict.registerSuccess);
      router.refresh();
    } catch {
      toastTechnicalError(toast);
    } finally {
      setBusyEventId(null);
    }
  }

  async function handleCancel(eventId: string) {
    setBusyEventId(eventId);
    try {
      const response = await portalFetch(toast, `/api/portal/events/${eventId}/cancel`, {
        method: "POST",
      });
      if (!response) return;

      setEvents((prev) =>
        prev.map((item) =>
          item.id === eventId
            ? {
                ...item,
                registeredCount: Math.max(0, item.registeredCount - 1),
                myRegistrationStatus: "cancelled",
                myTicketStatus: "cancelled",
              }
            : item,
        ),
      );
      toast.success(dict.cancelSuccess);
      router.refresh();
    } catch {
      toastTechnicalError(toast);
    } finally {
      setBusyEventId(null);
    }
  }

  async function handleCancelEvent(eventId: string) {
    setBusyEventId(eventId);
    try {
      const response = await portalFetch(toast, `/api/portal/events/${eventId}/status`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status: "cancelled" }),
      });
      if (!response) return;

      setEvents((prev) => prev.filter((item) => item.id !== eventId));
      toast.success(dict.cancelEventSuccess);
      router.refresh();
    } catch {
      toastTechnicalError(toast);
    } finally {
      setBusyEventId(null);
    }
  }

  async function handleCreateEvent(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setCreating(true);

    try {
      const startsAtIso = startsAt ? new Date(startsAt).toISOString() : "";
      const endsAtIso = endsAt ? new Date(endsAt).toISOString() : "";

      const response = await portalFetch(toast, "/api/portal/events", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title,
          description,
          communityId: communityId.trim() === "" ? null : communityId,
          location,
          startsAt: startsAtIso,
          endsAt: endsAtIso,
          capacity: Number(capacity),
          status: "published",
          badgeTitle: badgeTitle.trim() === "" ? null : badgeTitle.trim(),
          badgeDescription: badgeDescription.trim() === "" ? null : badgeDescription.trim(),
        }),
      });

      if (!response) return;

      setTitle("");
      setDescription("");
      setLocation("");
      setStartsAt("");
      setEndsAt("");
      setCapacity("60");
      setBadgeTitle("");
      setBadgeDescription("");
      toast.success(dict.createSuccess);
      router.refresh();
      // Reload so the server-rendered list includes the new event, after the toast is visible.
      window.setTimeout(() => window.location.reload(), 900);
    } catch {
      toastTechnicalError(toast);
    } finally {
      setCreating(false);
    }
  }

  return (
    <div className="space-y-8">
      {events.length === 0 ? (
        <div className="border border-border bg-surface p-8 text-center text-sm text-muted">
          {dict.emptyState}
        </div>
      ) : (
        <div className="grid gap-5 md:grid-cols-2">
          {events.map((item) => {
            const isConfirmed = item.myRegistrationStatus === "confirmed";
            const isCheckedIn = item.myTicketStatus === "checked_in";
            const isFull = item.registeredCount >= item.capacity;
            const isBusy = busyEventId === item.id;

            return (
              <article
                key={item.id}
                id={`event-${item.id}`}
                className="flex flex-col justify-between border border-border bg-surface p-6"
              >
                <div>
                  <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                    <span className="border border-border bg-paper px-2.5 py-0.5 text-xs font-medium uppercase tracking-wide text-navy">
                      {item.communityName ?? dict.platformWideLabel}
                    </span>
                    <div className="flex flex-wrap items-center gap-2">
                      {isCheckedIn && (
                        <span className="border border-sage bg-paper px-2.5 py-0.5 text-xs font-medium text-navy">
                          {dict.checkedInBadge}
                        </span>
                      )}
                      {isConfirmed && !isCheckedIn && (
                        <span className="border border-brass bg-paper px-2.5 py-0.5 text-xs font-medium text-navy">
                          {dict.registeredBadge}
                        </span>
                      )}
                      {!isConfirmed && isFull && (
                        <span className="border border-border bg-paper px-2.5 py-0.5 text-xs font-medium text-muted">
                          {dict.fullBadge}
                        </span>
                      )}
                    </div>
                  </div>

                  <h2 className="font-heading text-xl font-semibold text-navy">{item.title}</h2>
                  <p className="mt-1 text-xs font-medium text-brass">
                    {formatDateTimeRange(item.startsAt, item.endsAt)}
                  </p>
                  <p className="mt-1 text-xs text-muted">{item.location}</p>
                  <p className="mt-3 text-sm leading-relaxed text-ink">{item.description}</p>
                </div>

                <div className="mt-6 border-t border-border pt-4">
                  <div className="mb-4 flex items-center justify-between text-xs text-muted">
                    <span>{dict.capacityLabel}</span>
                    <span className="font-medium text-navy">
                      {item.registeredCount} / {item.capacity}
                    </span>
                  </div>

                  <div className="flex flex-wrap items-center gap-3">
                    {isConfirmed ? (
                      <>
                        <Link
                          href="/tickets"
                          className="btn-press rounded-lg border border-navy bg-navy px-4 py-2 text-xs font-medium text-surface transition-colors hover:bg-navy/90"
                        >
                          {dict.viewTicketLink}
                        </Link>
                        {!isCheckedIn && (
                          <button
                            type="button"
                            disabled={isBusy}
                            onClick={() => void handleCancel(item.id)}
                            className="rounded-lg border border-border bg-paper px-4 py-2 text-xs font-medium text-navy hover:border-navy disabled:opacity-60"
                          >
                            {isBusy ? dict.cancellingButton : dict.cancelButton}
                          </button>
                        )}
                      </>
                    ) : (
                      <button
                        type="button"
                        disabled={!isVerifiedMember || isFull || isBusy}
                        onClick={() => void handleRegister(item.id)}
                        className="rounded-lg border border-navy bg-navy px-4 py-2 text-xs font-medium text-surface transition-colors hover:bg-navy/90 disabled:cursor-not-allowed disabled:opacity-50"
                      >
                        {isBusy ? dict.registeringButton : dict.registerButton}
                      </button>
                    )}

                    {(canCreatePlatformWide ||
                      (item.communityId !== null &&
                        manageableCommunityIds.has(item.communityId))) && (
                      <>
                        <Link
                          href={`/events/${item.id}/venue-qr`}
                          className="btn-press rounded-lg border border-brass bg-paper px-3.5 py-2 text-xs font-medium text-navy hover:bg-brass/10"
                        >
                          {dict.venueQrLink}
                        </Link>
                        <Link
                          href={`/events/${item.id}/attendees`}
                          className="btn-press rounded-lg border border-brass bg-paper px-3.5 py-2 text-xs font-medium text-navy hover:bg-brass/10"
                        >
                          {dict.attendeesLink}
                        </Link>
                        <button
                          type="button"
                          disabled={isBusy}
                          onClick={() => void handleCancelEvent(item.id)}
                          className="rounded-lg border border-border bg-paper px-3.5 py-2 text-xs font-medium text-muted hover:border-red-400 hover:text-red-800 disabled:opacity-60"
                        >
                          {isBusy ? dict.cancellingEventButton : dict.cancelEventButton}
                        </button>
                      </>
                    )}
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}

      {canCreate && (
        <section className="border border-border bg-surface p-6">
          <h2 className="font-heading text-xl font-semibold text-navy">
            {dict.createSectionTitle}
          </h2>
          <form
            onSubmit={(e) => void handleCreateEvent(e)}
            className="mt-5 grid gap-4 md:grid-cols-2"
          >
            <div className="md:col-span-2">
              <FloatingLabelInput
                id="event-title"
                label={dict.titleLabel}
                type="text"
                required
                minLength={4}
                maxLength={140}
                value={title}
                onChange={(e) => setTitle(e.target.value)}
              />
            </div>

            <div className="relative md:col-span-2">
              <label
                htmlFor="event-description"
                className="pointer-events-none absolute -top-2 left-2.5 z-10 bg-paper px-1 text-xs font-medium text-navy"
              >
                {dict.descriptionLabel}
              </label>
              <textarea
                id="event-description"
                required
                minLength={10}
                maxLength={2000}
                rows={3}
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                className="block w-full rounded-lg border border-border bg-paper px-3.5 py-3 text-sm text-ink transition-colors duration-150 focus:border-navy focus:outline-none"
              />
            </div>

            <div className="relative">
              <label
                htmlFor="event-community"
                className="pointer-events-none absolute -top-2 left-2.5 z-10 bg-paper px-1 text-xs font-medium text-navy"
              >
                {dict.communityLabel}
              </label>
              <select
                id="event-community"
                value={communityId}
                onChange={(e) => setCommunityId(e.target.value)}
                className="block w-full rounded-lg border border-border bg-paper px-3.5 py-3 text-sm text-ink transition-colors duration-150 focus:border-navy focus:outline-none"
              >
                {canCreatePlatformWide && <option value="">{dict.platformWideLabel}</option>}
                {manageableCommunities.map((comm) => (
                  <option key={comm.communityId} value={comm.communityId}>
                    {comm.communityName}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <FloatingLabelInput
                id="event-location"
                label={dict.locationLabel}
                type="text"
                required
                minLength={2}
                maxLength={160}
                value={location}
                onChange={(e) => setLocation(e.target.value)}
              />
            </div>

            <div className="relative">
              <label
                htmlFor="event-startsAt"
                className="pointer-events-none absolute -top-2 left-2.5 z-10 bg-paper px-1 text-xs font-medium text-navy"
              >
                {dict.startsAtLabel}
              </label>
              <input
                id="event-startsAt"
                type="datetime-local"
                required
                value={startsAt}
                onChange={(e) => setStartsAt(e.target.value)}
                className="block w-full rounded-lg border border-border bg-paper px-3.5 py-3 text-sm text-ink transition-colors duration-150 focus:border-navy focus:outline-none"
              />
            </div>

            <div className="relative">
              <label
                htmlFor="event-endsAt"
                className="pointer-events-none absolute -top-2 left-2.5 z-10 bg-paper px-1 text-xs font-medium text-navy"
              >
                {dict.endsAtLabel}
              </label>
              <input
                id="event-endsAt"
                type="datetime-local"
                required
                value={endsAt}
                onChange={(e) => setEndsAt(e.target.value)}
                className="block w-full rounded-lg border border-border bg-paper px-3.5 py-3 text-sm text-ink transition-colors duration-150 focus:border-navy focus:outline-none"
              />
            </div>

            <div>
              <FloatingLabelInput
                id="event-capacity"
                label={dict.capacityInputLabel}
                type="number"
                required
                min={1}
                max={5000}
                value={capacity}
                onChange={(e) => setCapacity(e.target.value)}
              />
            </div>

            <div>
              <FloatingLabelInput
                id="event-badgeTitle"
                label={dict.badgeTitleLabel}
                type="text"
                maxLength={100}
                value={badgeTitle}
                onChange={(e) => setBadgeTitle(e.target.value)}
              />
            </div>

            <div className="md:col-span-2">
              <FloatingLabelInput
                id="event-badgeDescription"
                label={dict.badgeDescriptionLabel}
                type="text"
                maxLength={240}
                value={badgeDescription}
                onChange={(e) => setBadgeDescription(e.target.value)}
              />
            </div>

            <div className="flex items-end">
              <button
                type="submit"
                disabled={creating}
                className="rounded-lg border border-navy bg-navy px-5 py-2 text-sm font-medium text-surface transition-colors hover:bg-navy/90 disabled:opacity-60"
              >
                {creating ? dict.creatingButton : dict.createButton}
              </button>
            </div>
          </form>
        </section>
      )}
    </div>
  );
}
