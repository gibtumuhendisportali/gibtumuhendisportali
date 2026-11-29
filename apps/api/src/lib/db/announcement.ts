import {
  getDictionary,
  type FeaturedAnnouncement,
  type FeaturedAnnouncementUpdateInput,
} from "@gibtu/shared";

interface AnnouncementRow {
  id: string;
  is_visible: number;
  eyebrow: string;
  day_number: string;
  month_label: string;
  day_caption: string;
  status_badge: string;
  title: string;
  description: string;
  note: string;
  cta_label: string;
  cta_href: string;
  updated_at: string;
}

export function getDefaultFeaturedAnnouncement(): FeaturedAnnouncement {
  const tr = getDictionary("tr");
  return {
    isVisible: true,
    eyebrow: tr.landing.featuredEvent.eyebrow,
    dayNumber: "3",
    monthLabel: "Aralık",
    dayCaption: "Dünya Mühendisler Günü",
    statusBadge: tr.landing.featuredEvent.statusBadge,
    title: tr.landing.featuredEvent.title,
    description: tr.landing.featuredEvent.description,
    note: tr.landing.featuredEvent.note,
    ctaLabel: tr.landing.featuredEvent.cta,
    ctaHref: "/register",
    updatedAt: "2026-11-29T00:00:00Z",
  };
}

export async function getFeaturedAnnouncement(
  db: D1Database,
): Promise<FeaturedAnnouncement> {
  try {
    const row = await db
      .prepare(
        `SELECT id, is_visible, eyebrow, day_number, month_label, day_caption,
                status_badge, title, description, note, cta_label, cta_href, updated_at
         FROM featured_announcement
         WHERE id = 'primary'
         LIMIT 1`,
      )
      .first<AnnouncementRow>();

    if (!row) {
      return getDefaultFeaturedAnnouncement();
    }

    return {
      isVisible: row.is_visible === 1,
      eyebrow: row.eyebrow,
      dayNumber: row.day_number,
      monthLabel: row.month_label,
      dayCaption: row.day_caption,
      statusBadge: row.status_badge,
      title: row.title,
      description: row.description,
      note: row.note,
      ctaLabel: row.cta_label,
      ctaHref: row.cta_href,
      updatedAt: row.updated_at,
    };
  } catch {
    return getDefaultFeaturedAnnouncement();
  }
}

export async function upsertFeaturedAnnouncement(
  db: D1Database,
  actorUserId: string,
  input: FeaturedAnnouncementUpdateInput,
): Promise<FeaturedAnnouncement> {
  const now = new Date().toISOString();
  const auditId = crypto.randomUUID();

  await db.batch([
    db
      .prepare(
        `INSERT INTO featured_announcement (
          id, is_visible, eyebrow, day_number, month_label, day_caption,
          status_badge, title, description, note, cta_label, cta_href, updated_at, updated_by
        ) VALUES ('primary', ?1, ?2, ?3, ?4, ?5, ?6, ?7, ?8, ?9, ?10, ?11, ?12, ?13)
        ON CONFLICT(id) DO UPDATE SET
          is_visible = excluded.is_visible,
          eyebrow = excluded.eyebrow,
          day_number = excluded.day_number,
          month_label = excluded.month_label,
          day_caption = excluded.day_caption,
          status_badge = excluded.status_badge,
          title = excluded.title,
          description = excluded.description,
          note = excluded.note,
          cta_label = excluded.cta_label,
          cta_href = excluded.cta_href,
          updated_at = excluded.updated_at,
          updated_by = excluded.updated_by`,
      )
      .bind(
        input.isVisible ? 1 : 0,
        input.eyebrow,
        input.dayNumber,
        input.monthLabel,
        input.dayCaption,
        input.statusBadge,
        input.title,
        input.description,
        input.note,
        input.ctaLabel,
        input.ctaHref,
        now,
        actorUserId,
      ),
    db
      .prepare(
        `INSERT INTO audit_logs (id, actor_user_id, action, target_type, target_id, metadata_json, created_at)
         VALUES (?1, ?2, 'announcement.update', 'featured_announcement', 'primary', ?3, ?4)`,
      )
      .bind(
        auditId,
        actorUserId,
        JSON.stringify({ isVisible: input.isVisible, title: input.title }),
        now,
      ),
  ]);

  return {
    ...input,
    updatedAt: now,
  };
}
