/**
 * Environment variable validation.
 * Throws clearly on startup if required vars are missing — fail fast,
 * not with a confusing crash deep in the app.
 */

const required = [
  'VITE_SUPABASE_URL',
  'VITE_SUPABASE_ANON_KEY',
] as const;

required.forEach((key) => {
  if (!import.meta.env[key]) {
    throw new Error(
      `Missing required environment variable: ${key}\n` +
        'Copy .env.example to .env and fill in your Supabase project credentials.'
    );
  }
});

export const env = {
  supabaseUrl: import.meta.env.VITE_SUPABASE_URL as string,
  supabaseAnonKey: import.meta.env.VITE_SUPABASE_ANON_KEY as string,
};
