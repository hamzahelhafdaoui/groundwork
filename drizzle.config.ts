import { defineConfig } from "drizzle-kit";

export default defineConfig({
  schema: "./src/lib/db/schema/index.ts",
  out: "./drizzle",
  dialect: "postgresql",
  dbCredentials: {
    url:
      process.env.DATABASE_URL ??
      "postgresql://groundwork:groundwork_dev@127.0.0.1:5432/groundwork",
  },
  strict: true,
  verbose: true,
});
