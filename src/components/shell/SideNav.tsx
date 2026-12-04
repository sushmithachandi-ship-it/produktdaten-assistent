"use client";
// Left navigation; highlights the current section.
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useT } from "@/components/I18nProvider";
import { IconBox, IconChat, IconCheck, IconDoc, IconHome, IconSettings } from "./Icons";
import { LogoMark } from "./Logo";

export default function SideNav() {
  const { t } = useT();
  const path = usePathname();

  const items = [
    { href: "/", label: t.nav.overview, Icon: IconHome, match: (p: string) => p === "/" },
    { href: "/datenblaetter", label: t.nav.datasheets, Icon: IconDoc, match: (p: string) => p.startsWith("/datenblaetter") || p.startsWith("/dokumente") },
    { href: "/produkte", label: t.nav.products, Icon: IconBox, match: (p: string) => p.startsWith("/produkte") },
    { href: "/assistent", label: t.nav.assistant, Icon: IconChat, match: (p: string) => p.startsWith("/assistent") },
    { href: "/evaluierung", label: t.nav.evaluation, Icon: IconCheck, match: (p: string) => p.startsWith("/evaluierung") },
  ];

  const link = (href: string, label: string, Icon: typeof IconHome, active: boolean) => (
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
  );

  return (
    <aside className="hidden w-60 shrink-0 flex-col bg-[#14202e] px-3 py-5 md:flex">
      <Link href="/" className="mb-8 flex items-center gap-3 px-2">
        <LogoMark />
        <div className="leading-tight">
          <div className="text-[13px] font-semibold text-white">{t.brand.name}</div>
          <div className="text-[11px] text-emerald-300/90">{t.brand.client}</div>
        </div>
      </Link>

      <nav className="flex flex-col gap-0.5">{items.map((i) => link(i.href, i.label, i.Icon, i.match(path)))}</nav>

      <div className="mt-auto flex flex-col gap-0.5">
        {link("/einstellungen", t.nav.settings, IconSettings, path.startsWith("/einstellungen"))}
        <p className="mt-4 px-3 text-[11px] leading-4 text-slate-500">{t.brand.by}</p>
      </div>
    </aside>
  );
}
