import { Hono } from "hono";
import {
  NETWORK_CATEGORIES,
  networkCommentCreateSchema,
  networkPostCreateSchema,
  type ApiErrorResponse,
  type NetworkCategory,
  type NetworkFeedResponse,
} from "@gibtu/shared";
import type { Env } from "../../env";
import {
  createNetworkComment,
  createNetworkPost,
  deleteNetworkPost,
  listNetworkPosts,
  toggleNetworkLike,
} from "../../lib/db/network";
import { createRequireAuthMiddleware, type AuthMiddlewareOptions } from "../../middleware/auth";
import {
  requireIdentityRecord,
  requireVerifiedMember,
  type AuthorizationVariables,
} from "../../middleware/authorization";

export function createNetworkRoutes(options: AuthMiddlewareOptions = {}) {
  const network = new Hono<{ Bindings: Env; Variables: AuthorizationVariables }>();
  const requireAuth = createRequireAuthMiddleware(options);

  network.use("*", requireAuth, requireIdentityRecord, requireVerifiedMember);

  network.get("/", async (c) => {
    const member = c.get("currentMember");
    const rawCategory = c.req.query("category");
    const category =
      rawCategory && (NETWORK_CATEGORIES as readonly string[]).includes(rawCategory)
        ? (rawCategory as NetworkCategory)
        : undefined;

    const items = await listNetworkPosts(c.env.DB, {
      viewerUserId: member.id,
      viewerRole: member.role,
      ...(category ? { category } : {}),
    });

    const response: NetworkFeedResponse = { items };
    return c.json(response, 200);
  });

  network.post("/", async (c) => {
    const member = c.get("currentMember");
    let rawBody: unknown;
    try {
      rawBody = await c.req.json();
    } catch {
      const payload: ApiErrorResponse = {
        error: { code: "INVALID_JSON", message: "Geçersiz JSON gövdesi." },
      };
      return c.json(payload, 400);
    }

    const parsed = networkPostCreateSchema.safeParse(rawBody);
    if (!parsed.success) {
      const payload: ApiErrorResponse = {
        error: {
          code: "VALIDATION_ERROR",
          message: parsed.error.issues[0]?.message ?? "Paylaşım bilgileri geçersiz.",
        },
      };
      return c.json(payload, 400);
    }

    const id = await createNetworkPost(c.env.DB, member.id, parsed.data);
    return c.json({ id }, 201);
  });

  network.post("/:postId/comments", async (c) => {
    const member = c.get("currentMember");
    const postId = c.req.param("postId");

    let rawBody: unknown;
    try {
      rawBody = await c.req.json();
    } catch {
      const payload: ApiErrorResponse = {
        error: { code: "INVALID_JSON", message: "Geçersiz JSON gövdesi." },
      };
      return c.json(payload, 400);
    }

    const parsed = networkCommentCreateSchema.safeParse(rawBody);
    if (!parsed.success) {
      const payload: ApiErrorResponse = {
        error: {
          code: "VALIDATION_ERROR",
          message: parsed.error.issues[0]?.message ?? "Yorum geçersiz.",
        },
      };
      return c.json(payload, 400);
    }

    const outcome = await createNetworkComment(c.env.DB, {
      postId,
      authorUserId: member.id,
      content: parsed.data.content,
    });
    if (!outcome.ok) {
      const payload: ApiErrorResponse = {
        error: { code: "NOT_FOUND", message: "Paylaşım bulunamadı." },
      };
      return c.json(payload, 404);
    }

    return c.json({ id: outcome.commentId }, 201);
  });

  network.post("/:postId/like", async (c) => {
    const member = c.get("currentMember");
    const postId = c.req.param("postId");

    const outcome = await toggleNetworkLike(c.env.DB, {
      postId,
      userId: member.id,
    });
    if (!outcome.ok) {
      const payload: ApiErrorResponse = {
        error: { code: "NOT_FOUND", message: "Paylaşım bulunamadı." },
      };
      return c.json(payload, 404);
    }

    return c.json({ liked: outcome.liked }, 200);
  });

  network.delete("/:postId", async (c) => {
    const member = c.get("currentMember");
    const postId = c.req.param("postId");

    const outcome = await deleteNetworkPost(c.env.DB, {
      postId,
      actorUserId: member.id,
      actorRole: member.role,
    });

    if (outcome === "not_found") {
      const payload: ApiErrorResponse = {
        error: { code: "NOT_FOUND", message: "Paylaşım bulunamadı." },
      };
      return c.json(payload, 404);
    }
    if (outcome === "forbidden") {
      const payload: ApiErrorResponse = {
        error: { code: "FORBIDDEN", message: "Bu paylaşımı silme yetkiniz yok." },
      };
      return c.json(payload, 403);
    }

    return c.json({ status: "deleted" }, 200);
  });

  return network;
}
