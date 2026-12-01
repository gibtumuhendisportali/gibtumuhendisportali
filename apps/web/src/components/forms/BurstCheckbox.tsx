"use client";

import { useState, type InputHTMLAttributes } from "react";

const DOTS = 8;

/**
 * Checkbox that pops a ring of small navy bubbles each time it is clicked.
 * Purely decorative: the bubbles are aria-hidden and skipped for reduced motion.
 */
export function BurstCheckbox({
  className,
  onChange,
  ...props
}: Omit<InputHTMLAttributes<HTMLInputElement>, "type">) {
  const [burstKey, setBurstKey] = useState(0);

  return (
    <span className={`relative inline-flex shrink-0 ${className ?? ""}`}>
      <input
        type="checkbox"
        {...props}
        onChange={(e) => {
          setBurstKey((k) => k + 1);
          onChange?.(e);
        }}
        className="h-4 w-4 cursor-pointer accent-navy"
      />
      {burstKey > 0 && (
        <span
          key={burstKey}
          aria-hidden="true"
          className="pointer-events-none absolute left-1/2 top-1/2 motion-reduce:hidden"
        >
          {Array.from({ length: DOTS }, (_, i) => (
            <span
              key={i}
              className="checkbox-burst-dot absolute h-1.5 w-1.5 rounded-full bg-navy"
              style={{ "--burst-angle": `${(360 / DOTS) * i}deg` } as React.CSSProperties}
            />
          ))}
        </span>
      )}
    </span>
  );
}
