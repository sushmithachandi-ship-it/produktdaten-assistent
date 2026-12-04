"use client";
// Makes the dictionary available to client components: const { t, lang } = useT();
import { createContext, useContext, type ReactNode } from "react";
import { DICTS, type Dict, type Lang } from "@/lib/i18n";

const I18nContext = createContext<{ lang: Lang; t: Dict }>({ lang: "de", t: DICTS.de });

export function I18nProvider({ lang, children }: { lang: Lang; children: ReactNode }) {
  return <I18nContext.Provider value={{ lang, t: DICTS[lang] }}>{children}</I18nContext.Provider>;
}

export const useT = () => useContext(I18nContext);
