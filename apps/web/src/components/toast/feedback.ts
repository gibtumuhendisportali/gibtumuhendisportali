import { getDictionary } from "@gibtu/shared";
import type { useToast } from "./ToastProvider";

const dict = getDictionary("tr");

type Toast = ReturnType<typeof useToast>;

/** Error codes that indicate an infrastructure problem rather than bad user input. */
const TECHNICAL_CODES = new Set([
  "API_UNAVAILABLE",
  "AUTH_NOT_CONFIGURED",
  "AUTH_SERVICE_UNAVAILABLE",
  "INTERNAL_ERROR",
  "HTTP_ERROR",
]);

interface ApiErrorBody {
  error?: { code?: string; message?: string };
}

/**
 * Reads a failed `/api/portal/*` response and shows the right toast:
 * - server / infrastructure failures (5xx, timeouts, known codes) → "Teknik Arıza" toast
 * - user-facing failures (4xx with a message) → error toast with the API's message
 */
export async function toastResponseError(toast: Toast, response: Response): Promise<void> {
  const body = (await response.json().catch(() => null)) as ApiErrorBody | null;
  const code = body?.error?.code;
  const message = body?.error?.message;

  const isTechnical =
    response.status >= 500 ||
    response.status === 408 ||
    (code !== undefined && TECHNICAL_CODES.has(code));

  if (isTechnical || !message) {
    toastTechnicalError(toast);
    return;
  }

  toast.error(message);
}

/** Generic "technical failure" toast (server down, unexpected exception…). */
export function toastTechnicalError(toast: Toast): void {
  toast.error(dict.toast.technicalError, {
    title: dict.toast.technicalErrorTitle,
    duration: 7000,
  });
}

/**
 * Supabase Auth errors: true when the failure is on the service side
 * (5xx, network/retryable fetch errors) rather than wrong credentials etc.
 */
export function isTechnicalAuthError(error: {
  status?: number | undefined;
  name?: string | undefined;
}): boolean {
  const status = error.status ?? 0;
  return (
    status === 0 ||
    status >= 500 ||
    error.name === "AuthRetryableFetchError" ||
    error.name === "AuthUnknownError"
  );
}

/** `fetch` itself threw: offline, DNS, CORS, aborted, etc. */
export function toastNetworkError(toast: Toast): void {
  toast.error(dict.toast.networkError, {
    title: dict.toast.technicalErrorTitle,
    duration: 7000,
  });
}
