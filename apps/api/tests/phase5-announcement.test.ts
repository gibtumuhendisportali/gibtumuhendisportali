import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { createLocalJWKSet, exportJWK, generateKeyPair, SignJWT } from "jose";
import { createApp } from "../src/index";
import type { Env } from "../src/env";

const TEST_ISSUER = "https://example-project.supabase.co/auth/v1";
const TEST_AUDIENCE = "authenticated";

class AnnouncementMockD1 {
  public users = [
    {
      id: "u-admin",
      supabase_user_id: "sub-admin",
      email: "admin@example.com",
      role: "platform_admin",
      verification_status: "verified",
      verified_at: "2026-11-23T00:00:00Z",
      rejection_reason: null,
    },
    {
      id: "u-member",
      supabase_user_id: "sub-member",
      email: "member@example.com",
      role: "member",
      verification_status: "verified",
      verified_at: "2026-11-23T00:00:00Z",
      rejection_reason: null,
    },
  ];

  public announcementRow: {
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
    updated_by: string | null;
  } | null = null;

  public auditLogs: Array<{ action: string }> = [];

  private execStatement(rawSql: string, bindings: unknown[]) {
    const sql = rawSql.replace(/\s+/g, " ").trim();

    if (sql.includes("FROM users WHERE supabase_user_id = ?1")) {
      const sub = bindings[0] as string;
      const user = this.users.find((u) => u.supabase_user_id === sub) ?? null;
      return { firstResult: user, allResults: user ? [user] : [], changes: 0 };
    }

    if (sql.includes("FROM profiles WHERE user_id = ?1")) {
      return { firstResult: null, allResults: [], changes: 0 };
    }

    if (sql.includes("FROM community_permissions cp")) {
      return { firstResult: null, allResults: [], changes: 0 };
    }

    if (sql.includes("FROM featured_announcement")) {
      return {
        firstResult: this.announcementRow,
        allResults: this.announcementRow ? [this.announcementRow] : [],
        changes: 0,
      };
    }

    if (sql.includes("INSERT INTO featured_announcement")) {
      const [
        isVisible,
        eyebrow,
        dayNumber,
        monthLabel,
        dayCaption,
        statusBadge,
        title,
        description,
        note,
        ctaLabel,
        ctaHref,
        updatedAt,
        updatedBy,
      ] = bindings as [
        number,
        string,
        string,
        string,
        string,
        string,
        string,
        string,
        string,
        string,
        string,
        string,
        string,
      ];

      this.announcementRow = {
        id: "primary",
        is_visible: isVisible,
        eyebrow,
        day_number: dayNumber,
        month_label: monthLabel,
        day_caption: dayCaption,
        status_badge: statusBadge,
        title,
        description,
        note,
        cta_label: ctaLabel,
        cta_href: ctaHref,
        updated_at: updatedAt,
        updated_by: updatedBy,
      };
      return { firstResult: null, allResults: [], changes: 1 };
    }

    if (sql.includes("INSERT INTO audit_logs")) {
      this.auditLogs.push({ action: "announcement.update" });
      return { firstResult: null, allResults: [], changes: 1 };
    }

    return { firstResult: null, allResults: [], changes: 0 };
  }

  prepare(sql: string) {
    const self = this;
    const makeHandle = (bindings: unknown[]) => ({
      bind(...nextBindings: unknown[]) {
        return makeHandle(nextBindings);
      },
      async first<T>() {
        return self.execStatement(sql, bindings).firstResult as T | null;
      },
      async all<T>() {
        return { results: self.execStatement(sql, bindings).allResults as T[] };
      },
      async run() {
        const res = self.execStatement(sql, bindings);
        return { success: true, meta: { changes: res.changes } };
      },
      _exec() {
        const res = self.execStatement(sql, bindings);
        return { success: true, meta: { changes: res.changes } };
      },
    });
    return makeHandle([]);
  }

  async batch(statements: Array<{ _exec: () => { success: boolean; meta: { changes: number } } }>) {
    return statements.map((stmt) => stmt._exec());
  }
}

async function makeSignedToken(
  privateKey: CryptoKey,
  sub: string,
  email: string,
): Promise<string> {
  return new SignJWT({ email, email_verified: true })
    .setProtectedHeader({ alg: "ES256", kid: "test-key" })
    .setIssuer(TEST_ISSUER)
    .setAudience(TEST_AUDIENCE)
    .setSubject(sub)
    .setIssuedAt()
    .setExpirationTime("15m")
    .sign(privateKey);
}

describe("Homepage Featured Announcement Public & Admin API", () => {
  it("allows public read, blocks non-admin updates, and lets platform_admin update", async () => {
    const { publicKey, privateKey } = await generateKeyPair("ES256");
    const jwk = await exportJWK(publicKey);
    const jwks = createLocalJWKSet({ keys: [{ ...jwk, kid: "test-key", alg: "ES256" }] });

    const db = new AnnouncementMockD1();
    const app = createApp({
      auth: {
        getKey: jwks,
        issuer: TEST_ISSUER,
        audience: TEST_AUDIENCE,
      },
    });

    const env: Env = {
      ENVIRONMENT: "test",
      ALLOWED_ORIGINS: "http://localhost:3000",
      SUPABASE_JWT_ISSUER: TEST_ISSUER,
      SUPABASE_JWT_AUDIENCE: TEST_AUDIENCE,
      QR_TOKEN_PEPPER: "test-pepper",
      DB: db as unknown as D1Database,
      MEDIA_BUCKET: {} as R2Bucket,
    };

    const adminToken = await makeSignedToken(privateKey, "sub-admin", "admin@example.com");
    const memberToken = await makeSignedToken(privateKey, "sub-member", "member@example.com");

    // 1. Public read returns default fallback when row not yet written
    const pubRes1 = await app.request("/v1/public/announcement", {}, env);
    assert.equal(pubRes1.status, 200);
    const pubBody1 = (await pubRes1.json()) as { dayNumber: string; isVisible: boolean };
    assert.equal(pubBody1.dayNumber, "3");
    assert.equal(pubBody1.isVisible, true);

    const payload = {
      isVisible: true,
      eyebrow: "Yaklaşan Zirve",
      dayNumber: "15",
      monthLabel: "Mayıs",
      dayCaption: "Mühendislik Kariyer Günü",
      statusBadge: "Kayıtlar Açıldı",
      title: "GİBTÜ Mühendislik ve Teknoloji Zirvesi",
      description: "Tüm bölümlerden öğrenci ve mezunlarımızın katılacağı kariyer zirvesi.",
      note: "Katılım ücretsizdir.",
      ctaLabel: "Etkinliklere Git",
      ctaHref: "/events",
    };

    // 2. Non-admin gets 403
    const memberRes = await app.request(
      "/v1/admin/announcement",
      {
        method: "PUT",
        headers: {
          Authorization: `Bearer ${memberToken}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify(payload),
      },
      env,
    );
    assert.equal(memberRes.status, 403);

    // 3. Admin updates announcement
    const adminRes = await app.request(
      "/v1/admin/announcement",
      {
        method: "PUT",
        headers: {
          Authorization: `Bearer ${adminToken}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify(payload),
      },
      env,
    );
    assert.equal(adminRes.status, 200);
    assert.equal(db.auditLogs.length, 1);

    // 4. Public read now returns updated announcement
    const pubRes2 = await app.request("/v1/public/announcement", {}, env);
    assert.equal(pubRes2.status, 200);
    const pubBody2 = (await pubRes2.json()) as { title: string; dayNumber: string };
    assert.equal(pubBody2.title, "GİBTÜ Mühendislik ve Teknoloji Zirvesi");
    assert.equal(pubBody2.dayNumber, "15");
  });
});
