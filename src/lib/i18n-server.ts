// The user's language lives in a cookie, so server pages can render in the right language.
import "server-only";
import { cookies } from "next/headers";
import { DICTS, isLang, type Lang } from "./i18n";

export const LANG_COOKIE = "lang";

export async function getLang(): Promise<Lang> {
  const v = (await cookies()).get(LANG_COOKIE)?.value;
  return isLang(v) ? v : "de";
}

export async function getDict() {
  const lang = await getLang();
  return { lang, t: DICTS[lang] };
}
