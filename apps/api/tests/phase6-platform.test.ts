import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { createLocalJWKSet, exportJWK, generateKeyPair, SignJWT } from "jose";
import { createApp } from "../src/index";
import type { Env } from "../src/env";

const TEST_ISSUER = "https://example-project.supabase.co/auth/v1";
const TEST_AUDIENCE = "authenticated";

class MockR2Bucket {
  public objects = new Map<string, { body: Uint8Array; contentType: string }>();

  async put(
    key: string,
    value: ArrayBuffer | ArrayBufferView,
    opts?: { httpMetadata?: { contentType?: string } },
  ) {
    const bytes =
      value instanceof Uint8Array ? value : new Uint8Array(value as ArrayBuffer);
    this.objects.set(key, {
      body: bytes,
      contentType: opts?.httpMetadata?.contentType ?? "application/octet-stream",
    });
  }

  async get(key: string) {
    const found = this.objects.get(key);
    if (!found) return null;
    return {
      body: new ReadableStream({
        start(controller) {
          controller.enqueue(found.body);
          controller.close();
        },
      }),
      httpMetadata: { contentType: found.contentType },
    };
  }

  async delete(key: string) {
    this.objects.delete(key);
  }
}

class Phase6MockD1 {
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
      id: "u-student",
      supabase_user_id: "sub-student",
      email: "student@example.com",
      role: "member",
      verification_status: "verified",
      verified_at: "2026-11-23T00:00:00Z",
      rejection_reason: null,
    },
  ];

  public profiles = new Map<string, Record<string, unknown>>([
    [
      "u-admin",
      {
        user_id: "u-admin",
        full_name: "Portal Admin",
        user_type: "alumni",
        department: "Bilgisayar Mühendisliği",
        entry_year: 2020,
        graduation_year: 2024,
        headline: "Senior Engineer",
        company: "Tech Corp",
        job_title: "Backend Lead",
        employment_status: "working",
        city: "Gaziantep",
        bio: "GİBTÜ mezunu",
        skills_json: JSON.stringify(["TypeScript", "Cloudflare"]),
        interests_json: JSON.stringify(["Distributed Systems"]),
        contact_email: "admin.public@example.com",
        phone: null,
        linkedin_url: null,
        github_url: null,
        website_url: null,
        avatar_key: null,
        cv_key: null,
        directory_visible: 1,
        show_contact_info: 1,
        show_professional_links: 1,
        show_cv: 0,
      },
    ],
    [
      "u-student",
      {
        user_id: "u-student",
        full_name: "Öğrenci Ali",
        user_type: "student",
        department: "Yapay Zeka ve Veri Mühendisliği",
        entry_year: 2024,
        graduation_year: null,
        headline: null,
        company: null,
        job_title: null,
        employment_status: "seeking_internship",
        city: "Gaziantep",
        bio: null,
        skills_json: JSON.stringify(["Python"]),
        interests_json: JSON.stringify(["AI"]),
        contact_email: null,
        phone: null,
        linkedin_url: null,
        github_url: null,
        website_url: null,
        avatar_key: null,
        cv_key: null,
        directory_visible: 1,
        show_contact_info: 0,
        show_professional_links: 0,
        show_cv: 0,
      },
    ],
  ]);

  public communities = [
    { id: "comm_yazek", slug: "yazek", name: "YAZEK" },
    { id: "comm_rep", slug: "rep", name: "REP" },
  ];

  public events = [
    {
      id: "evt-md",
      title: "3 Aralık Dünya Mühendisler Günü",
      community_id: null,
      capacity: 100,
      registered_count: 0,
      status: "published",
      checkin_code: "GIBTU-MD2026",
      badge_title: "3 Aralık Dünya Mühendisler Günü Rozeti",
      badge_description: "Etkinliğe katılım rozeti",
    },
  ];

  public registrations: Array<{
    id: string;
    event_id: string;
    user_id: string;
    status: "confirmed" | "cancelled";
  }> = [];

  public tickets: Array<{
    id: string;
    registration_id: string;
    event_id: string;
    user_id: string;
    status: "active" | "checked_in" | "cancelled";
    checked_in_at: string | null;
  }> = [];

  public userBadges: Array<{
    id: string;
    user_id: string;
    event_id: string;
    badge_title: string;
    badge_description: string | null;
    awarded_at: string;
  }> = [];

  public posts: Array<{
    id: string;
    author_user_id: string;
    category: string;
    title: string;
    content: string;
    created_at: string;
  }> = [];

  public comments: Array<{
    id: string;
    post_id: string;
    author_user_id: string;
    content: string;
    created_at: string;
  }> = [];

  public likes: Array<{ post_id: string; user_id: string }> = [];

  private execStatement(rawSql: string, bindings: unknown[]) {
    const sql = rawSql.replace(/\s+/g, " ").trim();

    if (sql.includes("FROM users WHERE supabase_user_id = ?1")) {
      const sub = bindings[0] as string;
      const user = this.users.find((u) => u.supabase_user_id === sub) ?? null;
      return { firstResult: user, allResults: user ? [user] : [], changes: 0 };
    }

    if (sql.includes("FROM profiles WHERE user_id = ?1")) {
      const userId = bindings[0] as string;
      const p = this.profiles.get(userId) ?? null;
      return { firstResult: p, allResults: p ? [p] : [], changes: 0 };
    }

    if (sql.includes("FROM community_permissions cp")) {
      return { firstResult: null, allResults: [], changes: 0 };
    }

    // CV update
    if (sql.includes("UPDATE profiles SET cv_key = ?1")) {
      const [cvKey, , userId] = bindings as [string | null, string, string];
      const p = this.profiles.get(userId);
      if (p) p.cv_key = cvKey;
      return { firstResult: null, allResults: [], changes: p ? 1 : 0 };
    }

    if (sql.includes("SELECT directory_visible, show_cv FROM profiles WHERE user_id = ?1")) {
      const userId = bindings[0] as string;
      const p = this.profiles.get(userId) ?? null;
      return { firstResult: p, allResults: p ? [p] : [], changes: 0 };
    }

    // Member profile detail
    if (sql.includes("FROM users u INNER JOIN profiles p ON p.user_id = u.id WHERE")) {
      const userId = bindings[0] as string;
      const p = this.profiles.get(userId) ?? null;
      return { firstResult: p, allResults: p ? [p] : [], changes: 0 };
    }

    if (sql.includes("FROM user_badges WHERE user_id = ?1")) {
      const userId = bindings[0] as string;
      const rows = this.userBadges.filter((b) => b.user_id === userId);
      return { firstResult: rows[0] ?? null, allResults: rows, changes: 0 };
    }

    // Self check-in event lookup
    if (sql.includes("FROM events WHERE checkin_code = ?1")) {
      const code = bindings[0] as string;
      const ev = this.events.find((e) => e.checkin_code === code && e.status === "published") ?? null;
      return { firstResult: ev, allResults: ev ? [ev] : [], changes: 0 };
    }

    if (sql.includes("FROM registrations WHERE event_id = ?1 AND user_id = ?2")) {
      const [eventId, userId] = bindings as [string, string];
      const reg =
        this.registrations.find((r) => r.event_id === eventId && r.user_id === userId) ?? null;
      return { firstResult: reg, allResults: reg ? [reg] : [], changes: 0 };
    }

    if (sql.includes("SELECT id, status, checked_in_at FROM tickets WHERE registration_id = ?1")) {
      const regId = bindings[0] as string;
      const tk = this.tickets.find((t) => t.registration_id === regId) ?? null;
      return { firstResult: tk, allResults: tk ? [tk] : [], changes: 0 };
    }

    if (sql.includes("SET registered_count = registered_count + 1")) {
      const [, eventId] = bindings as [string, string];
      const ev = this.events.find((e) => e.id === eventId && e.registered_count < e.capacity);
      if (!ev) return { firstResult: null, allResults: [], changes: 0 };
      ev.registered_count += 1;
      return { firstResult: null, allResults: [], changes: 1 };
    }

    if (sql.includes("INSERT INTO registrations")) {
      const [id, eventId, userId] = bindings as [string, string, string];
      this.registrations.push({ id, event_id: eventId, user_id: userId, status: "confirmed" });
      return { firstResult: null, allResults: [], changes: 1 };
    }

    if (sql.includes("INSERT INTO tickets")) {
      const [id, registrationId, eventId, userId, , , now] = bindings as [
        string,
        string,
        string,
        string,
        string,
        string,
        string,
      ];
      this.tickets.push({
        id,
        registration_id: registrationId,
        event_id: eventId,
        user_id: userId,
        status: "checked_in",
        checked_in_at: now,
      });
      return { firstResult: null, allResults: [], changes: 1 };
    }

    if (sql.includes("INSERT INTO user_badges")) {
      const [id, userId, eventId, badgeTitle, badgeDesc, awardedAt] = bindings as [
        string,
        string,
        string,
        string,
        string | null,
        string,
      ];
      const exists = this.userBadges.some(
        (b) => b.user_id === userId && b.event_id === eventId,
      );
      if (!exists) {
        this.userBadges.push({
          id,
          user_id: userId,
          event_id: eventId,
          badge_title: badgeTitle,
          badge_description: badgeDesc,
          awarded_at: awardedAt,
        });
      }
      return { firstResult: null, allResults: [], changes: exists ? 0 : 1 };
    }

    // Communities
    if (sql.includes("SELECT id FROM communities WHERE slug = ?1")) {
      const slug = bindings[0] as string;
      const found = this.communities.find((c) => c.slug === slug) ?? null;
      return { firstResult: found, allResults: found ? [found] : [], changes: 0 };
    }

    if (sql.includes("INSERT INTO communities")) {
      const [id, slug, name] = bindings as [string, string, string];
      this.communities.push({ id, slug, name });
      return { firstResult: null, allResults: [], changes: 1 };
    }

    // Network feed
    if (sql.includes("INSERT INTO network_posts")) {
      const [id, authorUserId, category, title, content, createdAt] = bindings as [
        string,
        string,
        string,
        string,
        string,
        string,
      ];
      this.posts.push({
        id,
        author_user_id: authorUserId,
        category,
        title,
        content,
        created_at: createdAt,
      });
      return { firstResult: null, allResults: [], changes: 1 };
    }

    if (sql.includes("FROM network_posts np")) {
      const viewerId = bindings[0] as string;
      const rows = this.posts.map((p) => {
        const prof = this.profiles.get(p.author_user_id)!;
        return {
          ...p,
          author_name: prof.full_name,
          author_user_type: prof.user_type,
          author_department: prof.department,
          author_job_title: prof.job_title,
          author_company: prof.company,
          like_count: this.likes.filter((l) => l.post_id === p.id).length,
          liked_by_me: this.likes.some((l) => l.post_id === p.id && l.user_id === viewerId) ? 1 : 0,
        };
      });
      return { firstResult: rows[0] ?? null, allResults: rows, changes: 0 };
    }

    if (sql.includes("FROM network_comments nc")) {
      const rows = this.comments.map((c) => {
        const prof = this.profiles.get(c.author_user_id)!;
        return {
          ...c,
          author_name: prof.full_name,
          author_user_type: prof.user_type,
          author_department: prof.department,
        };
      });
      return { firstResult: rows[0] ?? null, allResults: rows, changes: 0 };
    }

    if (sql.includes("SELECT id FROM network_posts WHERE id = ?1")) {
      const postId = bindings[0] as string;
      const found = this.posts.find((p) => p.id === postId) ?? null;
      return { firstResult: found, allResults: found ? [found] : [], changes: 0 };
    }

    if (sql.includes("INSERT INTO network_comments")) {
      const [id, postId, authorUserId, content, createdAt] = bindings as [
        string,
        string,
        string,
        string,
        string,
      ];
      this.comments.push({
        id,
        post_id: postId,
        author_user_id: authorUserId,
        content,
        created_at: createdAt,
      });
      return { firstResult: null, allResults: [], changes: 1 };
    }

    if (sql.includes("SELECT post_id FROM network_likes")) {
      const [postId, userId] = bindings as [string, string];
      const found = this.likes.find((l) => l.post_id === postId && l.user_id === userId) ?? null;
      return { firstResult: found, allResults: found ? [found] : [], changes: 0 };
    }

    if (sql.includes("INSERT INTO network_likes")) {
      const [postId, userId] = bindings as [string, string];
      this.likes.push({ post_id: postId, user_id: userId });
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

describe("Phase 6 Platform Vision: CV PDF, Self Check-In + Badges, Super Admin Communities, and Network Feed", () => {
  it("supports PDF CV upload with privacy, venue self check-in awarding badges shown on member profile, new communities, and network posts", async () => {
    const { publicKey, privateKey } = await generateKeyPair("ES256");
    const jwk = await exportJWK(publicKey);
    const jwks = createLocalJWKSet({ keys: [{ ...jwk, kid: "test-key", alg: "ES256" }] });

    const db = new Phase6MockD1();
    const r2 = new MockR2Bucket();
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
      MEDIA_BUCKET: r2 as unknown as R2Bucket,
    };

    const adminToken = await makeSignedToken(privateKey, "sub-admin", "admin@example.com");
    const studentToken = await makeSignedToken(privateKey, "sub-student", "student@example.com");

    // 1. Upload valid PDF CV for student (show_cv=0 -> admin gets 403, student gets 200)
    const pdfBytes = new TextEncoder().encode("%PDF-1.4\n%fake-pdf");
    const form = new FormData();
    form.append("file", new File([pdfBytes], "cv.pdf", { type: "application/pdf" }));

    const cvUploadRes = await app.request(
      "/v1/profile/cv",
      {
        method: "POST",
        headers: { Authorization: `Bearer ${studentToken}` },
        body: form,
      },
      env,
    );
    assert.equal(cvUploadRes.status, 200);
    const cvBody = (await cvUploadRes.json()) as { cvKey: string };
    const [, userId, filename] = cvBody.cvKey.split("/");

    const adminReadPrivateCv = await app.request(
      `/v1/media/cv/${userId}/${filename}`,
      { headers: { Authorization: `Bearer ${adminToken}` } },
      env,
    );
    assert.equal(adminReadPrivateCv.status, 403);

    const selfReadCv = await app.request(
      `/v1/media/cv/${userId}/${filename}`,
      { headers: { Authorization: `Bearer ${studentToken}` } },
      env,
    );
    assert.equal(selfReadCv.status, 200);

    // 2. Student self check-in via venue code -> checked_in + badge awarded
    const selfCheckInRes = await app.request(
      "/v1/events/self-check-in",
      {
        method: "POST",
        headers: {
          Authorization: `Bearer ${studentToken}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ code: "gibtu-md2026" }),
      },
      env,
    );
    assert.equal(selfCheckInRes.status, 200);
    const checkInBody = (await selfCheckInRes.json()) as {
      result: string;
      awardedBadge: { badgeTitle: string } | null;
    };
    assert.equal(checkInBody.result, "checked_in");
    assert.equal(
      checkInBody.awardedBadge?.badgeTitle,
      "3 Aralık Dünya Mühendisler Günü Rozeti",
    );

    // 3. Earned badge appears on member profile page API
    const profileDetailRes = await app.request(
      "/v1/directory/u-student",
      { headers: { Authorization: `Bearer ${adminToken}` } },
      env,
    );
    assert.equal(profileDetailRes.status, 200);
    const detailBody = (await profileDetailRes.json()) as {
      badges: Array<{ badgeTitle: string }>;
    };
    assert.equal(detailBody.badges.length, 1);
    assert.equal(detailBody.badges[0]?.badgeTitle, "3 Aralık Dünya Mühendisler Günü Rozeti");

    // 4. Super admin creates a new community
    const newCommRes = await app.request(
      "/v1/admin/communities",
      {
        method: "POST",
        headers: {
          Authorization: `Bearer ${adminToken}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          name: "IEEE GİBTÜ",
          slug: "ieee-gibtu",
          description: "Yeni katılan mühendislik topluluğu",
        }),
      },
      env,
    );
    assert.equal(newCommRes.status, 201);

    // 5. Network feed: student posts advice, admin comments & likes
    const postRes = await app.request(
      "/v1/network",
      {
        method: "POST",
        headers: {
          Authorization: `Bearer ${studentToken}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          category: "advice",
          title: "Staj mülakatları için öneriler",
          content: "Mezunlarımızın backend mülakatları için tavsiyelerini bekliyorum.",
        }),
      },
      env,
    );
    assert.equal(postRes.status, 201);
    const createdPost = (await postRes.json()) as { id: string };

    const commentRes = await app.request(
      `/v1/network/${createdPost.id}/comments`,
      {
        method: "POST",
        headers: {
          Authorization: `Bearer ${adminToken}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ content: "Sistem tasarımı temellerine mutlaka çalışın." }),
      },
      env,
    );
    assert.equal(commentRes.status, 201);

    const likeRes = await app.request(
      `/v1/network/${createdPost.id}/like`,
      {
        method: "POST",
        headers: { Authorization: `Bearer ${adminToken}` },
      },
      env,
    );
    assert.equal(likeRes.status, 200);

    const feedRes = await app.request(
      "/v1/network",
      { headers: { Authorization: `Bearer ${studentToken}` } },
      env,
    );
    assert.equal(feedRes.status, 200);
    const feedBody = (await feedRes.json()) as {
      items: Array<{ likeCount: number; comments: Array<{ content: string }> }>;
    };
    assert.equal(feedBody.items.length, 1);
    assert.equal(feedBody.items[0]?.likeCount, 1);
    assert.equal(feedBody.items[0]?.comments.length, 1);
  });
});
