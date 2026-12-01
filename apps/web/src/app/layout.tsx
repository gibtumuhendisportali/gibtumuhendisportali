import type { Metadata } from "next";
import { getDictionary } from "@gibtu/shared";
import { ToastProvider } from "@/components/toast/ToastProvider";
import { getSiteUrl } from "@/lib/site-url";
import "./globals.css";

const dict = getDictionary("tr");

export const metadata: Metadata = {
  metadataBase: getSiteUrl(),
  title: {
    default: dict.meta.siteTitle,
    template: `%s | ${dict.meta.siteTitle}`,
  },
  description: dict.meta.siteDescription,
  applicationName: dict.common.brandName,
  openGraph: {
    type: "website",
    locale: "tr_TR",
    url: "/",
    siteName: dict.common.brandName,
    title: dict.meta.siteTitle,
    description: dict.meta.siteDescription,
  },
  twitter: {
    card: "summary_large_image",
    title: dict.meta.siteTitle,
    description: dict.meta.siteDescription,
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="tr">
      <body className="min-h-screen bg-paper text-ink antialiased">
        <ToastProvider>{children}</ToastProvider>
      </body>
    </html>
  );
}
