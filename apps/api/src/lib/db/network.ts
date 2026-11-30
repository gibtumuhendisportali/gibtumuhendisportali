import type {
  NetworkCategory,
  NetworkCommentItem,
  NetworkPostCreateInput,
  NetworkPostItem,
  UserRole,
  UserType,
} from "@gibtu/shared";

interface PostRow {
  id: string;
  author_user_id: string;
  author_name: string;
  author_user_type: UserType;
  author_department: string;
  author_job_title: string | null;
  author_company: string | null;
  category: NetworkCategory;
  title: string;
  content: string;
  created_at: string;
  like_count: number;
  liked_by_me: number;
}

interface CommentRow {
  id: string;
  post_id: string;
  author_user_id: string;
  author_name: string;
  author_user_type: UserType;
  author_department: string;
  content: string;
  created_at: string;
}

export async function listNetworkPosts(
  db: D1Database,
  params: {
    viewerUserId: string;
    viewerRole: UserRole;
    category?: NetworkCategory;
  },
): Promise<NetworkPostItem[]> {
  const bindings: unknown[] = [params.viewerUserId];
  let whereSql = "";
  if (params.category) {
    bindings.push(params.category);
    whereSql = `WHERE np.category = ?${bindings.length}`;
  }

  const postsRes = await db
    .prepare(
      `SELECT np.id, np.author_user_id, p.full_name AS author_name,
              p.user_type AS author_user_type, p.department AS author_department,
              p.job_title AS author_job_title, p.company AS author_company,
              np.category, np.title, np.content, np.created_at,
              (SELECT COUNT(*) FROM network_likes nl WHERE nl.post_id = np.id) AS like_count,
              (SELECT COUNT(*) FROM network_likes nl2 WHERE nl2.post_id = np.id AND nl2.user_id = ?1) AS liked_by_me
       FROM network_posts np
       INNER JOIN profiles p ON p.user_id = np.author_user_id
       ${whereSql}
       ORDER BY np.created_at DESC
       LIMIT 30`,
    )
    .bind(...bindings)
    .all<PostRow>();

  const postRows = postsRes.results ?? [];
  if (postRows.length === 0) {
    return [];
  }

  const commentsRes = await db
    .prepare(
      `SELECT nc.id, nc.post_id, nc.author_user_id, p.full_name AS author_name,
              p.user_type AS author_user_type, p.department AS author_department,
              nc.content, nc.created_at
       FROM network_comments nc
       INNER JOIN profiles p ON p.user_id = nc.author_user_id
       ORDER BY nc.created_at ASC
       LIMIT 300`,
    )
    .all<CommentRow>();

  const commentsByPost = new Map<string, NetworkCommentItem[]>();
  for (const c of commentsRes.results ?? []) {
    const list = commentsByPost.get(c.post_id) ?? [];
    list.push({
      id: c.id,
      authorUserId: c.author_user_id,
      authorName: c.author_name,
      authorUserType: c.author_user_type,
      authorDepartment: c.author_department,
      content: c.content,
      createdAt: c.created_at,
    });
    commentsByPost.set(c.post_id, list);
  }

  return postRows.map((row) => ({
    id: row.id,
    authorUserId: row.author_user_id,
    authorName: row.author_name,
    authorUserType: row.author_user_type,
    authorDepartment: row.author_department,
    authorJobTitle: row.author_job_title,
    authorCompany: row.author_company,
    category: row.category,
    title: row.title,
    content: row.content,
    likeCount: Number(row.like_count ?? 0),
    likedByMe: Number(row.liked_by_me ?? 0) > 0,
    canDelete:
      params.viewerRole === "platform_admin" || row.author_user_id === params.viewerUserId,
    comments: commentsByPost.get(row.id) ?? [],
    createdAt: row.created_at,
  }));
}

export async function createNetworkPost(
  db: D1Database,
  authorUserId: string,
  input: NetworkPostCreateInput,
): Promise<string> {
  const id = crypto.randomUUID();
  const now = new Date().toISOString();
  await db
    .prepare(
      `INSERT INTO network_posts (id, author_user_id, category, title, content, created_at)
       VALUES (?1, ?2, ?3, ?4, ?5, ?6)`,
    )
    .bind(id, authorUserId, input.category, input.title, input.content, now)
    .run();
  return id;
}

export async function createNetworkComment(
  db: D1Database,
  params: { postId: string; authorUserId: string; content: string },
): Promise<{ ok: true; commentId: string } | { ok: false }> {
  const post = await db
    .prepare(`SELECT id FROM network_posts WHERE id = ?1 LIMIT 1`)
    .bind(params.postId)
    .first<{ id: string }>();

  if (!post) {
    return { ok: false };
  }

  const commentId = crypto.randomUUID();
  const now = new Date().toISOString();
  await db
    .prepare(
      `INSERT INTO network_comments (id, post_id, author_user_id, content, created_at)
       VALUES (?1, ?2, ?3, ?4, ?5)`,
    )
    .bind(commentId, params.postId, params.authorUserId, params.content, now)
    .run();
  return { ok: true, commentId };
}

export async function toggleNetworkLike(
  db: D1Database,
  params: { postId: string; userId: string },
): Promise<{ ok: true; liked: boolean } | { ok: false }> {
  const post = await db
    .prepare(`SELECT id FROM network_posts WHERE id = ?1 LIMIT 1`)
    .bind(params.postId)
    .first<{ id: string }>();

  if (!post) {
    return { ok: false };
  }

  const existing = await db
    .prepare(`SELECT post_id FROM network_likes WHERE post_id = ?1 AND user_id = ?2 LIMIT 1`)
    .bind(params.postId, params.userId)
    .first<{ post_id: string }>();

  if (existing) {
    await db
      .prepare(`DELETE FROM network_likes WHERE post_id = ?1 AND user_id = ?2`)
      .bind(params.postId, params.userId)
      .run();
    return { ok: true, liked: false };
  }

  await db
    .prepare(
      `INSERT INTO network_likes (post_id, user_id, created_at) VALUES (?1, ?2, ?3)`,
    )
    .bind(params.postId, params.userId, new Date().toISOString())
    .run();
  return { ok: true, liked: true };
}

export async function deleteNetworkPost(
  db: D1Database,
  params: { postId: string; actorUserId: string; actorRole: UserRole },
): Promise<"deleted" | "not_found" | "forbidden"> {
  const post = await db
    .prepare(`SELECT id, author_user_id FROM network_posts WHERE id = ?1 LIMIT 1`)
    .bind(params.postId)
    .first<{ id: string; author_user_id: string }>();

  if (!post) {
    return "not_found";
  }

  if (params.actorRole !== "platform_admin" && post.author_user_id !== params.actorUserId) {
    return "forbidden";
  }

  await db.prepare(`DELETE FROM network_posts WHERE id = ?1`).bind(params.postId).run();
  return "deleted";
}
