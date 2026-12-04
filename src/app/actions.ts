"use server";
// Server actions: sign in/out, language, profile. Called directly from forms and buttons.
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { authClient } from "@/lib/auth";
import { isLang } from "@/lib/i18n";
import { LANG_COOKIE } from "@/lib/i18n-server";

const ONE_YEAR = 60 * 60 * 24 * 365;

export async function signIn(_prev: { error?: boolean } | null, form: FormData) {
  const supabase = await authClient();
  const { data, error } = await supabase.auth.signInWithPassword({
    email: String(form.get("email") ?? ""),
    password: String(form.get("password") ?? ""),
  });
  if (error) return { error: true };

  // use the language saved in the profile, if any
  const lang = data.user?.user_metadata?.language;
  if (isLang(lang)) (await cookies()).set(LANG_COOKIE, lang, { maxAge: ONE_YEAR, path: "/" });

  const next = String(form.get("next") ?? "/");
  redirect(next.startsWith("/") && !next.startsWith("//") ? next : "/");
}

export async function signOut() {
  const supabase = await authClient();
  await supabase.auth.signOut();
  redirect("/login");
}

export async function setLanguage(lang: string) {
  if (!isLang(lang)) return;
  (await cookies()).set(LANG_COOKIE, lang, { maxAge: ONE_YEAR, path: "/" });
  const supabase = await authClient();
  await supabase.auth.updateUser({ data: { language: lang } }); // remember it in the profile too
  revalidatePath("/", "layout");
}

export async function updateProfile(_prev: { saved?: boolean } | null, form: FormData) {
  const name = String(form.get("name") ?? "").trim().slice(0, 80);
  const supabase = await authClient();
  await supabase.auth.updateUser({ data: { full_name: name } });
  revalidatePath("/", "layout");
  return { saved: true };
}
