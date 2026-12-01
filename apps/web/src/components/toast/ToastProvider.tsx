"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import { getDictionary } from "@gibtu/shared";

const dict = getDictionary("tr");

export type ToastVariant = "success" | "error" | "warning" | "info";

interface ToastOptions {
  title?: string;
  /** Auto-dismiss delay in ms. Default 4500. */
  duration?: number;
}

interface ToastItem {
  id: number;
  variant: ToastVariant;
  title: string;
  message: string;
  duration: number;
}

interface ToastApi {
  show: (variant: ToastVariant, message: string, options?: ToastOptions) => void;
  success: (message: string, options?: ToastOptions) => void;
  error: (message: string, options?: ToastOptions) => void;
  warning: (message: string, options?: ToastOptions) => void;
  info: (message: string, options?: ToastOptions) => void;
  dismiss: (id: number) => void;
}

const ToastContext = createContext<ToastApi | null>(null);

const DEFAULT_TITLES: Record<ToastVariant, string> = {
  success: dict.toast.successTitle,
  error: dict.toast.errorTitle,
  warning: dict.toast.warningTitle,
  info: dict.toast.infoTitle,
};

const MAX_VISIBLE = 4;

export function ToastProvider({ children }: { children: React.ReactNode }) {
  const [toasts, setToasts] = useState<ToastItem[]>([]);
  const nextId = useRef(1);

  const dismiss = useCallback((id: number) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const show = useCallback((variant: ToastVariant, message: string, options: ToastOptions = {}) => {
    const item: ToastItem = {
      id: nextId.current++,
      variant,
      message,
      title: options.title ?? DEFAULT_TITLES[variant],
      duration: options.duration ?? 4500,
    };
    setToasts((prev) => {
      // Same message already on screen → replace it instead of stacking duplicates.
      const withoutDup = prev.filter((t) => !(t.message === message && t.variant === variant));
      return [...withoutDup, item].slice(-MAX_VISIBLE);
    });
  }, []);

  const api = useMemo<ToastApi>(
    () => ({
      show,
      dismiss,
      success: (m, o) => show("success", m, o),
      error: (m, o) => show("error", m, o),
      warning: (m, o) => show("warning", m, o),
      info: (m, o) => show("info", m, o),
    }),
    [show, dismiss],
  );

  return (
    <ToastContext.Provider value={api}>
      {children}
      <div
        aria-live="polite"
        className="pointer-events-none fixed inset-x-0 top-3 z-[100] flex flex-col items-center gap-2.5 px-4 sm:inset-x-auto sm:right-5 sm:top-5 sm:items-end sm:px-0"
      >
        {toasts.map((toast) => (
          <ToastCard key={toast.id} toast={toast} onDismiss={dismiss} />
        ))}
      </div>
    </ToastContext.Provider>
  );
}

export function useToast(): ToastApi {
  const ctx = useContext(ToastContext);
  if (!ctx) {
    throw new Error("useToast must be used inside <ToastProvider>.");
  }
  return ctx;
}

/* ------------------------------------------------------------------ */

const VARIANT_STYLES: Record<
  ToastVariant,
  { card: string; title: string; body: string; icon: string; bar: string; close: string }
> = {
  success: {
    card: "border-navy bg-navy",
    title: "text-paper",
    body: "text-paper/80",
    icon: "bg-brass text-navy",
    bar: "bg-brass",
    close: "text-paper/60 hover:text-paper",
  },
  error: {
    card: "border-brass bg-surface",
    title: "text-navy",
    body: "text-ink",
    icon: "bg-navy text-paper",
    bar: "bg-navy",
    close: "text-ink-muted hover:text-navy",
  },
  warning: {
    card: "border-brass bg-paper",
    title: "text-navy",
    body: "text-ink",
    icon: "bg-brass text-paper",
    bar: "bg-brass",
    close: "text-ink-muted hover:text-navy",
  },
  info: {
    card: "border-border bg-surface",
    title: "text-navy",
    body: "text-ink-muted",
    icon: "bg-sage text-paper",
    bar: "bg-sage",
    close: "text-ink-muted hover:text-navy",
  },
};

function ToastIcon({ variant }: { variant: ToastVariant }) {
  const common = {
    width: 14,
    height: 14,
    viewBox: "0 0 24 24",
    fill: "none",
    stroke: "currentColor",
    strokeWidth: 3,
    strokeLinecap: "round" as const,
    strokeLinejoin: "round" as const,
    "aria-hidden": true,
  };
  if (variant === "success") {
    return (
      <svg {...common}>
        <path d="M5 12.5l4.5 4.5L19 7.5" />
      </svg>
    );
  }
  if (variant === "info") {
    return (
      <svg {...common}>
        <path d="M12 11v6M12 7h.01" />
      </svg>
    );
  }
  if (variant === "error") {
    return (
      <svg {...common}>
        <path d="M7 7l10 10M17 7L7 17" />
      </svg>
    );
  }
  return (
    <svg {...common}>
      <path d="M12 6v7M12 17.5h.01" />
    </svg>
  );
}

function ToastCard({ toast, onDismiss }: { toast: ToastItem; onDismiss: (id: number) => void }) {
  const [phase, setPhase] = useState<"enter" | "shown" | "leave">("enter");
  const [paused, setPaused] = useState(false);
  const remaining = useRef(toast.duration);
  const startedAt = useRef(0);
  const styles = VARIANT_STYLES[toast.variant];

  // Enter animation on next frame.
  useEffect(() => {
    const raf = requestAnimationFrame(() => setPhase("shown"));
    return () => cancelAnimationFrame(raf);
  }, []);

  // Auto-dismiss timer that pauses while hovered/focused.
  useEffect(() => {
    if (paused || phase === "leave") return;
    startedAt.current = Date.now();
    const timer = window.setTimeout(() => setPhase("leave"), remaining.current);
    return () => {
      window.clearTimeout(timer);
      remaining.current -= Date.now() - startedAt.current;
    };
  }, [paused, phase]);

  // Remove after leave animation.
  useEffect(() => {
    if (phase !== "leave") return;
    const timer = window.setTimeout(() => onDismiss(toast.id), 220);
    return () => window.clearTimeout(timer);
  }, [phase, onDismiss, toast.id]);

  const visible = phase === "shown";

  return (
    <div
      role={toast.variant === "error" || toast.variant === "warning" ? "alert" : "status"}
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
      onFocus={() => setPaused(true)}
      onBlur={() => setPaused(false)}
      className={`pointer-events-auto relative w-full max-w-sm overflow-hidden rounded-lg border shadow-lg shadow-navy/10 transition-all duration-200 ease-out motion-reduce:transition-none ${
        styles.card
      } ${visible ? "translate-x-0 opacity-100" : "translate-x-6 opacity-0"}`}
    >
      <div className="flex items-start gap-3 px-4 py-3.5 pr-10">
        <span
          className={`mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-full ${styles.icon}`}
        >
          <ToastIcon variant={toast.variant} />
        </span>
        <div className="min-w-0">
          <p className={`text-sm font-semibold ${styles.title}`}>{toast.title}</p>
          <p className={`mt-0.5 text-sm leading-snug ${styles.body}`}>{toast.message}</p>
        </div>
      </div>

      <button
        type="button"
        onClick={() => setPhase("leave")}
        aria-label={dict.toast.close}
        className={`absolute right-2 top-2 flex h-7 w-7 items-center justify-center rounded-md ${styles.close}`}
      >
        <svg
          width="14"
          height="14"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="2.5"
          strokeLinecap="round"
          aria-hidden="true"
        >
          <path d="M6 6l12 12M18 6L6 18" />
        </svg>
      </button>

      {/* Countdown bar */}
      <span
        aria-hidden="true"
        className={`toast-progress absolute bottom-0 left-0 h-0.5 w-full origin-left ${styles.bar}`}
        style={{
          animationDuration: `${toast.duration}ms`,
          animationPlayState: paused ? "paused" : "running",
        }}
      />
    </div>
  );
}
