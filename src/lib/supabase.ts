import { createClient, type SupabaseClient } from "@supabase/supabase-js";

/**
 * Creates the client on first use instead of at import time, so `next build` can load the
 * route modules without the Supabase variables (e.g. a preview environment that lacks them).
 * A missing variable only fails the request that actually uses the client.
 */
function lazyClient(create: () => SupabaseClient): SupabaseClient {
  let instance: SupabaseClient | null = null;
  const get = (): SupabaseClient => (instance ??= create());

  return new Proxy({} as SupabaseClient, {
    get(_target, prop) {
      const client = get();
      const value: unknown = Reflect.get(client, prop, client);
      return typeof value === "function" ? value.bind(client) : value;
    },
  });
}

function requireEnv(name: string): string {
  const value = process.env[name];
  if (!value) throw new Error(`Missing environment variable ${name}.`);
  return value;
}

export const supabase = lazyClient(() =>
  createClient(
    requireEnv("NEXT_PUBLIC_SUPABASE_URL"),
    requireEnv("NEXT_PUBLIC_SUPABASE_ANON_KEY"),
  ),
);

// Admin client for server-side operations (bypasses RLS)
export const supabaseAdmin = lazyClient(() =>
  createClient(
    requireEnv("NEXT_PUBLIC_SUPABASE_URL"),
    requireEnv("SUPABASE_SERVICE_ROLE_KEY"),
    { auth: { autoRefreshToken: false, persistSession: false } },
  ),
);
