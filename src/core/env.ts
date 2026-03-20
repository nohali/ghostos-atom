import { z } from "zod";
import dotenv from "dotenv";

const isBrowser = typeof window !== "undefined";

if (!isBrowser) {
  dotenv.config();
}

const envSchema = z.object({
  NODE_ENV: z.enum(["development", "production", "test"]).default("development"),
  PORT: z.coerce.number().default(3000),
  GEMINI_API_KEY: z.string().optional(),
  GOOGLE_MAPS_PLATFORM_KEY: z.string().optional(),
  DATABASE_URL: z.string().default("ghost-os.db"),
});

const getEnvSource = () => {
  if (isBrowser) {
    const metaEnv = (import.meta as any).env || {};
    return {
      NODE_ENV: metaEnv.MODE,
      PORT: 3000, // Not relevant in browser
      GEMINI_API_KEY: metaEnv.VITE_GEMINI_API_KEY,
      GOOGLE_MAPS_PLATFORM_KEY: metaEnv.VITE_GOOGLE_MAPS_PLATFORM_KEY,
      DATABASE_URL: "", // Not relevant in browser
    };
  }
  return process.env;
};

const _env = envSchema.safeParse(getEnvSource());

if (!_env.success) {
  console.error("❌ Invalid environment variables:", _env.error.format());
  if (!isBrowser) process.exit(1);
}

export const env = _env.data;
