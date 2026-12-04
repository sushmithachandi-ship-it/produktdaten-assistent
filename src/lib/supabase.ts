// Server-side Supabase client. Uses the secret key, so it must never run in the browser
// ("server-only" makes the build fail if a client component imports this file).
import "server-only";
import { createClient, type SupabaseClient } from "@supabase/supabase-js";

export const BUCKET = "datasheets";

let client: SupabaseClient | null = null;

export function db(): SupabaseClient {
  if (!client) {
    const url = process.env.SUPABASE_URL;
    const key = process.env.SUPABASE_SECRET_KEY;
    if (!url || !key) throw new Error("SUPABASE_URL / SUPABASE_SECRET_KEY fehlen (siehe .env.example)");
    client = createClient(url, key, { auth: { persistSession: false } });
  }
  return client;
}
