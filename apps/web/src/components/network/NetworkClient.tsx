"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import {
  NETWORK_CATEGORIES,
  type Dictionary,
  type NetworkCategory,
  type NetworkPostItem,
} from "@gibtu/shared";

interface NetworkClientProps {
  initialPosts: NetworkPostItem[];
  dict: Dictionary["network"];
  dashboardDict: Dictionary["dashboard"];
}

export function NetworkClient({
  initialPosts,
  dict,
  dashboardDict,
}: NetworkClientProps) {
  const router = useRouter();
  const [posts, setPosts] = useState<NetworkPostItem[]>(initialPosts);
  const [activeCategory, setActiveCategory] = useState<"all" | NetworkCategory>("all");

  const [category, setCategory] = useState<NetworkCategory>("advice");
  const [title, setTitle] = useState("");
  const [content, setContent] = useState("");
  const [publishing, setPublishing] = useState(false);

  const [commentDrafts, setCommentDrafts] = useState<Record<string, string>>({});
  const [busyPostId, setBusyPostId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const categoryLabels: Record<NetworkCategory, string> = {
    advice: dict.categoryAdvice,
    career: dict.categoryCareer,
    project: dict.categoryProject,
    experience: dict.categoryExperience,
  };

  async function handlePublish(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setPublishing(true);
    setError(null);
    try {
      const response = await fetch("/api/portal/network", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ category, title, content }),
      });
      const payload = (await response.json().catch(() => ({}))) as {
        error?: { message?: string };
      };
      if (!response.ok) {
        setError(payload.error?.message ?? "Paylaşım oluşturulamadı.");
        return;
      }
      setTitle("");
      setContent("");
      router.refresh();
      window.location.reload();
    } catch {
      setError("Bağlantı hatası oluştu.");
    } finally {
      setPublishing(false);
    }
  }

  async function handleLike(postId: string) {
    setBusyPostId(postId);
    try {
      const response = await fetch(`/api/portal/network/${postId}/like`, {
        method: "POST",
      });
      if (!response.ok) return;
      const body = (await response.json()) as { liked: boolean };
      setPosts((prev) =>
        prev.map((p) =>
          p.id === postId
            ? {
                ...p,
                likedByMe: body.liked,
                likeCount: Math.max(0, p.likeCount + (body.liked ? 1 : -1)),
              }
            : p,
        ),
      );
    } finally {
      setBusyPostId(null);
    }
  }

  async function handleComment(postId: string) {
    const draft = (commentDrafts[postId] ?? "").trim();
    if (draft.length < 2) return;
    setBusyPostId(postId);
    setError(null);
    try {
      const response = await fetch(`/api/portal/network/${postId}/comments`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ content: draft }),
      });
      const payload = (await response.json().catch(() => ({}))) as {
        error?: { message?: string };
      };
      if (!response.ok) {
        setError(payload.error?.message ?? "Yorum eklenemedi.");
        return;
      }
      setCommentDrafts((prev) => ({ ...prev, [postId]: "" }));
      router.refresh();
      window.location.reload();
    } finally {
      setBusyPostId(null);
    }
  }

  async function handleDelete(postId: string) {
    setBusyPostId(postId);
    try {
      const response = await fetch(`/api/portal/network/${postId}`, {
        method: "DELETE",
      });
      if (!response.ok) return;
      setPosts((prev) => prev.filter((p) => p.id !== postId));
      router.refresh();
    } finally {
      setBusyPostId(null);
    }
  }

  const visiblePosts =
    activeCategory === "all"
      ? posts
      : posts.filter((p) => p.category === activeCategory);

  return (
    <div className="space-y-8">
      {error && (
        <div className="border border-red-300 bg-red-50 px-4 py-3 text-sm text-red-900">
          {error}
        </div>
      )}

      {/* Compose */}
      <section className="border border-border bg-surface p-6">
        <h2 className="font-heading text-xl font-semibold text-navy">
          {dict.composeTitle}
        </h2>
        <form onSubmit={(e) => void handlePublish(e)} className="mt-4 space-y-4">
          <div className="grid gap-4 md:grid-cols-3">
            <div>
              <label className="mb-1.5 block text-xs font-medium uppercase tracking-wide text-muted">
                {dict.categoryLabel}
              </label>
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value as NetworkCategory)}
                className="w-full border border-border bg-paper px-3 py-2 text-sm text-ink focus:border-navy focus:outline-none"
              >
                {NETWORK_CATEGORIES.map((cat) => (
                  <option key={cat} value={cat}>
                    {categoryLabels[cat]}
                  </option>
                ))}
              </select>
            </div>
            <div className="md:col-span-2">
              <label className="mb-1.5 block text-xs font-medium uppercase tracking-wide text-muted">
                {dict.titleLabel}
              </label>
              <input
                type="text"
                required
                minLength={4}
                maxLength={140}
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                className="w-full border border-border bg-paper px-3 py-2 text-sm text-ink focus:border-navy focus:outline-none"
              />
            </div>
          </div>

          <div>
            <label className="mb-1.5 block text-xs font-medium uppercase tracking-wide text-muted">
              {dict.contentLabel}
            </label>
            <textarea
              required
              minLength={10}
              maxLength={2000}
              rows={3}
              value={content}
              onChange={(e) => setContent(e.target.value)}
              className="w-full border border-border bg-paper px-3 py-2 text-sm text-ink focus:border-navy focus:outline-none"
            />
          </div>

          <button
            type="submit"
            disabled={publishing}
            className="border border-navy bg-navy px-5 py-2 text-sm font-medium text-surface transition-colors hover:bg-navy/90 disabled:opacity-60"
          >
            {publishing ? dict.publishingButton : dict.publishButton}
          </button>
        </form>
      </section>

      {/* Filter Tabs */}
      <div className="flex flex-wrap gap-2">
        <button
          type="button"
          onClick={() => setActiveCategory("all")}
          className={`border px-3.5 py-1.5 text-xs font-medium ${
            activeCategory === "all"
              ? "border-navy bg-navy text-surface"
              : "border-border bg-surface text-navy hover:border-navy"
          }`}
        >
          {dict.allCategoriesLabel}
        </button>
        {NETWORK_CATEGORIES.map((cat) => (
          <button
            key={cat}
            type="button"
            onClick={() => setActiveCategory(cat)}
            className={`border px-3.5 py-1.5 text-xs font-medium ${
              activeCategory === cat
                ? "border-navy bg-navy text-surface"
                : "border-border bg-surface text-navy hover:border-navy"
            }`}
          >
            {categoryLabels[cat]}
          </button>
        ))}
      </div>

      {/* Feed */}
      {visiblePosts.length === 0 ? (
        <div className="border border-border bg-surface p-8 text-center text-sm text-muted">
          {dict.emptyState}
        </div>
      ) : (
        <div className="space-y-5">
          {visiblePosts.map((post) => {
            const isBusy = busyPostId === post.id;
            return (
              <article key={post.id} className="border border-border bg-surface p-6 space-y-4">
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="border border-brass bg-paper px-2.5 py-0.5 text-xs font-medium text-navy">
                        {categoryLabels[post.category]}
                      </span>
                      <Link
                        href={`/members/${post.authorUserId}`}
                        className="font-heading text-base font-semibold text-navy hover:underline"
                      >
                        {post.authorName}
                      </Link>
                      <span className="text-xs text-muted">
                        ·{" "}
                        {post.authorUserType === "alumni"
                          ? dashboardDict.userTypeAlumni
                          : dashboardDict.userTypeStudent}{" "}
                        · {post.authorDepartment}
                      </span>
                    </div>
                    {(post.authorJobTitle || post.authorCompany) && (
                      <p className="mt-1 text-xs text-muted">
                        {[post.authorJobTitle, post.authorCompany].filter(Boolean).join(" · ")}
                      </p>
                    )}
                  </div>
                  <span className="text-xs text-muted">
                    {new Date(post.createdAt).toLocaleString("tr-TR")}
                  </span>
                </div>

                <div>
                  <h3 className="font-heading text-xl font-semibold text-navy">
                    {post.title}
                  </h3>
                  <p className="mt-2 whitespace-pre-line text-sm leading-relaxed text-ink">
                    {post.content}
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-3 border-t border-border pt-3">
                  <button
                    type="button"
                    disabled={isBusy}
                    onClick={() => void handleLike(post.id)}
                    className={`border px-3 py-1 text-xs font-medium ${
                      post.likedByMe
                        ? "border-brass bg-brass/15 text-navy"
                        : "border-border bg-paper text-navy hover:border-navy"
                    }`}
                  >
                    {post.likedByMe ? dict.likedButton : dict.likeButton} ({post.likeCount})
                  </button>

                  <Link
                    href={`/members/${post.authorUserId}`}
                    className="border border-border bg-paper px-3 py-1 text-xs font-medium text-navy hover:border-navy"
                  >
                    {dict.viewAuthorProfile}
                  </Link>

                  {post.canDelete && (
                    <button
                      type="button"
                      disabled={isBusy}
                      onClick={() => void handleDelete(post.id)}
                      className="border border-border bg-paper px-3 py-1 text-xs font-medium text-muted hover:border-red-400 hover:text-red-800"
                    >
                      {dict.deleteButton}
                    </button>
                  )}
                </div>

                {/* Comments */}
                <div className="space-y-3 border-t border-border pt-4">
                  {post.comments.map((c) => (
                    <div key={c.id} className="border-l-2 border-brass/60 bg-paper px-4 py-2.5">
                      <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                        <Link
                          href={`/members/${c.authorUserId}`}
                          className="font-semibold text-navy hover:underline"
                        >
                          {c.authorName}
                        </Link>
                        <span className="text-muted">
                          {c.authorDepartment} ·{" "}
                          {new Date(c.createdAt).toLocaleString("tr-TR")}
                        </span>
                      </div>
                      <p className="mt-1 text-sm text-ink">{c.content}</p>
                    </div>
                  ))}

                  <form
                    onSubmit={(e) => {
                      e.preventDefault();
                      void handleComment(post.id);
                    }}
                    className="flex gap-2"
                  >
                    <input
                      type="text"
                      minLength={2}
                      maxLength={800}
                      value={commentDrafts[post.id] ?? ""}
                      onChange={(e) =>
                        setCommentDrafts((prev) => ({ ...prev, [post.id]: e.target.value }))
                      }
                      placeholder={dict.commentPlaceholder}
                      className="flex-1 border border-border bg-paper px-3 py-1.5 text-sm text-ink focus:border-navy focus:outline-none"
                    />
                    <button
                      type="submit"
                      disabled={isBusy}
                      className="border border-navy bg-navy px-4 py-1.5 text-xs font-medium text-surface hover:bg-navy/90 disabled:opacity-60"
                    >
                      {dict.commentButton}
                    </button>
                  </form>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}
