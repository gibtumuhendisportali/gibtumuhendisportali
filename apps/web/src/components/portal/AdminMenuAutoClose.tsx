"use client";

import { useEffect } from "react";

/**
 * Closes the Yönetim dropdowns (desktop <details data-admin-menu> and the mobile
 * #mobile-admin-toggle panel) when the user clicks outside them or picks a link.
 */
export function AdminMenuAutoClose() {
  useEffect(() => {
    function handleClick(event: MouseEvent) {
      const target = event.target as Element | null;
      if (!target) return;
      const clickedLink = target.closest("a") !== null;

      document
        .querySelectorAll<HTMLDetailsElement>("details[data-admin-menu][open]")
        .forEach((menu) => {
          if (clickedLink || !menu.contains(target)) menu.open = false;
        });

      const toggle = document.getElementById("mobile-admin-toggle") as HTMLInputElement | null;
      if (toggle?.checked) {
        // The label's click is re-dispatched on the checkbox itself, so count it as inside.
        const insideMobile = target === toggle || target.closest("[data-admin-mobile]") !== null;
        if (clickedLink || !insideMobile) toggle.checked = false;
      }
    }

    function handleKey(event: KeyboardEvent) {
      if (event.key !== "Escape") return;
      document
        .querySelectorAll<HTMLDetailsElement>("details[data-admin-menu][open]")
        .forEach((menu) => {
          menu.open = false;
        });
      const toggle = document.getElementById("mobile-admin-toggle") as HTMLInputElement | null;
      if (toggle) toggle.checked = false;
    }

    document.addEventListener("click", handleClick);
    document.addEventListener("keydown", handleKey);
    return () => {
      document.removeEventListener("click", handleClick);
      document.removeEventListener("keydown", handleKey);
    };
  }, []);

  return null;
}
