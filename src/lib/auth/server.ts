import { betterAuth } from "better-auth";
import { drizzleAdapter } from "better-auth/adapters/drizzle";
import { passkey } from "@better-auth/passkey";
import { db } from "@/lib/db/client";
import * as schema from "@/lib/db/schema";
import { hashPassword, verifyPassword } from "./password";

const baseURL =
  process.env.BETTER_AUTH_URL ??
  process.env.NEXT_PUBLIC_APP_URL ??
  "http://localhost:3847";

export const auth = betterAuth({
  database: drizzleAdapter(db, {
    provider: "pg",
    schema: {
      user: schema.user,
      session: schema.session,
      account: schema.account,
      verification: schema.verification,
      passkey: schema.passkey,
    },
  }),
  secret: process.env.BETTER_AUTH_SECRET,
  baseURL,
  emailAndPassword: {
    enabled: true,
    minPasswordLength: 10,
    password: {
      hash: hashPassword,
      verify: async ({ hash, password }) => verifyPassword(hash, password),
    },
  },
  user: {
    additionalFields: {
      handle: {
        type: "string",
        required: true,
        input: true,
      },
      bio: {
        type: "string",
        required: false,
        defaultValue: "",
        input: true,
      },
      bannerUrl: {
        type: "string",
        required: false,
        input: false,
      },
      websiteUrl: {
        type: "string",
        required: false,
        input: true,
      },
      locale: {
        type: "string",
        required: false,
        defaultValue: "en",
        input: true,
      },
      visibility: {
        type: "string",
        required: false,
        defaultValue: "public",
        input: true,
      },
      replyPermission: {
        type: "string",
        required: false,
        defaultValue: "everyone",
        input: false,
      },
      isModerator: {
        type: "boolean",
        required: false,
        defaultValue: false,
        input: false,
      },
      isAdmin: {
        type: "boolean",
        required: false,
        defaultValue: false,
        input: false,
      },
    },
  },
  session: {
    expiresIn: 60 * 60 * 24 * 14,
    updateAge: 60 * 60 * 24,
    cookieCache: {
      enabled: true,
      maxAge: 60 * 5,
    },
  },
  advanced: {
    useSecureCookies: process.env.NODE_ENV === "production",
    defaultCookieAttributes: {
      httpOnly: true,
      sameSite: "lax",
      secure: process.env.NODE_ENV === "production",
      path: "/",
    },
  },
  plugins: [
    passkey({
      rpID: new URL(baseURL).hostname,
      rpName: process.env.NEXT_PUBLIC_APP_NAME ?? "Groundwork",
    }),
  ],
});

export type Session = typeof auth.$Infer.Session;
