import type {
  DirectoryListResponse,
  DirectoryMember,
  DirectoryQuery,
  EmploymentStatus,
  MemberBadge,
  MemberProfileDetail,
  ProfileUpdateInput,
  UserType,
} from "@gibtu/shared";
import { parseSkillsJson } from "./identity";

interface DirectoryRow {
  user_id: string;
  full_name: string;
  user_type: UserType;
  department: string;
  entry_year: number;
  graduation_year: number | null;
  headline: string | null;
  company: string | null;
  job_title?: string | null;
  employment_status?: EmploymentStatus | null;
  city: string | null;
  bio: string | null;
  skills_json: string | null;
  interests_json?: string | null;
  avatar_key: string | null;
  cv_key?: string | null;
  contact_email: string | null;
  phone?: string | null;
  linkedin_url: string | null;
  github_url: string | null;
  website_url: string | null;
  show_contact_info: number;
  show_professional_links: number;
  show_cv?: number;
}

function mapDirectoryRow(row: DirectoryRow): DirectoryMember {
  return {
    userId: row.user_id,
    fullName: row.full_name,
    userType: row.user_type,
    department: row.department,
    entryYear: row.entry_year,
    graduationYear: row.graduation_year,
    headline: row.headline,
    company: row.company,
    jobTitle: row.job_title ?? null,
    employmentStatus: row.employment_status ?? null,
    city: row.city,
    bio: row.bio,
    skills: parseSkillsJson(row.skills_json),
    interests: parseSkillsJson(row.interests_json ?? null),
    avatarKey: row.avatar_key,
    cvKey: row.show_cv === 1 ? (row.cv_key ?? null) : null,
    contactEmail: row.show_contact_info === 1 ? row.contact_email : null,
    phone: row.show_contact_info === 1 ? (row.phone ?? null) : null,
    linkedinUrl: row.show_professional_links === 1 ? row.linkedin_url : null,
    githubUrl: row.show_professional_links === 1 ? row.github_url : null,
    websiteUrl: row.show_professional_links === 1 ? row.website_url : null,
  };
}

function escapeLikePattern(value: string): string {
  return value.replace(/[\\%_]/g, "\\$&");
}

export async function updateMemberProfile(
  db: D1Database,
  userId: string,
  input: ProfileUpdateInput,
): Promise<void> {
  const now = new Date().toISOString();
  await db
    .prepare(
      `UPDATE profiles
       SET full_name = ?1,
           headline = ?2,
           company = ?3,
           job_title = ?4,
           employment_status = ?5,
           city = ?6,
           bio = ?7,
           skills_json = ?8,
           interests_json = ?9,
           contact_email = ?10,
           phone = ?11,
           linkedin_url = ?12,
           github_url = ?13,
           website_url = ?14,
           directory_visible = ?15,
           show_contact_info = ?16,
           show_professional_links = ?17,
           show_cv = ?18,
           updated_at = ?19
       WHERE user_id = ?20`,
    )
    .bind(
      input.fullName,
      input.headline ?? null,
      input.company ?? null,
      input.jobTitle ?? null,
      input.employmentStatus ?? null,
      input.city ?? null,
      input.bio ?? null,
      JSON.stringify(input.skills),
      JSON.stringify(input.interests ?? []),
      input.contactEmail ?? null,
      input.phone ?? null,
      input.linkedinUrl ?? null,
      input.githubUrl ?? null,
      input.websiteUrl ?? null,
      input.directoryVisible ? 1 : 0,
      input.showContactInfo ? 1 : 0,
      input.showProfessionalLinks ? 1 : 0,
      input.showCv ? 1 : 0,
      now,
      userId,
    )
    .run();
}

export async function updateAvatarKey(
  db: D1Database,
  userId: string,
  avatarKey: string | null,
): Promise<void> {
  const now = new Date().toISOString();
  await db
    .prepare(`UPDATE profiles SET avatar_key = ?1, updated_at = ?2 WHERE user_id = ?3`)
    .bind(avatarKey, now, userId)
    .run();
}

export async function updateCvKey(
  db: D1Database,
  userId: string,
  cvKey: string | null,
): Promise<void> {
  const now = new Date().toISOString();
  await db
    .prepare(`UPDATE profiles SET cv_key = ?1, updated_at = ?2 WHERE user_id = ?3`)
    .bind(cvKey, now, userId)
    .run();
}

export async function searchDirectoryMembers(
  db: D1Database,
  query: DirectoryQuery,
): Promise<DirectoryListResponse> {
  const conditions: string[] = [
    "u.verification_status = 'verified'",
    "p.directory_visible = 1",
  ];
  const bindings: unknown[] = [];

  if (query.userType !== "all") {
    bindings.push(query.userType);
    conditions.push(`p.user_type = ?${bindings.length}`);
  }

  if (query.department !== "all") {
    bindings.push(query.department);
    conditions.push(`p.department = ?${bindings.length}`);
  }

  if (query.q && query.q.length > 0) {
    const pattern = `%${escapeLikePattern(query.q)}%`;
    bindings.push(pattern);
    const idx = bindings.length;
    conditions.push(
      `(p.full_name LIKE ?${idx} ESCAPE '\\' OR COALESCE(p.headline, '') LIKE ?${idx} ESCAPE '\\' OR COALESCE(p.company, '') LIKE ?${idx} ESCAPE '\\' OR COALESCE(p.skills_json, '') LIKE ?${idx} ESCAPE '\\')`,
    );
  }

  const whereClause = conditions.join(" AND ");
  const countSql = `SELECT COUNT(*) AS total FROM users u INNER JOIN profiles p ON p.user_id = u.id WHERE ${whereClause}`;
  const countRow = await db
    .prepare(countSql)
    .bind(...bindings)
    .first<{ total: number }>();
  const total = countRow?.total ?? 0;

  const offset = (query.page - 1) * query.pageSize;
  const dataBindings = [...bindings, query.pageSize, offset];
  const limitIdx = bindings.length + 1;
  const offsetIdx = bindings.length + 2;

  const dataSql = `
    SELECT u.id AS user_id, p.full_name, p.user_type, p.department, p.entry_year, p.graduation_year,
           p.headline, p.company, p.job_title, p.employment_status, p.city, p.bio, p.skills_json, p.interests_json,
           p.avatar_key, p.cv_key, p.contact_email, p.phone, p.linkedin_url, p.github_url, p.website_url,
           p.show_contact_info, p.show_professional_links, p.show_cv
    FROM users u
    INNER JOIN profiles p ON p.user_id = u.id
    WHERE ${whereClause}
    ORDER BY p.full_name ASC
    LIMIT ?${limitIdx} OFFSET ?${offsetIdx}
  `;

  const result = await db
    .prepare(dataSql)
    .bind(...dataBindings)
    .all<DirectoryRow>();

  const items = (result.results ?? []).map(mapDirectoryRow);

  return {
    items,
    total,
    page: query.page,
    pageSize: query.pageSize,
  };
}

export async function getMemberProfileDetail(
  db: D1Database,
  targetUserId: string,
  viewerUserId: string,
): Promise<MemberProfileDetail | null> {
  const isSelf = targetUserId === viewerUserId;
  const visibilityFilter = isSelf
    ? "u.id = ?1"
    : "u.id = ?1 AND u.verification_status = 'verified' AND p.directory_visible = 1";

  const row = await db
    .prepare(
      `SELECT u.id AS user_id, p.full_name, p.user_type, p.department, p.entry_year, p.graduation_year,
              p.headline, p.company, p.job_title, p.employment_status, p.city, p.bio, p.skills_json, p.interests_json,
              p.avatar_key, p.cv_key, p.contact_email, p.phone, p.linkedin_url, p.github_url, p.website_url,
              p.show_contact_info, p.show_professional_links, p.show_cv
       FROM users u
       INNER JOIN profiles p ON p.user_id = u.id
       WHERE ${visibilityFilter}
       LIMIT 1`,
    )
    .bind(targetUserId)
    .first<DirectoryRow>();

  if (!row) {
    return null;
  }

  let badges: MemberBadge[] = [];
  try {
    const badgesRes = await db
      .prepare(
        `SELECT id, event_id, badge_title, badge_description, awarded_at
         FROM user_badges
         WHERE user_id = ?1
         ORDER BY awarded_at DESC`,
      )
      .bind(targetUserId)
      .all<{
        id: string;
        event_id: string | null;
        badge_title: string;
        badge_description: string | null;
        awarded_at: string;
      }>();

    badges = (badgesRes.results ?? []).map((b) => ({
      id: b.id,
      eventId: b.event_id,
      badgeTitle: b.badge_title,
      badgeDescription: b.badge_description,
      awardedAt: b.awarded_at,
    }));
  } catch {
    badges = [];
  }

  const base = isSelf
    ? {
        ...mapDirectoryRow({
          ...row,
          show_contact_info: 1,
          show_professional_links: 1,
          show_cv: 1,
        }),
      }
    : mapDirectoryRow(row);

  return {
    ...base,
    badges,
  };
}
