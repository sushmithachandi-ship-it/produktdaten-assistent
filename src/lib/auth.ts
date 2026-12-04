// Login sessions with Supabase Auth. The session lives in cookies; these helpers read it on the server.
import "server-only";
import { createServerClient } from "@supabase/ssr";
import { cookies } from "next/headers";

/** Supabase client acting as the signed-in user (public key + session cookie). */
export async function authClient() {
  const cookieStore = await cookies();
  return createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!,
    {
      cookies: {
        getAll: () => cookieStore.getAll(),
        setAll(cookiesToSet) {
          try {
            cookiesToSet.forEach(({ name, value, options }) => cookieStore.set(name, value, options));
          } catch {
            // called from a Server Component: cookies are read-only there; proxy.ts refreshes them
          }
        },
      },
    },
  );
}

export type CurrentUser = { id: string; email: string; name: string; initials: string };

export async function currentUser(): Promise<CurrentUser | null> {
  const supabase = await authClient();
  const { data } = await supabase.auth.getUser();
  const u = data.user;
  if (!u) return null;
  const email = u.email ?? "";
  const name = (u.user_metadata?.full_name as string | undefined)?.trim() || email.split("@")[0];
  const initials = name
    .split(/[\s._-]+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0]!.toUpperCase())
    .join("");
  return { id: u.id, email, name, initials };
}
