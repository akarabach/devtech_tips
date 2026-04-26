import { z } from "zod";

export const clientSchema = {
  VITE_CONVEX_URL: z.url(),
  VITE_CONVEX_SITE_URL: z.url(),
  VITE_SITE_URL: z.url(),
  VITE_CDN_BASE_URL: z.url(),
} as const;

export const serverSchema = {
  SITE_URL: z.url(),
  BETTER_AUTH_SECRET: z.string().min(1),
  GOOGLE_CLIENT_ID: z.string().min(1),
  GOOGLE_CLIENT_SECRET: z.string().min(1),
} as const;
