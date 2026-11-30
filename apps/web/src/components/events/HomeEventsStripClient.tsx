"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import type { Dictionary, EventItem } from "@gibtu/shared";

interface HomeEventsStripClientProps {
  initialEvents: EventItem[];
  dict: Dictionary["events"];
}

export function HomeEventsStripClient({
  initialEvents,
  dict,
}: HomeEventsStripClientProps) {
  const router = useRouter();
  const [events, setEvents] = useState<EventItem[]>(initialEvents);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  async function handleQuickRegister(eventId: string) {
    setBusyId(eventId);
    setError(null);
    try {
      const response = await fetch(`/api/portal/events/${eventId}/register`, {
        method: "POST",
      });
      const payload = (await response.json().catch(() => ({}))) as {
        error?: { message?: string };
      };
      if (!response.ok) {
        setError(payload.error?.message ?? "Kayıt işlemi başarısız oldu.");
        return;
      }
      setEvents((prev) =>
        prev.map((ev) =>
          ev.id === eventId
            ? {
                ...ev,
                registeredCount: ev.registeredCount + 1,
                myRegistrationStatus: "confirmed",
                myTicketStatus: "active",
              }
            : ev,
        ),
      );
      router.refresh();
    } catch {
      setError("Bağlantı hatası oluştu.");
    } finally {
      setBusyId(null);
    }
  }

  if (events.length === 0) {
    return null;
  }

  return (
    <section className="border border-brass bg-surface p-5 sm:p-6 space-y-4">
      <div className="flex items-center justify-between gap-3">
        <div>
          <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-brass">
            {dict.eyebrow}
          </p>
          <h2 className="mt-0.5 font-heading text-xl font-semibold text-navy">
            Yaklaşan Etkinlikler
          </h2>
        </div>
        <Link
          href="/events"
          className="border border-border bg-paper px-3 py-1.5 text-xs font-medium text-navy hover:border-navy"
        >
          Tümünü Gör →
        </Link>
      </div>

      {error && (
        <div className="border border-red-300 bg-red-50 px-3 py-2 text-xs text-red-900">
          {error}
        </div>
      )}

      <div className="grid gap-4 sm:grid-cols-2">
        {events.map((ev) => {
          const isRegistered = ev.myRegistrationStatus === "confirmed";
          const isFull = ev.registeredCount >= ev.capacity;
          const isBusy = busyId === ev.id;
          return (
            <div
              key={ev.id}
              className="flex flex-col justify-between border border-border bg-paper p-4 space-y-3"
            >
              <div>
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="text-[11px] font-medium uppercase tracking-wide text-brass">
                    {ev.communityName ?? dict.platformWideLabel}
                  </span>
                  <span className="text-[11px] text-muted">
                    {ev.registeredCount} / {ev.capacity}
                  </span>
                </div>
                <h3 className="mt-1 font-heading text-base font-semibold text-navy">
                  {ev.title}
                </h3>
                <p className="mt-1 text-xs text-muted">
                  {new Date(ev.startsAt).toLocaleString("tr-TR", {
                    day: "2-digit",
                    month: "long",
                    hour: "2-digit",
                    minute: "2-digit",
                  })}{" "}
                  · {ev.location}
                </p>
                {ev.badgeTitle && (
                  <p className="mt-2 inline-block border border-brass/50 bg-surface px-2 py-0.5 text-[11px] text-navy">
                    Rozet: {ev.badgeTitle}
                  </p>
                )}
              </div>

              <div className="flex flex-wrap items-center gap-2 pt-1">
                {isRegistered ? (
                  <>
                    <span className="border border-sage bg-surface px-2.5 py-1 text-[11px] font-medium text-navy">
                      {dict.registeredBadge}
                    </span>
                    <Link
                      href="/tickets"
                      className="border border-navy bg-navy px-3 py-1 text-[11px] font-medium text-surface"
                    >
                      {dict.viewTicketLink}
                    </Link>
                    <Link
                      href="/events/self-check-in"
                      className="border border-brass bg-surface px-3 py-1 text-[11px] font-medium text-navy"
                    >
                      QR Okut
                    </Link>
                  </>
                ) : isFull ? (
                  <span className="border border-border bg-surface px-2.5 py-1 text-[11px] font-medium text-muted">
                    {dict.fullBadge}
                  </span>
                ) : (
                  <>
                    <button
                      type="button"
                      disabled={isBusy}
                      onClick={() => void handleQuickRegister(ev.id)}
                      className="border border-navy bg-navy px-3.5 py-1.5 text-xs font-medium text-surface transition-opacity hover:opacity-90 disabled:opacity-60"
                    >
                      {isBusy ? dict.registeringButton : dict.registerButton}
                    </button>
                    <Link
                      href={`/events#event-${ev.id}`}
                      className="border border-border bg-surface px-3 py-1.5 text-xs font-medium text-navy hover:border-navy"
                    >
                      Detay
                    </Link>
                  </>
                )}
              </div>
            </div>
          );
        })}
      </div>
    </section>
  );
}
