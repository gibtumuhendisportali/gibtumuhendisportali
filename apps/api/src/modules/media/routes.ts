import { Hono } from "hono";
import type { ApiErrorResponse } from "@gibtu/shared";
import type { Env } from "../../env";
import { isSafeAvatarKey, isSafeCvKey } from "../../lib/storage/avatar";
import { createRequireAuthMiddleware, type AuthMiddlewareOptions } from "../../middleware/auth";
import {
  requireIdentityRecord,
  requireVerifiedMember,
  type AuthorizationVariables,
} from "../../middleware/authorization";

export function createMediaRoutes(options: AuthMiddlewareOptions = {}) {
  const media = new Hono<{ Bindings: Env; Variables: AuthorizationVariables }>();
  const requireAuth = createRequireAuthMiddleware(options);

  media.use("*", requireAuth, requireIdentityRecord, requireVerifiedMember);

  media.get("/avatars/:userId/:filename", async (c) => {
    const userId = c.req.param("userId");
    const filename = c.req.param("filename");
    const key = `avatars/${userId}/${filename}`;

    if (!isSafeAvatarKey(key)) {
      const payload: ApiErrorResponse = {
        error: {
          code: "INVALID_MEDIA_KEY",
          message: "Geçersiz medya anahtarı.",
        },
      };
      return c.json(payload, 400);
    }

    const object = await c.env.MEDIA_BUCKET.get(key);
    if (!object) {
      const payload: ApiErrorResponse = {
        error: {
          code: "NOT_FOUND",
          message: "Görsel bulunamadı.",
        },
      };
      return c.json(payload, 404);
    }

    const headers = new Headers();
    headers.set("Content-Type", object.httpMetadata?.contentType ?? "application/octet-stream");
    headers.set("Cache-Control", "private, max-age=3600");
    headers.set("X-Content-Type-Options", "nosniff");

    return new Response(object.body, {
      status: 200,
      headers,
    });
  });

  media.get("/cv/:userId/:filename", async (c) => {
    const member = c.get("currentMember");
    const userId = c.req.param("userId");
    const filename = c.req.param("filename");
    const key = `cvs/${userId}/${filename}`;

    if (!isSafeCvKey(key)) {
      const payload: ApiErrorResponse = {
        error: {
          code: "INVALID_MEDIA_KEY",
          message: "Geçersiz CV anahtarı.",
        },
      };
      return c.json(payload, 400);
    }

    if (member.id !== userId) {
      const profileRow = await c.env.DB.prepare(
        `SELECT directory_visible, show_cv FROM profiles WHERE user_id = ?1 LIMIT 1`,
      )
        .bind(userId)
        .first<{ directory_visible: number; show_cv: number }>();

      if (!profileRow || profileRow.directory_visible !== 1 || profileRow.show_cv !== 1) {
        const payload: ApiErrorResponse = {
          error: {
            code: "FORBIDDEN",
            message: "Bu CV dosyasını görüntüleme yetkiniz yok.",
          },
        };
        return c.json(payload, 403);
      }
    }

    const object = await c.env.MEDIA_BUCKET.get(key);
    if (!object) {
      const payload: ApiErrorResponse = {
        error: {
          code: "NOT_FOUND",
          message: "CV dosyası bulunamadı.",
        },
      };
      return c.json(payload, 404);
    }

    const headers = new Headers();
    headers.set("Content-Type", "application/pdf");
    headers.set("Content-Disposition", 'inline; filename="cv.pdf"');
    headers.set("Cache-Control", "private, max-age=3600");
    headers.set("X-Content-Type-Options", "nosniff");

    return new Response(object.body, {
      status: 200,
      headers,
    });
  });

  return media;
}
