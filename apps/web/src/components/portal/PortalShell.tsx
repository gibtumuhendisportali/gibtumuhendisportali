import Image from "next/image";
import Link from "next/link";
import { getDictionary, type MeResponse } from "@gibtu/shared";
import { SignOutButton } from "@/components/auth/SignOutButton";
import { AdminMenuAutoClose } from "./AdminMenuAutoClose";

export type PortalNavKey = "feed" | "directory" | "events" | "profile" | "dashboard" | "admin";

interface PortalShellProps {
  me: NonNullable<MeResponse["user"]>;
  profile?: MeResponse["profile"];
  activeNav: PortalNavKey;
  children: React.ReactNode;
}

const NAV_ACTIVE =
  "whitespace-nowrap px-3 py-1.5 text-sm font-medium transition-colors border-b-2 border-navy text-navy";
const NAV_IDLE =
  "whitespace-nowrap px-3 py-1.5 text-sm font-medium transition-colors relative text-ink-muted hover:text-navy focus-visible:text-navy focus-visible:outline-none after:absolute after:inset-x-3 after:bottom-0 after:h-0.5 after:origin-left after:scale-x-0 after:rounded-full after:bg-navy after:transition-transform after:duration-300 after:ease-out after:content-[''] hover:after:scale-x-100 focus-visible:after:scale-x-100 motion-reduce:after:transition-none";

function linkClass(isActive: boolean) {
  return isActive ? NAV_ACTIVE : NAV_IDLE;
}

export function PortalShell({ me, activeNav, children }: PortalShellProps) {
  const dict = getDictionary("tr");
  const isPlatformAdmin = me.role === "platform_admin" && me.verificationStatus === "verified";
  const isOrganizer =
    me.verificationStatus === "verified" && (isPlatformAdmin || me.communityPermissions.length > 0);
  const isVerified = me.verificationStatus === "verified";

  const navLinks: Array<{ key: PortalNavKey; href: string; label: string }> = isVerified
    ? [
        { key: "feed", href: "/", label: "Akış" },
        { key: "directory", href: "/directory", label: "Mezun & Öğrenci Ağı" },
        { key: "events", href: "/events", label: dict.dashboard.eventsLink },
      ]
    : [{ key: "dashboard", href: "/dashboard", label: "Başvuru Durumu" }];

  const adminLinks: Array<{ href: string; label: string }> = [
    { href: "/events", label: "Etkinlik & Salon QR Yönetimi" },
    { href: "/check-in", label: dict.dashboard.checkInLink },
    ...(isPlatformAdmin
      ? [
          { href: "/admin/verifications", label: dict.dashboard.adminQueueLink },
          { href: "/admin/communities", label: dict.dashboard.adminCommunitiesLink },
          { href: "/admin/announcement", label: dict.dashboard.adminAnnouncementLink },
        ]
      : []),
  ];

  const mobileLinks: Array<{ key: string; href: string; label: string }> = [
    ...navLinks,
    ...(isVerified ? [{ key: "profile", href: `/members/${me.id}`, label: "Profil" }] : []),
    ...(isOrganizer
      ? [
          {
            key: "admin",
            href: isPlatformAdmin ? "/admin/verifications" : "/check-in",
            label: "Yönetim",
          },
        ]
      : []),
    { key: "dashboard", href: "/dashboard", label: "Hesap" },
  ];

  return (
    <div className="min-h-screen flex flex-col bg-paper text-ink">
      <header className="sticky top-0 z-30 border-b border-border bg-surface/95 backdrop-blur">
        <div className="bg-navy px-4 py-1 text-[10px] font-medium tracking-[0.12em] text-paper/85 sm:px-6">
          <div className="mx-auto flex max-w-6xl items-center justify-between">
            <span className="truncate">{dict.landing.eyebrow}</span>
            <span className="hidden shrink-0 text-brass sm:inline">YAZEK • REP</span>
          </div>
        </div>

        <div className="mx-auto flex max-w-6xl items-center justify-between gap-3 px-4 py-3 sm:px-6">
          <div className="flex min-w-0 items-center">
            <Link href="/" className="flex shrink-0 items-center gap-2.5 text-navy">
              <Image
                src="/brand/gibtu-logo.png"
                alt="GİBTÜ Logosu"
                width={1024}
                height={490}
                priority
                className="h-8 w-auto object-contain sm:h-9"
              />
              <span className="hidden font-heading text-sm font-semibold tracking-tight text-navy sm:inline-block lg:hidden xl:inline-block">
                {dict.common.brandName}
              </span>
            </Link>
          </div>

          <div className="flex shrink-0 items-center gap-1">
            <nav className="hidden items-center gap-1 lg:flex" aria-label="Portal menüsü">
              {navLinks.map((item) => (
                <Link key={item.key} href={item.href} className={linkClass(activeNav === item.key)}>
                  {item.label}
                </Link>
              ))}

              {isVerified && (
                <Link href={`/members/${me.id}`} className={linkClass(activeNav === "profile")}>
                  Profil
                </Link>
              )}

              {isOrganizer && (
                <details data-admin-menu className="group relative">
                  <summary
                    className={`${linkClass(activeNav === "admin")} cursor-pointer select-none list-none [&::-webkit-details-marker]:hidden`}
                  >
                    Yönetim{" "}
                    <span
                      aria-hidden="true"
                      className="inline-block text-xs transition-transform duration-150 group-open:rotate-180"
                    >
                      ▾
                    </span>
                  </summary>
                  {/* Same tools as the feed's "Yönetim Araçları" card; opens and closes on click. */}
                  <div className="absolute right-0 top-full z-40 pt-2">
                    <div className="flex w-60 flex-col gap-1 rounded-xl border border-brass bg-surface p-2 shadow-lg shadow-navy/10">
                      {adminLinks.map((item) => (
                        <Link
                          key={item.href}
                          href={item.href}
                          className="rounded-lg px-3 py-2 text-xs font-medium text-navy transition-colors hover:bg-paper focus-visible:bg-paper focus-visible:outline-none"
                        >
                          {item.label}
                        </Link>
                      ))}
                    </div>
                  </div>
                </details>
              )}

              <Link href="/dashboard" className={linkClass(activeNav === "dashboard")}>
                Hesap
              </Link>
            </nav>

            <SignOutButton className="ml-2 rounded-lg border border-navy bg-paper px-3 py-1.5 text-xs font-medium text-navy transition-colors hover:bg-navy hover:text-surface" />
          </div>
        </div>

        {/* Mobile Nav Bar. The Yönetim dropdown is CSS-only: the hidden checkbox (peer) opens the panel below the bar. */}
        <AdminMenuAutoClose />
        {isOrganizer && (
          <input id="mobile-admin-toggle" type="checkbox" className="peer sr-only lg:hidden" />
        )}
        <nav
          aria-label="Portal menüsü"
          className="flex items-center gap-1 overflow-x-auto border-t border-border px-4 py-2 [scrollbar-width:none] sm:px-6 lg:hidden"
        >
          {mobileLinks.map((item) => {
            const isActive = activeNav === item.key;
            if (item.key === "admin") {
              return (
                <label
                  data-admin-mobile
                  key={item.key}
                  htmlFor="mobile-admin-toggle"
                  className={`btn-press shrink-0 cursor-pointer select-none rounded-lg px-3 py-1 text-xs font-medium ${
                    isActive ? "bg-navy text-surface" : "border border-border bg-paper text-navy"
                  }`}
                >
                  {item.label} ▾
                </label>
              );
            }
            return (
              <Link
                key={item.key}
                href={item.href}
                className={`btn-press rounded-lg shrink-0 px-3 py-1 text-xs font-medium ${
                  isActive ? "bg-navy text-surface" : "border border-border bg-paper text-navy"
                }`}
              >
                {item.label}
              </Link>
            );
          })}
        </nav>
        {isOrganizer && (
          <div
            data-admin-mobile
            className="hidden border-t border-border bg-surface px-4 py-2 peer-checked:block sm:px-6 lg:!hidden"
          >
            <div className="grid gap-1 rounded-xl border border-brass bg-surface p-2 sm:grid-cols-2">
              {adminLinks.map((item) => (
                <Link
                  key={item.href}
                  href={item.href}
                  className="rounded-lg px-3 py-2 text-xs font-medium text-navy transition-colors hover:bg-paper focus-visible:bg-paper focus-visible:outline-none"
                >
                  {item.label}
                </Link>
              ))}
            </div>
          </div>
        )}
      </header>

      <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-8 sm:px-6">{children}</main>
    </div>
  );
}
