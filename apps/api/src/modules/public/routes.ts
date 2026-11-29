import { Hono } from "hono";
import type { Env } from "../../env";
import { getFeaturedAnnouncement } from "../../lib/db/announcement";

export function createPublicRoutes() {
  const pub = new Hono<{ Bindings: Env }>();

  pub.get("/announcement", async (c) => {
    const item = await getFeaturedAnnouncement(c.env.DB);
    return c.json(item, 200);
  });

  return pub;
}
