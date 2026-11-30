import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { NextRequest } from "next/server";
import {
  communityCreateSchema,
  networkPostCreateSchema,
  selfCheckInRequestSchema,
} from "@gibtu/shared";
import { updateSession } from "../src/lib/supabase/middleware";

const MOCK_CONFIG = {
  url: "https://example.supabase.co",
  anonKey: "anon-placeholder",
};

describe("Phase 6 Platform Vision schemas and route protection", () => {
  it("validates selfCheckInRequestSchema, communityCreateSchema, and networkPostCreateSchema", () => {
    assert.equal(selfCheckInRequestSchema.safeParse({ code: "GIBTU-1234ABCD" }).success, true);
    assert.equal(
      communityCreateSchema.safeParse({ name: "IEEE GİBTÜ", slug: "ieee-gibtu" }).success,
      true,
    );
    assert.equal(
      communityCreateSchema.safeParse({ name: "Test", slug: "INVALID SLUG!" }).success,
      false,
    );
    assert.equal(
      networkPostCreateSchema.safeParse({
        category: "career",
        title: "Yazılım Stajı İlanı",
        content: "Gaziantep merkezli firmamızda yaz stajı imkanı bulunmaktadır.",
      }).success,
      true,
    );
  });

  it("protects /network and /members/[id] in middleware for unauthenticated users", async () => {
    for (const path of ["/network", "/members/u-1"]) {
      const req = new NextRequest(`https://portal.example.com${path}`);
      const res = await updateSession(req, {
        getConfig: () => MOCK_CONFIG,
        createClient: () => ({
          auth: { getUser: async () => ({ data: { user: null } }) },
        }),
      });
      assert.equal(res.status, 307);
      assert.equal(
        res.headers.get("location"),
        `https://portal.example.com/login?next=${encodeURIComponent(path)}`,
      );
    }
  });
});
