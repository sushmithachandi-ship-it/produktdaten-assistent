// Übersicht: greeting, key numbers, recent uploads, shortcuts
import Link from "next/link";
import { IconChat, IconUpload } from "@/components/shell/Icons";
import { IssueCount, StatusBadge } from "@/components/ui";
import { currentUser } from "@/lib/auth";
import { getDict } from "@/lib/i18n-server";
import { db } from "@/lib/supabase";
import type { Issue } from "@/lib/validation";

export const dynamic = "force-dynamic";

export default async function OverviewPage() {
  const [{ t }, user] = await Promise.all([getDict(), currentUser()]);

  const [docs, lastEval] = await Promise.all([
    db()
      .from("documents")
      .select("id, filename, status, issues, created_at, produkt:extraction->produktname->>value")
      .order("created_at", { ascending: false }),
    db().from("eval_runs").select("summary, created_at").order("created_at", { ascending: false }).limit(1).maybeSingle(),
  ]);
  const all = docs.data ?? [];
  const approved = all.filter((d) => d.status === "freigegeben").length;
  const answers = lastEval.data?.summary?.answers as { correct: number; total: number } | undefined;

  const stats = [
    { label: t.overview.datasheets, value: String(all.length), href: "/datenblaetter" },
    { label: t.overview.open, value: String(all.length - approved), href: "/datenblaetter" },
    { label: t.overview.approved, value: String(approved), href: "/produkte" },
    {
      label: t.overview.evalScore,
      value: answers?.total ? `${Math.round((100 * answers.correct) / answers.total)} %` : "–",
      hint: answers?.total ? t.overview.evalHint : t.overview.evalNone,
      href: "/evaluierung",
    },
  ];

  return (
    <div className="max-w-5xl">
      <h1 className="text-2xl font-semibold tracking-tight text-slate-900">{t.overview.greeting(user?.name.split(" ")[0] ?? "")}</h1>
      <p className="mt-1 text-sm text-slate-600">{t.overview.intro}</p>

      <div className="mt-8 grid grid-cols-2 overflow-hidden rounded-lg border border-slate-200 bg-white lg:grid-cols-4">
        {stats.map((s, i) => (
          <Link
            key={s.label}
            href={s.href}
            className={`px-5 py-4 hover:bg-slate-50 ${i > 0 ? "border-l border-slate-200" : ""} ${i === 2 ? "max-lg:border-l-0 max-lg:border-t" : ""} ${i === 3 ? "max-lg:border-t" : ""}`}
          >
            <div className="text-xs text-slate-500">{s.label}</div>
            <div className="mt-1 text-2xl font-semibold tabular-nums text-slate-900">{s.value}</div>
            {s.hint && <div className="text-xs text-slate-500">{s.hint}</div>}
          </Link>
        ))}
      </div>

      <div className="mt-8 grid gap-6 lg:grid-cols-[1fr_17rem]">
        <section>
          <h2 className="mb-3 text-sm font-semibold text-slate-900">{t.overview.recent}</h2>
          <div className="overflow-hidden rounded-lg border border-slate-200 bg-white">
            {all.slice(0, 6).map((d, i) => (
              <Link
                key={d.id}
                href={`/dokumente/${d.id}`}
                className={`flex items-center gap-4 px-4 py-3 hover:bg-slate-50 ${i > 0 ? "border-t border-slate-100" : ""}`}
              >
                <div className="min-w-0 flex-1">
                  <div className="truncate text-sm font-medium text-slate-900">{d.produkt ?? d.filename}</div>
                  <div className="truncate text-xs text-slate-500">{d.filename}</div>
                </div>
                <IssueCount issues={d.issues as Issue[]} />
                <StatusBadge status={d.status} />
              </Link>
            ))}
            {all.length === 0 && <p className="px-4 py-6 text-sm text-slate-500">{t.overview.none}</p>}
          </div>
        </section>

        <section className="flex flex-col gap-3 lg:pt-8">
          <Link
            href="/datenblaetter"
            className="flex items-center gap-3 rounded-lg bg-emerald-700 px-4 py-3.5 text-sm font-medium text-white hover:bg-emerald-800"
          >
            <IconUpload />
            {t.overview.upload}
          </Link>
          <Link
            href="/assistent"
            className="flex items-center gap-3 rounded-lg border border-slate-200 bg-white px-4 py-3.5 text-sm font-medium text-slate-800 hover:bg-slate-50"
          >
            <IconChat />
            {t.overview.ask}
          </Link>
        </section>
      </div>
    </div>
  );
}
