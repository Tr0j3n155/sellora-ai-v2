const required = (name: string): string => {
  const value = process.env[name];
  if (!value) throw new Error(`Missing required environment variable: ${name}`);
  return value;
};

export const env = {
  get databaseUrl() {
    return required("DATABASE_URL");
  },
  get sessionSecret() {
    const secret = process.env.SESSION_SECRET;
    if (!secret || secret.length < 32) {
      throw new Error("SESSION_SECRET must be set to at least 32 characters");
    }
    return secret;
  },
  authProvider: (process.env.AUTH_PROVIDER ?? "local") as "local" | "supabase",
  aiProvider: (process.env.AI_PROVIDER ?? "mock") as "mock" | "openai" | "anthropic" | "google",
  appUrl: process.env.NEXT_PUBLIC_APP_URL ?? "http://localhost:3000",
  isProduction: process.env.NODE_ENV === "production",
};
