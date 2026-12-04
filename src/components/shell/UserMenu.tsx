"use client";
// Avatar button in the top bar with a dropdown: profile, settings, language, sign out.
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { signOut } from "@/app/actions";
import { useT } from "@/components/I18nProvider";
import type { CurrentUser } from "@/lib/auth";
import { IconChevron, IconLogout, IconSettings } from "./Icons";
import LanguageSwitch from "./LanguageSwitch";

export default function UserMenu({ user }: { user: CurrentUser }) {
  const { t } = useT();
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);

  // close on click outside or Escape
  useEffect(() => {
    if (!open) return;
    const onClick = (e: MouseEvent) => !ref.current?.contains(e.target as Node) && setOpen(false);
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    document.addEventListener("mousedown", onClick);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("mousedown", onClick);
      document.removeEventListener("keydown", onKey);
    };
  }, [open]);

  return (
    <div ref={ref} className="relative">
      <button
        type="button"
        onClick={() => setOpen(!open)}
        aria-expanded={open}
        aria-haspopup="menu"
        className="flex items-center gap-2.5 rounded-md py-1 pl-1 pr-2 hover:bg-slate-100 focus-visible:outline-2 focus-visible:outline-emerald-700"
      >
        <span className="flex h-8 w-8 items-center justify-center rounded-full bg-emerald-700 text-xs font-semibold text-white">
          {user.initials}
        </span>
        <span className="hidden text-sm font-medium text-slate-800 sm:block">{user.name}</span>
        <IconChevron className={`h-4 w-4 text-slate-400 transition-transform ${open ? "rotate-180" : ""}`} />
      </button>

      {open && (
        <div role="menu" className="absolute right-0 z-20 mt-2 w-64 rounded-lg border border-slate-200 bg-white py-2 shadow-lg">
          <div className="border-b border-slate-100 px-4 pb-3 pt-1">
            <div className="text-sm font-medium text-slate-900">{user.name}</div>
            <div className="truncate text-xs text-slate-500">{user.email}</div>
          </div>
          <div className="flex items-center justify-between px-4 py-2.5">
            <span className="text-sm text-slate-700">{t.user.language}</span>
            <LanguageSwitch />
          </div>
          <Link
            href="/einstellungen"
            role="menuitem"
            onClick={() => setOpen(false)}
            className="flex items-center gap-2.5 px-4 py-2 text-sm text-slate-700 hover:bg-slate-50"
          >
            <IconSettings className="h-4 w-4 text-slate-500" />
            {t.user.settings}
          </Link>
          <form action={signOut}>
            <button type="submit" role="menuitem" className="flex w-full items-center gap-2.5 px-4 py-2 text-left text-sm text-slate-700 hover:bg-slate-50">
              <IconLogout className="h-4 w-4 text-slate-500" />
              {t.user.signOut}
            </button>
          </form>
        </div>
      )}
    </div>
  );
}
