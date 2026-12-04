"use client";
// DE | EN switch. Saves the choice (cookie + profile) and re-renders the page in that language.
import { useTransition } from "react";
import { setLanguage } from "@/app/actions";
import { useT } from "@/components/I18nProvider";
import { LANGS } from "@/lib/i18n";

export default function LanguageSwitch() {
  const { lang, t } = useT();
  const [pending, start] = useTransition();

  return (
    <div role="radiogroup" aria-label={t.user.language} className={`inline-flex rounded-md bg-slate-100 p-0.5 ${pending ? "opacity-60" : ""}`}>
      {LANGS.map((l) => (
        <button
          key={l}
          type="button"
          role="radio"
          aria-checked={lang === l}
          disabled={pending}
          onClick={() => start(() => setLanguage(l))}
          className={`rounded px-2.5 py-1 text-xs font-medium uppercase transition-colors focus-visible:outline-2 focus-visible:outline-emerald-700 ${
            lang === l ? "bg-white text-slate-900 shadow-sm" : "text-slate-500 hover:text-slate-800"
          }`}
        >
          {l}
        </button>
      ))}
    </div>
  );
}
