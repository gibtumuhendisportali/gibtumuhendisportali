"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import type {
  AdminMemberPermissionItem,
  CommunitySummary,
  Dictionary,
} from "@gibtu/shared";

interface AdminCommunitiesClientProps {
  communities: CommunitySummary[];
  initialMembers: AdminMemberPermissionItem[];
  dict: Dictionary["adminCommunities"];
}

export function AdminCommunitiesClient({
  communities: initialCommunities,
  initialMembers,
  dict,
}: AdminCommunitiesClientProps) {
  const router = useRouter();
  const [communities, setCommunities] = useState<CommunitySummary[]>(initialCommunities);
  const [members, setMembers] = useState<AdminMemberPermissionItem[]>(initialMembers);
  const [busyKey, setBusyKey] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const [newName, setNewName] = useState("");
  const [newSlug, setNewSlug] = useState("");
  const [newDescription, setNewDescription] = useState("");
  const [creatingCommunity, setCreatingCommunity] = useState(false);

  async function handleCreateCommunity(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setCreatingCommunity(true);
    setMessage(null);
    setError(null);
    try {
      const response = await fetch("/api/portal/admin/communities", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: newName,
          slug: newSlug,
          description: newDescription || undefined,
        }),
      });
      const payload = (await response.json().catch(() => ({}))) as
        | CommunitySummary
        | { error?: { message?: string } };
      if (!response.ok) {
        setError(
          "error" in payload && payload.error?.message
            ? payload.error.message
            : "Topluluk oluşturulamadı.",
        );
        return;
      }

      setCommunities((prev) => [...prev, payload as CommunitySummary]);
      setNewName("");
      setNewSlug("");
      setNewDescription("");
      setMessage(dict.createSuccess);
      router.refresh();
    } catch {
      setError("Bağlantı hatası oluştu.");
    } finally {
      setCreatingCommunity(false);
    }
  }

  async function handleGrant(userId: string, community: CommunitySummary) {
    const key = `${userId}:${community.id}`;
    setBusyKey(key);
    setMessage(null);
    setError(null);
    try {
      const response = await fetch("/api/portal/admin/communities/permissions", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          userId,
          communityId: community.id,
          role: "organizer",
        }),
      });
      const payload = (await response.json().catch(() => ({}))) as {
        error?: { message?: string };
      };
      if (!response.ok) {
        setError(payload.error?.message ?? "Yetki atanamadı.");
        return;
      }

      setMembers((prev) =>
        prev.map((m) =>
          m.userId === userId
            ? {
                ...m,
                communityPermissions: [
                  ...m.communityPermissions.filter((p) => p.communityId !== community.id),
                  {
                    communityId: community.id,
                    communitySlug: community.slug,
                    communityName: community.name,
                    role: "organizer",
                  },
                ],
              }
            : m,
        ),
      );
      setMessage(dict.grantSuccess);
      router.refresh();
    } catch {
      setError("Bağlantı hatası oluştu.");
    } finally {
      setBusyKey(null);
    }
  }

  async function handleRevoke(userId: string, communityId: string) {
    const key = `${userId}:${communityId}`;
    setBusyKey(key);
    setMessage(null);
    setError(null);
    try {
      const response = await fetch("/api/portal/admin/communities/permissions", {
        method: "DELETE",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ userId, communityId }),
      });
      const payload = (await response.json().catch(() => ({}))) as {
        error?: { message?: string };
      };
      if (!response.ok) {
        setError(payload.error?.message ?? "Yetki kaldırılamadı.");
        return;
      }

      setMembers((prev) =>
        prev.map((m) =>
          m.userId === userId
            ? {
                ...m,
                communityPermissions: m.communityPermissions.filter(
                  (p) => p.communityId !== communityId,
                ),
              }
            : m,
        ),
      );
      setMessage(dict.revokeSuccess);
      router.refresh();
    } catch {
      setError("Bağlantı hatası oluştu.");
    } finally {
      setBusyKey(null);
    }
  }

  if (members.length === 0) {
    return (
      <div className="border border-border bg-surface p-8 text-center text-sm text-muted">
        {dict.emptyMembers}
      </div>
    );
  }

  return (
    <div className="space-y-4">
      {message && (
        <div className="border border-sage bg-surface px-4 py-3 text-sm text-navy">
          {message}
        </div>
      )}
      {error && (
        <div className="border border-red-300 bg-red-50 px-4 py-3 text-sm text-red-900">
          {error}
        </div>
      )}

      <div className="divide-y divide-border border border-border bg-surface">
        {members.map((member) => (
          <div
            key={member.userId}
            className="flex flex-col justify-between gap-4 p-5 md:flex-row md:items-center"
          >
            <div>
              <p className="font-heading text-lg font-semibold text-navy">
                {member.fullName}
              </p>
              <p className="text-xs text-muted">
                {member.department} · {member.email}
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              {communities.map((comm) => {
                const hasPerm = member.communityPermissions.some(
                  (p) => p.communityId === comm.id,
                );
                const key = `${member.userId}:${comm.id}`;
                const isBusy = busyKey === key;

                return hasPerm ? (
                  <button
                    key={comm.id}
                    type="button"
                    disabled={isBusy}
                    onClick={() => void handleRevoke(member.userId, comm.id)}
                    className="rounded-lg border border-brass bg-paper px-3 py-1.5 text-xs font-medium text-navy hover:bg-brass/10 disabled:opacity-60"
                  >
                    {comm.name} ({dict.organizerRoleLabel}) · {dict.revokeButton}
                  </button>
                ) : (
                  <button
                    key={comm.id}
                    type="button"
                    disabled={isBusy}
                    onClick={() => void handleGrant(member.userId, comm)}
                    className="rounded-lg border border-border bg-paper px-3 py-1.5 text-xs font-medium text-navy hover:border-navy disabled:opacity-60"
                  >
                    {comm.name} · {dict.grantButton}
                  </button>
                );
              })}
            </div>
          </div>
        ))}
      </div>

      <section className="mt-8 border border-border bg-surface p-6">
        <h2 className="font-heading text-xl font-semibold text-navy">
          {dict.createSectionTitle}
        </h2>
        <form onSubmit={(e) => void handleCreateCommunity(e)} className="mt-4 grid gap-4 md:grid-cols-2">
          <div>
            <label className="mb-1.5 block text-xs font-medium uppercase tracking-wide text-muted">
              {dict.communityNameLabel}
            </label>
            <input
              type="text"
              required
              minLength={2}
              maxLength={120}
              value={newName}
              onChange={(e) => setNewName(e.target.value)}
              className="w-full border border-border bg-paper px-3 py-2 text-sm text-ink focus:border-navy focus:outline-none"
            />
          </div>
          <div>
            <label className="mb-1.5 block text-xs font-medium uppercase tracking-wide text-muted">
              {dict.communitySlugLabel}
            </label>
            <input
              type="text"
              required
              minLength={2}
              maxLength={40}
              pattern="[a-z0-9-]+"
              value={newSlug}
              onChange={(e) => setNewSlug(e.target.value.toLowerCase())}
              className="w-full border border-border bg-paper px-3 py-2 font-mono text-sm text-ink focus:border-navy focus:outline-none"
            />
          </div>
          <div className="md:col-span-2">
            <label className="mb-1.5 block text-xs font-medium uppercase tracking-wide text-muted">
              {dict.communityDescriptionLabel}
            </label>
            <input
              type="text"
              maxLength={400}
              value={newDescription}
              onChange={(e) => setNewDescription(e.target.value)}
              className="w-full border border-border bg-paper px-3 py-2 text-sm text-ink focus:border-navy focus:outline-none"
            />
          </div>
          <div>
            <button
              type="submit"
              disabled={creatingCommunity}
              className="rounded-lg border border-navy bg-navy px-5 py-2 text-sm font-medium text-surface transition-colors hover:bg-navy/90 disabled:opacity-60"
            >
              {dict.createButton}
            </button>
          </div>
        </form>
      </section>
    </div>
  );
}
