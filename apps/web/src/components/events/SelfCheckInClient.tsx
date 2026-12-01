"use client";

import { useEffect, useRef, useState } from "react";
import type { Dictionary, SelfCheckInResponse } from "@gibtu/shared";

interface BarcodeDetectorLike {
  detect(source: HTMLVideoElement): Promise<Array<{ rawValue?: string }>>;
}

interface BarcodeDetectorCtor {
  new (options?: { formats?: string[] }): BarcodeDetectorLike;
}

interface SelfCheckInClientProps {
  initialCode: string;
  dict: Dictionary["selfCheckIn"];
}

function extractCheckInCode(rawValue: string): string {
  const trimmed = rawValue.trim();
  try {
    const url = new URL(trimmed);
    const codeParam = url.searchParams.get("code");
    if (codeParam) {
      return codeParam.trim();
    }
  } catch {
    // Not a URL; treat as raw check-in code
  }
  return trimmed;
}

export function SelfCheckInClient({ initialCode, dict }: SelfCheckInClientProps) {
  const [code, setCode] = useState(initialCode);
  const [submitting, setSubmitting] = useState(false);
  const [result, setResult] = useState<SelfCheckInResponse | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [cameraActive, setCameraActive] = useState(false);
  const [cameraNotice, setCameraNotice] = useState<string | null>(null);

  const videoRef = useRef<HTMLVideoElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const timerRef = useRef<number | null>(null);

  function stopCamera() {
    if (timerRef.current !== null) {
      window.clearInterval(timerRef.current);
      timerRef.current = null;
    }
    if (streamRef.current) {
      for (const track of streamRef.current.getTracks()) {
        track.stop();
      }
      streamRef.current = null;
    }
    if (videoRef.current) {
      videoRef.current.srcObject = null;
    }
    setCameraActive(false);
  }

  useEffect(() => {
    return () => {
      stopCamera();
    };
  }, []);

  async function submitCode(rawCode: string) {
    const extracted = extractCheckInCode(rawCode);
    if (!extracted) return;

    setSubmitting(true);
    setError(null);
    setResult(null);

    try {
      const response = await fetch("/api/portal/events/self-check-in", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ code: extracted }),
      });

      const payload = (await response.json().catch(() => ({}))) as
        | SelfCheckInResponse
        | { error?: { message?: string } };

      if (!response.ok) {
        const message =
          "error" in payload && payload.error?.message
            ? payload.error.message
            : "Katılım doğrulanamadı.";
        setError(message);
        return;
      }

      setResult(payload as SelfCheckInResponse);
    } catch {
      setError("Bağlantı hatası oluştu.");
    } finally {
      setSubmitting(false);
    }
  }

  async function startCamera() {
    setCameraNotice(null);
    setError(null);

    const ctor = (window as unknown as { BarcodeDetector?: BarcodeDetectorCtor })
      .BarcodeDetector;

    if (!ctor || !navigator.mediaDevices?.getUserMedia) {
      setCameraNotice(dict.cameraUnsupported);
      return;
    }

    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: "environment" },
      });
      streamRef.current = stream;
      setCameraActive(true);

      if (videoRef.current) {
        videoRef.current.srcObject = stream;
        await videoRef.current.play();
      }

      const detector = new ctor({ formats: ["qr_code"] });
      timerRef.current = window.setInterval(() => {
        const video = videoRef.current;
        if (!video || video.readyState < 2) {
          return;
        }
        void detector
          .detect(video)
          .then((codes) => {
            const firstCode = codes[0]?.rawValue?.trim();
            if (firstCode) {
              stopCamera();
              const extracted = extractCheckInCode(firstCode);
              setCode(extracted);
              void submitCode(extracted);
            }
          })
          .catch(() => {
            // Ignore transient frame detection errors
          });
      }, 450);
    } catch {
      stopCamera();
      setCameraNotice(dict.cameraUnsupported);
    }
  }

  return (
    <div className="space-y-6">
      <div className="border border-border bg-surface p-6">
        <form
          onSubmit={(e) => {
            e.preventDefault();
            void submitCode(code);
          }}
          className="space-y-4"
        >
          <div>
            <label className="mb-1.5 block text-xs font-medium uppercase tracking-wide text-muted">
              {dict.codeInputLabel}
            </label>
            <input
              type="text"
              required
              value={code}
              onChange={(e) => setCode(e.target.value)}
              placeholder={dict.codeInputPlaceholder}
              className="w-full border border-border bg-paper px-3 py-2 font-mono text-sm text-ink focus:border-navy focus:outline-none"
            />
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <button
              type="submit"
              disabled={submitting || !code.trim()}
              className="rounded-lg border border-navy bg-navy px-5 py-2 text-sm font-medium text-surface transition-colors hover:bg-navy/90 disabled:opacity-60"
            >
              {submitting ? dict.submittingButton : dict.submitButton}
            </button>

            {!cameraActive ? (
              <button
                type="button"
                onClick={() => void startCamera()}
                className="rounded-lg border border-border bg-paper px-4 py-2 text-sm font-medium text-navy hover:border-navy"
              >
                {dict.cameraScanButton}
              </button>
            ) : (
              <button
                type="button"
                onClick={stopCamera}
                className="rounded-lg border border-brass bg-paper px-4 py-2 text-sm font-medium text-navy"
              >
                {dict.cameraStopButton}
              </button>
            )}
          </div>
        </form>

        {cameraNotice && (
          <p className="mt-4 border border-border bg-paper px-4 py-2 text-xs text-muted">
            {cameraNotice}
          </p>
        )}

        {cameraActive && (
          <div className="mt-4 overflow-hidden border border-border bg-paper p-2">
            <video
              ref={videoRef}
              muted
              playsInline
              className="mx-auto max-h-72 w-full max-w-md object-cover"
            />
          </div>
        )}
      </div>

      {error && (
        <div className="border border-red-300 bg-red-50 px-4 py-3 text-sm text-red-900">
          {error}
        </div>
      )}

      {result && (
        <div className="border border-sage bg-surface p-6 space-y-3">
          <p className="text-sm font-semibold text-navy">
            {result.result === "checked_in"
              ? dict.successMessage
              : dict.alreadyCheckedInMessage}
          </p>
          <p className="font-heading text-xl font-semibold text-navy">
            {result.eventTitle}
          </p>
          <p className="text-xs text-muted">
            {new Date(result.checkedInAt).toLocaleString("tr-TR")}
          </p>
          {result.awardedBadge && (
            <div className="mt-3 border border-brass bg-paper p-4">
              <p className="text-xs font-medium uppercase tracking-wide text-brass">
                {dict.badgeAwardedLabel}
              </p>
              <p className="mt-1 font-heading text-lg font-semibold text-navy">
                {result.awardedBadge.badgeTitle}
              </p>
              {result.awardedBadge.badgeDescription && (
                <p className="mt-1 text-xs text-muted">
                  {result.awardedBadge.badgeDescription}
                </p>
              )}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
