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

function getInitials(name: string): string {
  const parts = name.trim().split(/\s+/);
  if (parts.length >= 2) {
    return `${parts[0]?.charAt(0) ?? ""}${parts[parts.length - 1]?.charAt(0) ?? ""}`.toUpperCase();
  }
  return name.charAt(0).toUpperCase();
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
  const [confirmDeletePostId, setConfirmDeletePostId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const categoryLabels: Record<NetworkCategory, string> = {
    advice: dict.categoryAdvice,
    career: dict.categoryCareer,
    project: dict.categoryProject,
    experience: dict.categoryExperience,
  };

  const categoryStyles: Record<NetworkCategory, string> = {
    advice: "border-navy/25 bg-navy/5 text-navy",
    career: "border-brass/50 bg-brass/10 text-navy",
    project: "border-sage/50 bg-sage/10 text-navy",
    experience: "border-border bg-paper text-navy",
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
    setError(null);
    try {
      const response = await fetch(`/api/portal/network/${postId}`, {
        method: "DELETE",
      });
      if (!response.ok) {
        const payload = (await response.json().catch(() => ({}))) as {
          error?: { message?: string };
        };
        setError(payload.error?.message ?? "Paylaşım silinemedi.");
        return;
      }
      setConfirmDeletePostId(null);
      setPosts((prev) => prev.filter((p) => p.id !== postId));
      router.refresh();
    } catch {
      setError("Paylaşım silinirken bağlantı hatası oluştu.");
    } finally {
      setBusyPostId(null);
    }
  }

  const visiblePosts =
    activeCategory === "all"
      ? posts
      : posts.filter((p) => p.category === activeCategory);

  return (
    <div className="space-y-6">
      {error && (
        <div className="rounded-lg border border-red-300 bg-red-50 px-4 py-3 text-sm text-red-900">
          {error}
        </div>
      )}

      {/* Compose Card */}
      <section className="rounded-xl border border-border bg-surface p-5 shadow-sm sm:p-6">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="font-heading text-lg font-semibold text-navy">
            {dict.composeTitle}
          </h2>
          <span className="text-xs text-muted">Toplulukla soru, fırsat veya deneyim paylaşın</span>
        </div>

        <form onSubmit={(e) => void handlePublish(e)} className="mt-4 space-y-4">
          <div>
            <p className="mb-2 text-[11px] font-medium uppercase tracking-wider text-muted">
              {dict.categoryLabel}
            </p>
            <div className="flex flex-wrap gap-2">
              {NETWORK_CATEGORIES.map((cat) => {
                const selected = category === cat;
                return (
                  <button
                    key={cat}
                    type="button"
                    onClick={() => setCategory(cat)}
                    className={`rounded-full border px-3.5 py-1.5 text-xs font-medium transition-all ${
                      selected
                        ? "border-navy bg-navy text-surface shadow-sm"
                        : "border-border bg-paper text-ink hover:border-navy/50"
                    }`}
                  >
                    {categoryLabels[cat]}
                  </button>
                );
              })}
            </div>
          </div>

          <div>
            <input
              type="text"
              required
              minLength={4}
              maxLength={140}
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder={`${dict.titleLabel} (örn. Yaz stajı mülakatları veya proje ekibi arayışı)`}
              className="w-full rounded-lg border border-border bg-paper px-3.5 py-2.5 text-sm font-medium text-ink placeholder:font-normal placeholder:text-muted focus:border-navy focus:outline-none"
            />
          </div>

          <div>
            <textarea
              required
              minLength={10}
              maxLength={2000}
              rows={3}
              value={content}
              onChange={(e) => setContent(e.target.value)}
              placeholder="Deneyiminizi, sorunuzu veya aradığınız yetkinlikleri detaylandırın..."
              className="w-full rounded-lg border border-border bg-paper px-3.5 py-2.5 text-sm text-ink placeholder:text-muted focus:border-navy focus:outline-none"
            />
          </div>

          <div className="flex justify-end">
            <button
              type="submit"
              disabled={publishing}
              className="rounded-lg bg-navy px-5 py-2.5 text-xs font-semibold text-surface transition-opacity hover:opacity-90 disabled:opacity-60"
            >
              {publishing ? dict.publishingButton : dict.publishButton}
            </button>
          </div>
        </form>
      </section>

      {/* Filter Tabs */}
      <div className="flex flex-wrap items-center gap-2">
        <button
          type="button"
          onClick={() => setActiveCategory("all")}
          className={`rounded-full border px-4 py-1.5 text-xs font-medium transition-colors ${
            activeCategory === "all"
              ? "border-navy bg-navy text-surface"
              : "border-border bg-surface text-navy hover:border-navy"
          }`}
        >
          {dict.allCategoriesLabel} ({posts.length})
        </button>
        {NETWORK_CATEGORIES.map((cat) => {
          const count = posts.filter((p) => p.category === cat).length;
          return (
            <button
              key={cat}
              type="button"
              onClick={() => setActiveCategory(cat)}
              className={`rounded-full border px-4 py-1.5 text-xs font-medium transition-colors ${
                activeCategory === cat
                  ? "border-navy bg-navy text-surface"
                  : "border-border bg-surface text-navy hover:border-navy"
              }`}
            >
              {categoryLabels[cat]} ({count})
            </button>
          );
        })}
      </div>

      {/* Feed */}
      {visiblePosts.length === 0 ? (
        <div className="rounded-xl border border-dashed border-border bg-surface p-10 text-center text-sm text-muted">
          {dict.emptyState}
        </div>
      ) : (
        <div className="space-y-5">
          {visiblePosts.map((post) => {
            const isBusy = busyPostId === post.id;
            const isAlumni = post.authorUserType === "alumni";
            return (
              <article
                key={post.id}
                className="rounded-xl border border-border bg-surface p-5 shadow-sm transition-shadow hover:shadow-md sm:p-6 space-y-4"
              >
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div className="flex items-start gap-3">
                    <Link
                      href={`/members/${post.authorUserId}`}
                      className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-full font-heading text-sm font-semibold ${
                        isAlumni
                          ? "bg-navy text-paper"
                          : "border border-brass bg-paper text-navy"
                      }`}
                    >
                      {getInitials(post.authorName)}
                    </Link>

                    <div>
                      <div className="flex flex-wrap items-center gap-2">
                        <Link
                          href={`/members/${post.authorUserId}`}
                          className="font-heading text-base font-semibold text-navy hover:underline"
                        >
                          {post.authorName}
                        </Link>
                        <span
                          className={`rounded-full px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide ${
                            isAlumni
                              ? "bg-brass/20 text-navy"
                              : "bg-sage/20 text-navy"
                          }`}
                        >
                          {isAlumni
                            ? dashboardDict.userTypeAlumni
                            : dashboardDict.userTypeStudent}
                        </span>
                      </div>
                      <p className="text-xs text-muted">
                        {post.authorDepartment}
                        {(post.authorJobTitle || post.authorCompany) &&
                          ` · ${[post.authorJobTitle, post.authorCompany].filter(Boolean).join(" @ ")}`}
                      </p>
                    </div>
                  </div>

                  <div className="flex flex-col items-end gap-1.5">
                    <div className="flex items-center gap-2">
                      <span
                        className={`rounded-full border px-2.5 py-0.5 text-[11px] font-medium ${categoryStyles[post.category]}`}
                      >
                        {categoryLabels[post.category]}
                      </span>
                      {post.canDelete && confirmDeletePostId !== post.id && (
                        <button
                          type="button"
                          disabled={isBusy}
                          onClick={() => setConfirmDeletePostId(post.id)}
                          aria-label={dict.deleteButton}
                          className="rounded-full border border-red-200 bg-red-50/70 px-2.5 py-0.5 text-[11px] font-medium text-red-700 transition-colors hover:border-red-400 hover:bg-red-100 disabled:opacity-60"
                        >
                          {dict.deleteButton}
                        </button>
                      )}
                      {post.canDelete && confirmDeletePostId === post.id && (
                        <div className="flex items-center gap-1">
                          <button
                            type="button"
                            disabled={isBusy}
                            onClick={() => void handleDelete(post.id)}
                            className="rounded-full bg-red-700 px-2.5 py-0.5 text-[11px] font-semibold text-white transition-colors hover:bg-red-800 disabled:opacity-60"
                          >
                            {isBusy ? "Siliniyor..." : "Silmeyi Onayla"}
                          </button>
                          <button
                            type="button"
                            disabled={isBusy}
                            onClick={() => setConfirmDeletePostId(null)}
                            className="rounded-full border border-border bg-paper px-2.5 py-0.5 text-[11px] font-medium text-muted hover:border-navy hover:text-navy"
                          >
                            Vazgeç
                          </button>
                        </div>
                      )}
                    </div>
                    <span className="text-[11px] text-muted">
                      {new Date(post.createdAt).toLocaleDateString("tr-TR", {
                        day: "2-digit",
                        month: "short",
                        hour: "2-digit",
                        minute: "2-digit",
                      })}
                    </span>
                  </div>
                </div>

                <div className="pl-0 sm:pl-14">
                  <h3 className="font-heading text-lg font-semibold text-navy">
                    {post.title}
                  </h3>
                  <p className="mt-2 whitespace-pre-line text-sm leading-relaxed text-ink">
                    {post.content}
                  </p>
                </div>

                <div className="flex flex-wrap items-center justify-between gap-3 border-t border-border pt-3 pl-0 sm:pl-14">
                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      disabled={isBusy}
                      onClick={() => void handleLike(post.id)}
                      className={`rounded-full border px-3.5 py-1 text-xs font-medium transition-colors ${
                        post.likedByMe
                          ? "border-brass bg-brass/20 text-navy"
                          : "border-border bg-paper text-navy hover:border-navy"
                      }`}
                    >
                      {post.likedByMe ? "★" : "☆"}{" "}
                      {post.likedByMe ? dict.likedButton : dict.likeButton} ({post.likeCount})
                    </button>

                    <span className="px-2 text-xs text-muted">
                      {post.comments.length} yorum
                    </span>
                  </div>

                  <div className="flex items-center gap-2">
                    <Link
                      href={`/members/${post.authorUserId}`}
                      className="btn-press rounded-lg border border-border bg-paper px-3 py-1 text-xs font-medium text-navy hover:border-navy"
                    >
                      {dict.viewAuthorProfile} →
                    </Link>
                  </div>
                </div>

                {/* Comments */}
                <div className="space-y-2.5 border-t border-border/70 pt-3 pl-0 sm:pl-14">
                  {post.comments.map((c) => (
                    <div
                      key={c.id}
                      className="flex items-start gap-2.5 rounded-lg bg-paper px-3.5 py-2.5"
                    >
                      <Link
                        href={`/members/${c.authorUserId}`}
                        className="mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-navy/10 text-[11px] font-semibold text-navy"
                      >
                        {getInitials(c.authorName)}
                      </Link>
                      <div className="min-w-0 flex-1">
                        <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                          <Link
                            href={`/members/${c.authorUserId}`}
                            className="font-semibold text-navy hover:underline"
                          >
                            {c.authorName}
                          </Link>
                          <span className="text-[11px] text-muted">
                            {c.authorDepartment} ·{" "}
                            {new Date(c.createdAt).toLocaleDateString("tr-TR", {
                              day: "2-digit",
                              month: "short",
                            })}
                          </span>
                        </div>
                        <p className="mt-1 text-sm text-ink">{c.content}</p>
                      </div>
                    </div>
                  ))}

                  <form
                    onSubmit={(e) => {
                      e.preventDefault();
                      void handleComment(post.id);
                    }}
                    className="flex gap-2 pt-1"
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
                      className="flex-1 rounded-lg border border-border bg-paper px-3 py-1.5 text-sm text-ink focus:border-navy focus:outline-none"
                    />
                    <button
                      type="submit"
                      disabled={isBusy}
                      className="rounded-lg bg-navy px-4 py-1.5 text-xs font-medium text-surface hover:opacity-90 disabled:opacity-60"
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
