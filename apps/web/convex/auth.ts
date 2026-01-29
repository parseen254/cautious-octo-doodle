import { betterAuth } from "better-auth/minimal";
import { createClient } from "@convex-dev/better-auth";
import { convex } from "@convex-dev/better-auth/plugins";
import type { GenericCtx, DataModel } from "./_generated/dataModel";
import authConfig from "./auth.config";
import { components } from "./_generated/api";

const siteUrl = process.env.SITE_URL || process.env.VITE_SITE_URL || "http://localhost:3000";

/**
 * Better Auth component client for Convex
 * This handles the database adapter and route registration
 */
export const authComponent = createClient<DataModel>(components.betterAuth);

/**
 * Create a Better Auth instance with the given context
 * This is called for each request to handle authentication
 */
export const createAuth = (ctx: GenericCtx<DataModel>) => {
  return betterAuth({
    baseURL: siteUrl,
    database: authComponent.adapter(ctx),
    emailAndPassword: {
      enabled: true,
      requireEmailVerification: false,
    },
    session: {
      expiresIn: 60 * 60 * 24 * 7, // 7 days
      updateAge: 60 * 60 * 24, // 1 day
    },
    plugins: [convex({ authConfig })],
  });
};

export type Auth = ReturnType<typeof createAuth>;
