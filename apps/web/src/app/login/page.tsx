"use client";

import { Suspense, useEffect, useState, type FormEvent } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { getDictionary, loginSchema } from "@gibtu/shared";
import { FloatingLabelInput } from "@/components/forms/FloatingLabelInput";
import { AuthPageShell } from "@/components/layout/AuthPageShell";
import {
  isTechnicalAuthError,
  toastNetworkError,
  toastTechnicalError,
} from "@/components/toast/feedback";
import { useToast } from "@/components/toast/ToastProvider";
import { createBrowserSupabaseClient } from "@/lib/supabase/client";
import { sanitizeRedirectPath } from "@/lib/supabase/redirect";

const dict = getDictionary("tr");

function LoginForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const errorParam = searchParams.get("error");
  const initialError =
    errorParam === "callback"
      ? dict.auth.login.callbackError
      : errorParam === "signout"
        ? dict.auth.login.signoutError
        : null;
  const nextPath = sanitizeRedirectPath(searchParams.get("next"), "/");

  const toast = useToast();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [invalidFields, setInvalidFields] = useState<Set<string>>(new Set());
  const [isSubmitting, setIsSubmitting] = useState(false);

  const signedOut = searchParams.get("signedout") === "1";

  // Status passed via query (?error=… from auth callback / sign-out, ?signedout=1) → toast once.
  useEffect(() => {
    if (initialError) {
      toast.error(initialError, { duration: 7000 });
    } else if (signedOut) {
      toast.success(dict.toast.logoutSuccess);
    }
    if (initialError || signedOut) {
      // Drop the one-shot flags so a refresh doesn't replay the toast.
      const url = new URL(window.location.href);
      url.searchParams.delete("error");
      url.searchParams.delete("signedout");
      window.history.replaceState(null, "", `${url.pathname}${url.search}`);
    }
  }, [initialError, signedOut, toast]);

  function clearInvalid(field: string) {
    setInvalidFields((prev) => {
      if (!prev.has(field)) return prev;
      const next = new Set(prev);
      next.delete(field);
      return next;
    });
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    const parsed = loginSchema.safeParse({ email, password });
    if (!parsed.success) {
      setInvalidFields(new Set(parsed.error.issues.map((i) => String(i.path[0]))));
      toast.warning(parsed.error.issues[0]?.message ?? dict.auth.login.invalidCredentials);
      return;
    }
    setInvalidFields(new Set());

    const supabase = createBrowserSupabaseClient();
    if (!supabase) {
      toastTechnicalError(toast);
      return;
    }

    setIsSubmitting(true);
    let redirecting = false;
    try {
      const { data, error } = await supabase.auth.signInWithPassword({
        email: parsed.data.email,
        password: parsed.data.password,
      });

      if (error) {
        const lower = error.message.toLowerCase();
        if (isTechnicalAuthError(error)) {
          toastTechnicalError(toast);
        } else if (lower.includes("email not confirmed")) {
          toast.warning(dict.auth.login.emailNotConfirmed, { duration: 7000 });
        } else {
          setInvalidFields(new Set(["email", "password"]));
          toast.error(dict.auth.login.invalidCredentials);
        }
        return;
      }

      if (data.user && !data.user.email_confirmed_at) {
        redirecting = true;
        toast.info(dict.auth.login.emailNotConfirmed, { duration: 7000 });
        router.push(`/auth/verify?email=${encodeURIComponent(parsed.data.email)}`);
        router.refresh();
        return;
      }

      // Show success, then redirect after a short beat so the toast is readable.
      redirecting = true;
      toast.success(dict.auth.login.successToast, { duration: 2500 });
      window.setTimeout(() => {
        router.push(nextPath);
        router.refresh();
      }, 900);
    } catch {
      toastNetworkError(toast);
    } finally {
      // Keep the button disabled while navigating away to prevent double submits.
      if (!redirecting) setIsSubmitting(false);
    }
  }

  return (
    <div className="border border-border bg-surface p-8">
      <p className="text-xs font-semibold uppercase tracking-[0.14em] text-brass">
        {dict.auth.login.eyebrow}
      </p>
      <h1 className="mt-2 font-serif text-2xl font-normal text-navy">
        {dict.auth.login.title}
      </h1>
      <p className="mt-2 text-sm leading-relaxed text-ink-muted">
        {dict.auth.login.subtitle}
      </p>

      <form onSubmit={handleSubmit} noValidate className="mt-6 space-y-4">
        <FloatingLabelInput
          id="email"
          name="email"
          type="email"
          label={dict.auth.emailLabel}
          autoComplete="email"
          required
          invalid={invalidFields.has("email")}
          value={email}
          onChange={(e) => {
            setEmail(e.target.value);
            clearInvalid("email");
          }}
        />

        <FloatingLabelInput
          id="password"
          name="password"
          type="password"
          label={dict.auth.passwordLabel}
          autoComplete="current-password"
          required
          invalid={invalidFields.has("password")}
          value={password}
          onChange={(e) => {
            setPassword(e.target.value);
            clearInvalid("password");
          }}
        />

        <button
          type="submit"
          disabled={isSubmitting}
          className="rounded-lg btn-press w-full border border-navy bg-navy px-4 py-2.5 text-sm font-medium text-surface hover:opacity-90 disabled:opacity-60"
        >
          {isSubmitting ? dict.auth.submitLoading : dict.auth.login.submitLabel}
        </button>
      </form>

      <p className="mt-6 border-t border-border pt-4 text-xs text-ink-muted">
        {dict.auth.login.noAccountPrompt}{" "}
        <Link href="/register" className="font-medium text-navy underline underline-offset-4">
          {dict.auth.login.registerLinkLabel}
        </Link>
      </p>
    </div>
  );
}

export default function LoginPage() {
  return (
    <AuthPageShell>
      <Suspense
        fallback={
          <div className="border border-border bg-surface p-8 text-sm text-ink-muted">
            {dict.common.loading}
          </div>
        }
      >
        <LoginForm />
      </Suspense>
    </AuthPageShell>
  );
}
