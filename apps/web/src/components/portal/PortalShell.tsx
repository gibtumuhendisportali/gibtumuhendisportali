import Image from "next/image";
import Link from "next/link";
import { getDictionary, type MeResponse } from "@gibtu/shared";

export type PortalNavKey =
  | "feed"
  | "directory"
  | "events"
  | "selfCheckIn"
  | "profile"
  | "dashboard"
  | "admin";

interface PortalShellProps {
  me: NonNullable<MeResponse["user"]>;
  profile?: MeResponse["profile"];
  activeNav: PortalNavKey;
  children: React.ReactNode;
}

export function PortalShell({ me, profile, activeNav, children }: PortalShellProps) {
  const dict = getDictionary("tr");
  const isPlatformAdmin = me.role === "platform_admin" && me.verificationStatus === "verified";
  const isOrganizer =
    me.verificationStatus === "verified" &&
    (isPlatformAdmin || me.communityPermissions.length > 0);
  const isVerified = me.verificationStatus === "verified";

  const navLinks: Array<{ key: PortalNavKey; href: string; label: string }> = isVerified
    ? [
        { key: "feed", href: "/", label: "Akış" },
        { key: "directory", href: "/directory", label: "Mezun & Öğrenci Ağı" },
        { key: "events", href: "/events", label: dict.dashboard.eventsLink },
        { key: "selfCheckIn", href: "/events/self-check-in", label: "QR Katılım" },
      ]
    : [{ key: "dashboard", href: "/dashboard", label: "Başvuru Durumu" }];

  return (
    <div className="min-h-screen flex flex-col bg-paper text-ink">
      <header className="sticky top-0 z-30 border-b border-border bg-surface/95 backdrop-blur">
        <div className="bg-navy px-4 py-1 text-[10px] font-medium tracking-[0.12em] text-paper/85 sm:px-6">
          <div className="mx-auto flex max-w-6xl items-center justify-between">
            <span className="truncate">{dict.landing.eyebrow}</span>
            <span className="hidden shrink-0 text-brass sm:inline">YAZEK • REP</span>
          </div>
        </div>

        <div className="mx-auto flex max-w-6xl items-center justify-between gap-4 px-4 py-3 sm:px-6">
          <div className="flex items-center gap-6">
            <Link href="/" className="flex items-center gap-2.5 text-navy">
              <Image
                src="/brand/gibtu-logo.png"
                alt="GİBTÜ Logosu"
                width={1024}
                height={490}
                priority
                className="h-8 w-auto object-contain sm:h-9"
              />
              <span className="hidden font-heading text-sm font-semibold tracking-tight text-navy sm:inline-block">
                {dict.common.brandName}
              </span>
            </Link>

            <nav className="hidden items-center gap-1 md:flex" aria-label="Portal menüsü">
              {navLinks.map((item) => {
                const isActive = activeNav === item.key;
                return (
                  <Link
                    key={item.key}
                    href={item.href}
                    className={`px-3 py-1.5 text-sm font-medium transition-colors ${
                      isActive
                        ? "border-b-2 border-navy text-navy"
                        : "text-ink-muted hover:text-navy"
                    }`}
                  >
                    {item.label}
                  </Link>
                );
              })}
            </nav>
          </div>

          <div className="flex items-center gap-2">
            {isVerified && (
              <>
                <Link
                  href={`/members/${me.id}`}
                  className={`px-3 py-1.5 text-xs font-medium transition-colors ${
                    activeNav === "profile"
                      ? "bg-navy text-surface"
                      : "border border-border bg-paper text-navy hover:border-navy"
                  }`}
                >
                  {profile?.fullName ? profile.fullName.split(" ")[0] : "Profilim"}
                </Link>
                <Link
                  href="/profile"
                  className="hidden border border-border bg-paper px-3 py-1.5 text-xs font-medium text-navy hover:border-navy sm:inline-block"
                >
                  Profili Düzenle
                </Link>
              </>
            )}

            {isOrganizer && (
              <Link
                href={isPlatformAdmin ? "/admin/verifications" : "/check-in"}
                className={`border px-3 py-1.5 text-xs font-medium transition-colors ${
                  activeNav === "admin"
                    ? "border-brass bg-brass text-navy"
                    : "border-brass bg-paper text-navy hover:bg-brass/10"
                }`}
              >
                {isPlatformAdmin ? "Yönetim" : "Yoklama"}
              </Link>
            )}

            <Link
              href="/dashboard"
              className={`border px-3 py-1.5 text-xs font-medium transition-colors ${
                activeNav === "dashboard"
                  ? "border-navy bg-navy text-surface"
                  : "border-border bg-paper text-navy hover:border-navy"
              }`}
            >
              Hesap
            </Link>

            <form action="/auth/signout" method="post">
              <button
                type="submit"
                className="border border-border bg-paper px-3 py-1.5 text-xs font-medium text-muted transition-colors hover:border-navy hover:text-navy"
              >
                {dict.common.logout}
              </button>
            </form>
          </div>
        </div>

        {/* Mobile Nav Bar */}
        {isVerified && (
          <nav className="flex items-center gap-1 overflow-x-auto border-t border-border px-4 py-2 md:hidden">
            {navLinks.map((item) => {
              const isActive = activeNav === item.key;
              return (
                <Link
                  key={item.key}
                  href={item.href}
                  className={`shrink-0 px-3 py-1 text-xs font-medium ${
                    isActive
                      ? "bg-navy text-surface"
                      : "border border-border bg-paper text-navy"
                  }`}
                >
                  {item.label}
                </Link>
              );
            })}
          </nav>
        )}
      </header>

      <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-8 sm:px-6">
        {children}
      </main>
    </div>
  );
}
