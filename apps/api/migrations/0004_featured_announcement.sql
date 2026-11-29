CREATE TABLE IF NOT EXISTS featured_announcement (
  id TEXT PRIMARY KEY,
  is_visible INTEGER NOT NULL DEFAULT 1,
  eyebrow TEXT NOT NULL,
  day_number TEXT NOT NULL,
  month_label TEXT NOT NULL,
  day_caption TEXT NOT NULL,
  status_badge TEXT NOT NULL,
  title TEXT NOT NULL,
  description TEXT NOT NULL,
  note TEXT NOT NULL,
  cta_label TEXT NOT NULL,
  cta_href TEXT NOT NULL,
  updated_at TEXT NOT NULL,
  updated_by TEXT
);

INSERT OR IGNORE INTO featured_announcement (
  id, is_visible, eyebrow, day_number, month_label, day_caption,
  status_badge, title, description, note, cta_label, cta_href, updated_at, updated_by
) VALUES (
  'primary',
  1,
  'Yaklaşan Özel Buluşma',
  '3',
  'Aralık',
  'Dünya Mühendisler Günü',
  'Hazırlık Aşamasında · Detaylar Kesinleşince Paylaşılacak',
  '3 Aralık Dünya Mühendisler Günü',
  '3 Aralık Dünya Mühendisler Günü kapsamında GİBTÜ mühendislik öğrencilerini ve mezunlarını bir araya getirmeyi hedefleyen etkinlik için planlama çalışmaları devam etmektedir.',
  'Saat, mekan, konuşmacı ve kontenjan gibi henüz kesinleşmemiş bilgiler şu aşamada yayınlanmamaktadır. Detaylar netleştiğinde yalnızca doğrulanmış portal üzerinden duyurulacaktır.',
  'Duyurular İçin Hesap Oluştur',
  '/register',
  '2026-11-29T00:00:00Z',
  NULL
);
