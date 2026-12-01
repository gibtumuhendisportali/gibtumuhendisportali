"use client";

import { useState } from "react";
import { getDictionary } from "@gibtu/shared";
import { toastNetworkError, toastTechnicalError } from "@/components/toast/feedback";
import { useToast } from "@/components/toast/ToastProvider";

const dict = getDictionary("tr");

interface SignOutButtonProps {
  className?: string;
}

/**
 * Signs the user out via POST /auth/signout and keeps them informed with toasts:
 * "Çıkış yapılıyor..." → (login page) "Çıkış işlemi başarılı" / technical error.
 */
export function SignOutButton({ className }: SignOutButtonProps) {
  const toast = useToast();
  const [isPending, setIsPending] = useState(false);

  async function handleSignOut() {
    if (isPending) return;
    setIsPending(true);
    toast.info(dict.toast.logoutPending, { duration: 10000 });

    let response: Response;
    try {
      // The route answers with a 303 → /login (or /login?error=signout); fetch follows it
      // and the browser applies the cookie changes from the redirect response.
      response = await fetch("/auth/signout", { method: "POST", cache: "no-store" });
    } catch {
      toastNetworkError(toast);
      setIsPending(false);
      return;
    }

    if (!response.ok) {
      toastTechnicalError(toast);
      setIsPending(false);
      return;
    }

    const finalUrl = new URL(response.url || "/login", window.location.origin);
    if (!finalUrl.searchParams.has("error")) {
      finalUrl.searchParams.set("signedout", "1");
    }
    // Full navigation so every server component re-renders without the old session.
    window.location.assign(`${finalUrl.pathname}${finalUrl.search}`);
  }

  return (
    <button
      type="button"
      onClick={handleSignOut}
      disabled={isPending}
      aria-busy={isPending}
      className={`${className ?? ""} disabled:opacity-60`}
    >
      {isPending ? dict.toast.logoutPending : dict.common.logout}
    </button>
  );
}
