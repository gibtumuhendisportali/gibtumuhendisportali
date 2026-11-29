import { z } from "zod";

function isSafeCtaHref(value: string): boolean {
  if (value.startsWith("/")) {
    return !value.startsWith("//");
  }
  try {
    const parsed = new URL(value);
    return parsed.protocol === "https:";
  } catch {
    return false;
  }
}

export const featuredAnnouncementUpdateSchema = z.object({
  isVisible: z.boolean(),
  eyebrow: z.string().trim().min(2, "Üst başlık en az 2 karakter olmalıdır.").max(80),
  dayNumber: z.string().trim().min(1, "Gün bilgisi zorunludur.").max(12),
  monthLabel: z.string().trim().min(2, "Ay etiketi zorunludur.").max(32),
  dayCaption: z.string().trim().min(2, "Alt tarih etiketi zorunludur.").max(80),
  statusBadge: z.string().trim().min(2, "Durum rozeti zorunludur.").max(120),
  title: z.string().trim().min(3, "Duyuru başlığı en az 3 karakter olmalıdır.").max(140),
  description: z.string().trim().min(10, "Açıklama en az 10 karakter olmalıdır.").max(1000),
  note: z.string().trim().max(600).default(""),
  ctaLabel: z.string().trim().min(2, "Buton metni zorunludur.").max(80),
  ctaHref: z
    .string()
    .trim()
    .min(1, "Buton bağlantısı zorunludur.")
    .max(240)
    .refine(isSafeCtaHref, {
      message: "Bağlantı '/' ile başlamalı veya geçerli bir https:// adresi olmalıdır.",
    }),
});

export type FeaturedAnnouncementUpdateInput = z.infer<typeof featuredAnnouncementUpdateSchema>;

export const featuredAnnouncementSchema = featuredAnnouncementUpdateSchema.extend({
  updatedAt: z.string(),
});

export type FeaturedAnnouncement = z.infer<typeof featuredAnnouncementSchema>;
