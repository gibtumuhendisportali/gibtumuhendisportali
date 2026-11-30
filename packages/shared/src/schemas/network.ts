import { z } from "zod";
import { USER_TYPES } from "../constants/domain";

export const NETWORK_CATEGORIES = ["advice", "career", "project", "experience"] as const;
export type NetworkCategory = (typeof NETWORK_CATEGORIES)[number];

export const networkPostCreateSchema = z.object({
  category: z.enum(NETWORK_CATEGORIES),
  title: z
    .string()
    .trim()
    .min(4, "Başlık en az 4 karakter olmalıdır.")
    .max(140, "Başlık en fazla 140 karakter olabilir."),
  content: z
    .string()
    .trim()
    .min(10, "Paylaşım içeriği en az 10 karakter olmalıdır.")
    .max(2000, "Paylaşım içeriği en fazla 2000 karakter olabilir."),
});

export type NetworkPostCreateInput = z.infer<typeof networkPostCreateSchema>;

export const networkCommentCreateSchema = z.object({
  content: z
    .string()
    .trim()
    .min(2, "Yorum en az 2 karakter olmalıdır.")
    .max(800, "Yorum en fazla 800 karakter olabilir."),
});

export type NetworkCommentCreateInput = z.infer<typeof networkCommentCreateSchema>;

export const networkCommentItemSchema = z.object({
  id: z.string(),
  authorUserId: z.string(),
  authorName: z.string(),
  authorUserType: z.enum(USER_TYPES),
  authorDepartment: z.string(),
  content: z.string(),
  createdAt: z.string(),
});

export type NetworkCommentItem = z.infer<typeof networkCommentItemSchema>;

export const networkPostItemSchema = z.object({
  id: z.string(),
  authorUserId: z.string(),
  authorName: z.string(),
  authorUserType: z.enum(USER_TYPES),
  authorDepartment: z.string(),
  authorJobTitle: z.string().nullable(),
  authorCompany: z.string().nullable(),
  category: z.enum(NETWORK_CATEGORIES),
  title: z.string(),
  content: z.string(),
  likeCount: z.number().int(),
  likedByMe: z.boolean(),
  canDelete: z.boolean(),
  comments: z.array(networkCommentItemSchema),
  createdAt: z.string(),
});

export type NetworkPostItem = z.infer<typeof networkPostItemSchema>;

export const networkFeedResponseSchema = z.object({
  items: z.array(networkPostItemSchema),
});

export type NetworkFeedResponse = z.infer<typeof networkFeedResponseSchema>;
