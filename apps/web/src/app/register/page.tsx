"use client";

import { useState, type FormEvent } from "react";
import Link from "next/link";
import { getDictionary, registerSchema } from "@gibtu/shared";
import { FloatingLabelInput } from "@/components/forms/FloatingLabelInput";
import { AuthPageShell } from "@/components/layout/AuthPageShell";
import {
  isTechnicalAuthError,
  toastNetworkError,
  toastTechnicalError,
} from "@/components/toast/feedback";
import { useToast } from "@/components/toast/ToastProvider";
import { createBrowserSupabaseClient } from "@/lib/supabase/client";

const dict = getDictionary("tr");

export default function RegisterPage() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [passwordConfirm, setPasswordConfirm] = useState("");
  const [invalidFields, setInvalidFields] = useState<Set<string>>(new Set());
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isSuccess, setIsSuccess] = useState(false);
  const toast = useToast();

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

    const parsed = registerSchema.safeParse({
      email,
      password,
      passwordConfirm,
    });

    if (!parsed.success) {
      setInvalidFields(new Set(parsed.error.issues.map((i) => String(i.path[0]))));
      toast.warning(parsed.error.issues[0]?.message ?? dict.auth.genericError);
      return;
    }
    setInvalidFields(new Set());

    const supabase = createBrowserSupabaseClient();
    if (!supabase) {
      toastTechnicalError(toast);
      return;
    }

    setIsSubmitting(true);
    try {
      const redirectTo = `${window.location.origin}/auth/callback`;
      const { error } = await supabase.auth.signUp({
        email: parsed.data.email,
        password: parsed.data.password,
        options: {
          emailRedirectTo: redirectTo,
        },
      });

      if (error) {
        if (isTechnicalAuthError(error)) {
          toastTechnicalError(toast);
        } else {
          // Avoid exposing whether an account already exists.
          toast.error(dict.auth.genericError);
        }
        return;
      }

      toast.success(dict.auth.register.successToast, { duration: 6000 });
      setIsSuccess(true);
    } catch {
      toastNetworkError(toast);
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <AuthPageShell>
      <div className="border border-border bg-surface p-8">
        <p className="text-xs font-semibold uppercase tracking-[0.14em] text-brass">
          {dict.auth.register.eyebrow}
        </p>
        <h1 className="mt-2 font-serif text-2xl font-normal text-navy">
          {dict.auth.register.title}
        </h1>
        <p className="mt-2 text-sm leading-relaxed text-ink-muted">
          {dict.auth.register.subtitle}
        </p>

        {isSuccess ? (
          <div className="mt-6 space-y-4 border-t border-border pt-6">
            <h2 className="font-serif text-lg text-navy">
              {dict.auth.register.successTitle}
            </h2>
            <p className="text-sm leading-relaxed text-ink-muted">
              {dict.auth.register.successBody}
            </p>
            <p className="border-l-2 border-brass pl-3 text-xs leading-relaxed text-ink-muted">
              {dict.auth.register.personalEmailNote}
            </p>
            <Link
              href={`/auth/verify?email=${encodeURIComponent(email.trim())}`}
              className="rounded-lg btn-press inline-block border border-navy bg-navy px-4 py-2 text-sm font-medium text-surface hover:opacity-90"
            >
              {dict.auth.register.goToVerify}
            </Link>
          </div>
        ) : (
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
              hint={dict.auth.passwordHint}
              autoComplete="new-password"
              required
              invalid={invalidFields.has("password")}
              value={password}
              onChange={(e) => {
                setPassword(e.target.value);
                clearInvalid("password");
              }}
            />

            <FloatingLabelInput
              id="passwordConfirm"
              name="passwordConfirm"
              type="password"
              label={dict.auth.passwordConfirmLabel}
              autoComplete="new-password"
              required
              invalid={invalidFields.has("passwordConfirm")}
              value={passwordConfirm}
              onChange={(e) => {
                setPasswordConfirm(e.target.value);
                clearInvalid("passwordConfirm");
              }}
            />

            <p className="border-l-2 border-border pl-3 text-xs leading-relaxed text-ink-muted">
              {dict.auth.register.personalEmailNote}
            </p>

            <button
              type="submit"
              disabled={isSubmitting}
              className="rounded-lg btn-press w-full border border-navy bg-navy px-4 py-2.5 text-sm font-medium text-surface hover:opacity-90 disabled:opacity-60"
            >
              {isSubmitting ? dict.auth.submitLoading : dict.auth.register.submitLabel}
            </button>
          </form>
        )}

        <p className="mt-6 border-t border-border pt-4 text-xs text-ink-muted">
          {dict.auth.register.hasAccountPrompt}{" "}
          <Link href="/login" className="font-medium text-navy underline underline-offset-4">
            {dict.auth.register.loginLinkLabel}
          </Link>
        </p>
      </div>
    </AuthPageShell>
  );
}
