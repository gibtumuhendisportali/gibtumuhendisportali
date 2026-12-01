import type { InputHTMLAttributes } from "react";

interface FloatingLabelInputProps extends Omit<
  InputHTMLAttributes<HTMLInputElement>,
  "placeholder" | "id"
> {
  id: string;
  label: string;
  hint?: string;
  /** Highlights the field border when validation fails. */
  invalid?: boolean;
}

/**
 * Outlined input whose label sits inside the field and floats up onto the
 * top border when the field is focused or has a value.
 * Uses a blank placeholder so `:placeholder-shown` can detect emptiness
 * (works for browser autofill too, without extra state).
 */
export function FloatingLabelInput({
  id,
  label,
  hint,
  invalid = false,
  className,
  ...inputProps
}: FloatingLabelInputProps) {
  const hintId = hint ? `${id}-hint` : undefined;

  return (
    <div>
      <div className="relative">
        <input
          id={id}
          placeholder=" "
          aria-describedby={hintId}
          aria-invalid={invalid || undefined}
          {...inputProps}
          className={`peer block h-12 w-full rounded-lg border bg-paper px-3.5 pt-1 text-sm text-ink transition-colors duration-150 focus:outline-none ${
            invalid ? "border-brass ring-1 ring-brass" : "border-border focus:border-navy"
          } ${className ?? ""}`}
        />
        <label
          htmlFor={id}
          className="pointer-events-none absolute left-2.5 top-1/2 -translate-y-1/2 bg-paper px-1 text-sm text-ink-muted transition-all duration-150 ease-out peer-focus:top-0 peer-focus:text-xs peer-focus:font-medium peer-focus:text-navy peer-[:not(:placeholder-shown)]:top-0 peer-[:not(:placeholder-shown)]:text-xs peer-[:not(:placeholder-shown)]:font-medium peer-[:not(:placeholder-shown)]:text-navy"
        >
          {label}
        </label>
      </div>
      {hint && (
        <p id={hintId} className="mt-1.5 text-xs text-ink-muted">
          {hint}
        </p>
      )}
    </div>
  );
}
