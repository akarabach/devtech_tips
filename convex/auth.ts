import { type AuthFunctions, createClient } from "@convex-dev/better-auth";
import { convex } from "@convex-dev/better-auth/plugins";
import { betterAuth } from "better-auth";
import { ConvexError } from "convex/values";
import authConfig from "./auth.config";
import { components, internal } from "./_generated/api";
import type { DataModel } from "./_generated/dataModel";
import { requireEnv } from "./env";

const authFunctions: AuthFunctions = internal.auth;

export const authComponent = createClient<DataModel>(components.betterAuth, {
  authFunctions,
  triggers: {
    user: {
      onCreate: async (ctx, doc) => {
        const existingAppUser = await ctx.runQuery(
          internal.user.getUserByAuthIdInternal,
          { authId: doc._id }
        );
        if (existingAppUser) {
          throw new ConvexError(
            `App user already exists for authId ${doc._id}`
          );
        }

        const now = Date.now();
        await ctx.db.insert("user", {
          authId: doc._id,
          email: doc.email ?? null,
          displayName: doc.name ?? null,
          profileImage: doc.image ?? null,
          bio: null,
          locale: "ru",
          role: "reader",
          deletedAt: null,
          createdAt: now,
        });
      },
      onUpdate: async (ctx, newDoc, _oldDoc) => {
        const appUser = await ctx.runQuery(
          internal.user.getUserByAuthIdInternal,
          { authId: newDoc._id }
        );
        if (!appUser) {
          throw new ConvexError(`Missing app user for authId ${newDoc._id}`);
        }

        await ctx.db.patch(appUser._id, {
          email: newDoc.email ?? null,
          displayName: newDoc.name ?? null,
          profileImage: newDoc.image ?? null,
        });
      },
      onDelete: async (ctx, doc) => {
        const appUser = await ctx.runQuery(
          internal.user.getUserByAuthIdInternal,
          { authId: doc._id }
        );
        if (!appUser) {
          throw new ConvexError(`Missing app user for authId ${doc._id}`);
        }

        const now = Date.now();
        await ctx.db.patch(appUser._id, {
          deletedAt: now,
        });
      },
    },
  },
});

export const { onCreate, onUpdate, onDelete } = authComponent.triggersApi();

export const createAuth = (
  ctx: Parameters<typeof authComponent.adapter>[0]
) => {
  return betterAuth({
    baseURL: requireEnv("SITE_URL"),
    trustedOrigins: [requireEnv("SITE_URL")],
    secret: requireEnv("BETTER_AUTH_SECRET"),
    database: authComponent.adapter(ctx),
    emailAndPassword: {
      enabled: true,
      // requireEmailVerification stays false until the mailer is wired up.
      requireEmailVerification: false,
    },
    socialProviders: {
      google: {
        clientId: requireEnv("GOOGLE_CLIENT_ID"),
        clientSecret: requireEnv("GOOGLE_CLIENT_SECRET"),
      },
    },
    plugins: [convex({ authConfig })],
  });
};
