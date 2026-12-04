"use client";
// Left navigation: the three areas of the app. Settings live in the user menu.
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useT } from "@/components/I18nProvider";
import { IconChat, IconCheck, IconDoc } from "./Icons";
import { LogoMark } from "./Logo";

export function useSection() {
  const { t } = useT();
  const path = usePathname();
  if (path.startsWith("/assistent")) return t.nav.assistant;
  if (path.startsWith("/evaluierung")) return t.nav.evaluation;
  if (path.startsWith("/dokumente")) return t.nav.review;
  return t.nav.datasheets;
}

export function SectionTitle() {
  return <h1 className="text-[15px] font-semibold text-slate-900">{useSection()}</h1>;
}

export default function SideNav() {
  const { t } = useT();
  const path = usePathname();

  const items = [
    { href: "/", label: t.nav.datasheets, Icon: IconDoc, active: path === "/" || path.startsWith("/dokumente") },
    { href: "/assistent", label: t.nav.assistant, Icon: IconChat, active: path.startsWith("/assistent") },
    { href: "/evaluierung", label: t.nav.evaluation, Icon: IconCheck, active: path.startsWith("/evaluierung") },
  ];

  return (
    <aside className="hidden w-60 shrink-0 flex-col bg-[#14202e] px-3 py-5 md:flex">
      <Link href="/" className="mb-8 flex items-center gap-3 px-2">
        <LogoMark />
        <div className="leading-tight">
          <div className="text-[13px] font-semibold text-white">{t.brand.name}</div>
          <div className="text-[11px] text-emerald-300/90">{t.brand.client}</div>
        </div>
      </Link>

      <nav className="flex flex-col gap-0.5">
        {items.map(({ href, label, Icon, active }) => (
          <Link
            key={href}
            href={href}
            aria-current={active ? "page" : undefined}
            className={`flex items-center gap-3 rounded-md px-3 py-2 text-sm transition-colors focus-visible:outline-2 focus-visible:outline-emerald-400 ${
              active ? "bg-white/10 font-medium text-white" : "text-slate-300 hover:bg-white/5 hover:text-white"
            }`}
          >
            <Icon />
            {label}
          </Link>
        ))}
      </nav>

      <p className="mt-auto px-3 text-[11px] leading-4 text-slate-500">{t.brand.by}</p>
    </aside>
  );
}
