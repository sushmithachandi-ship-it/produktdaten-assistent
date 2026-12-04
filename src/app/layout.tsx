import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import Link from "next/link";
import "./globals.css";

const geistSans = Geist({ variable: "--font-geist-sans", subsets: ["latin"] });
const geistMono = Geist_Mono({ variable: "--font-geist-mono", subsets: ["latin"] });

export const metadata: Metadata = {
  title: "Produktdaten-Assistent (Prototyp)",
  description: "Datenblätter in strukturierte Produktdaten – mit KI, Regeln und Freigabe",
};

const NAV = [
  { href: "/", label: "Datenblätter" },
  { href: "/produkte", label: "Produkte" },
  { href: "/assistent", label: "Assistent" },
  { href: "/evaluierung", label: "Evaluierung" },
];

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="de" className={`${geistSans.variable} ${geistMono.variable} h-full antialiased`}>
      <body className="flex min-h-full font-sans">
        <aside className="w-56 shrink-0 border-r border-slate-200 bg-white px-4 py-6">
          <div className="mb-8 px-2">
            <div className="text-sm font-semibold">Produktdaten-Assistent</div>
            <div className="mt-1 inline-block rounded bg-amber-100 px-1.5 py-0.5 text-[11px] font-medium text-amber-800">
              Prototyp
            </div>
          </div>
          <nav className="flex flex-col gap-1">
            {NAV.map((item) => (
              <Link
                key={item.href}
                href={item.href}
                className="rounded-md px-2 py-1.5 text-sm text-slate-700 hover:bg-slate-100"
              >
                {item.label}
              </Link>
            ))}
          </nav>
        </aside>
        <main className="min-w-0 flex-1 px-8 py-6">{children}</main>
      </body>
    </html>
  );
}
