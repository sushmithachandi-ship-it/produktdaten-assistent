// Datenblätter (home): upload + all datasheets, with tabs for "in review" and "approved".
// The approved tab is the product data (replaces a separate products page).
import Link from "next/link";
import DeleteButton from "@/components/DeleteButton";
import UploadForm from "@/components/UploadForm";
import { IssueCount, StatusBadge } from "@/components/ui";
import { FIELDS, fieldLabel, type Values } from "@/lib/fields";
import { getDict } from "@/lib/i18n-server";
import { db } from "@/lib/supabase";
import type { Issue } from "@/lib/validation";

export const dynamic = "force-dynamic";

type Tab = "alle" | "pruefung" | "freigegeben";
const TABS: Tab[] = ["alle", "pruefung", "freigegeben"];

// columns of the "approved" tab
const PRODUCT_COLUMNS = FIELDS.filter((f) =>
  ["hersteller", "produktart", "dicke_mm", "brandverhalten", "feuchtraum_geeignet", "ean"].includes(f.key),
);

export default async function HomePage(props: PageProps<"/">) {
  const { t, lang } = await getDict();
  const { tab: rawTab } = await props.searchParams;
  const tab: Tab = TABS.includes(rawTab as Tab) ? (rawTab as Tab) : "alle";

  const [{ data: docs, error }, { data: products }] = await Promise.all([
    db()
      .from("documents")
      .select("id, filename, page_count, status, issues, created_at, produkt:extraction->produktname->>value")
      .order("created_at", { ascending: false }),
    db().from("products").select("document_id, attributes, approved_at"),
  ]);
  const all = docs ?? [];
  const productByDoc = new Map((products ?? []).map((p) => [p.document_id, p]));
  const counts = {
    alle: all.length,
    pruefung: all.filter((d) => d.status !== "freigegeben").length,
    freigegeben: all.filter((d) => d.status === "freigegeben").length,
  };
  const rows = tab === "alle" ? all : all.filter((d) => (tab === "freigegeben") === (d.status === "freigegeben"));
  const tabLabel = { alle: t.home.all, pruefung: t.home.inReview, freigegeben: t.home.approved };

  return (
    <div>
      <p className="mb-5 max-w-3xl text-sm leading-6 text-slate-600">{t.home.intro}</p>
      <UploadForm />

      {error && <p className="mt-6 text-sm text-red-600">{error.message}</p>}

      {/* tabs */}
      <nav className="mt-8 flex gap-6 border-b border-slate-200" aria-label={t.nav.datasheets}>
        {TABS.map((k) => (
          <Link
            key={k}
            href={k === "alle" ? "/" : `/?tab=${k}`}
            aria-current={tab === k ? "page" : undefined}
            className={`-mb-px flex items-center gap-2 border-b-2 pb-2.5 text-sm transition-colors ${
              tab === k ? "border-emerald-700 font-medium text-slate-900" : "border-transparent text-slate-500 hover:text-slate-800"
            }`}
          >
            {tabLabel[k]}
            <span
              className={`rounded-full px-2 py-0.5 text-xs tabular-nums ${
                tab === k ? "bg-emerald-50 text-emerald-800" : "bg-slate-100 text-slate-600"
              }`}
            >
              {counts[k]}
            </span>
          </Link>
        ))}
      </nav>

      <div className="mt-4 overflow-x-auto rounded-lg border border-slate-200 bg-white">
        <table className="w-full text-sm">
          <thead className="bg-slate-50 text-left text-xs text-slate-500">
            {tab === "freigegeben" ? (
              <tr>
                <th className="px-4 py-2.5 font-medium">{t.datasheets.product}</th>
                {PRODUCT_COLUMNS.map((c) => (
                  <th key={c.key} className="px-4 py-2.5 font-medium">
                    {fieldLabel(c, lang)}
                    {c.unit ? ` (${c.unit})` : ""}
                  </th>
                ))}
                <th className="px-4 py-2.5 font-medium">{t.products.approvedAt}</th>
                <th className="w-0 px-4 py-2.5"><span className="sr-only">{t.datasheets.delete}</span></th>
              </tr>
            ) : (
              <tr>
                <th className="px-4 py-2.5 font-medium">{t.datasheets.product}</th>
                <th className="px-4 py-2.5 font-medium">{t.datasheets.pages}</th>
                <th className="px-4 py-2.5 font-medium">{t.datasheets.check}</th>
                <th className="px-4 py-2.5 font-medium">{t.datasheets.uploaded}</th>
                <th className="px-4 py-2.5 font-medium">{t.datasheets.status}</th>
                <th className="w-0 px-4 py-2.5"><span className="sr-only">{t.datasheets.delete}</span></th>
              </tr>
            )}
          </thead>
          <tbody>
            {rows.map((d) => {
              const label = d.produkt ?? d.filename;
              const remove = (
                <td className="px-4 py-3 text-right">
                  <DeleteButton id={d.id} name={label} />
                </td>
              );
              const name = (
                <td className="px-4 py-3">
                  <Link href={`/dokumente/${d.id}`} className="font-medium text-slate-900 hover:text-emerald-700 hover:underline">
                    {label}
                  </Link>
                  <div className="text-xs text-slate-500">{d.filename}</div>
                </td>
              );
              if (tab === "freigegeben") {
                const p = productByDoc.get(d.id);
                const a = (p?.attributes ?? {}) as Values;
                return (
                  <tr key={d.id} className="border-t border-slate-100 hover:bg-slate-50">
                    {name}
                    {PRODUCT_COLUMNS.map((c) => (
                      <td key={c.key} className="px-4 py-3 text-slate-700">{a[c.key] ?? "–"}</td>
                    ))}
                    <td className="px-4 py-3 text-slate-500">
                      {p ? new Date(p.approved_at).toLocaleDateString(t.locale) : "–"}
                    </td>
                    {remove}
                  </tr>
                );
              }
              return (
                <tr key={d.id} className="border-t border-slate-100 hover:bg-slate-50">
                  {name}
                  <td className="px-4 py-3 tabular-nums text-slate-600">{d.page_count}</td>
                  <td className="px-4 py-3">
                    <IssueCount issues={d.issues as Issue[]} />
                  </td>
                  <td className="px-4 py-3 text-slate-600">{new Date(d.created_at).toLocaleDateString(t.locale)}</td>
                  <td className="px-4 py-3">
                    <StatusBadge status={d.status} />
                  </td>
                  {remove}
                </tr>
              );
            })}
            {rows.length === 0 && (
              <tr>
                <td colSpan={tab === "freigegeben" ? PRODUCT_COLUMNS.length + 3 : 6} className="px-4 py-10 text-center text-slate-500">
                  {tab === "freigegeben" ? t.products.empty : t.datasheets.empty}
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
