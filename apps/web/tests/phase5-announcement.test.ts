import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { NextRequest } from "next/server";
import { featuredAnnouncementUpdateSchema } from "@gibtu/shared";
import { updateSession } from "../src/lib/supabase/middleware";

const MOCK_CONFIG = {
  url: "https://example.supabase.co",
  anonKey: "anon-placeholder",
};

describe("Homepage Announcement schema and route protection", () => {
  it("validates safe ctaHref and rejects javascript: URLs", () => {
    const evil = featuredAnnouncementUpdateSchema.safeParse({
      isVisible: true,
      eyebrow: "Duyuru",
      dayNumber: "3",
      monthLabel: "Aralık",
      dayCaption: "Mühendisler Günü",
      statusBadge: "Hazırlık",
      title: "3 Aralık Etkinliği",
      description: "GİBTÜ mühendislik öğrencileri ve mezunları buluşması.",
      note: "",
      ctaLabel: "Kayıt Ol",
      ctaHref: "javascript:alert(1)",
    });
    assert.equal(evil.success, false);

    const valid = featuredAnnouncementUpdateSchema.safeParse({
      isVisible: false,
      eyebrow: "Duyuru",
      dayNumber: "3",
      monthLabel: "Aralık",
      dayCaption: "Mühendisler Günü",
      statusBadge: "Hazırlık",
      title: "3 Aralık Etkinliği",
      description: "GİBTÜ mühendislik öğrencileri ve mezunları buluşması.",
      note: "",
      ctaLabel: "Kayıt Ol",
      ctaHref: "/events",
    });
    assert.equal(valid.success, true);
  });

  it("protects /admin/announcement in middleware for unauthenticated users", async () => {
    const req = new NextRequest("https://portal.example.com/admin/announcement");
    const res = await updateSession(req, {
      getConfig: () => MOCK_CONFIG,
      createClient: () => ({
        auth: { getUser: async () => ({ data: { user: null } }) },
      }),
    });
    assert.equal(res.status, 307);
    assert.equal(
      res.headers.get("location"),
      "https://portal.example.com/login?next=%2Fadmin%2Fannouncement",
    );
  });
});
