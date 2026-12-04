// Produkte: the approved product data (the "result" of the workflow)
import Link from "next/link";
import { PageTitle } from "@/components/ui";
import { FIELDS, fieldLabel, type Values } from "@/lib/fields";
import { getDict } from "@/lib/i18n-server";
import { db } from "@/lib/supabase";

export const dynamic = "force-dynamic";

const COLUMNS = FIELDS.filter((f) =>
  ["produktname", "hersteller", "produktart", "dicke_mm", "brandverhalten", "feuchtraum_geeignet", "ean"].includes(f.key),
);

export default async function ProductsPage() {
  const { t, lang } = await getDict();
  const { data: products, error } = await db()
    .from("products")
    .select("id, document_id, attributes, approved_at")
    .order("approved_at", { ascending: false });

  return (
    <div className="max-w-6xl">
      <PageTitle title={t.products.title} subtitle={t.products.subtitle} />
      {error && <p className="text-sm text-red-600">{error.message}</p>}
      <div className="overflow-x-auto rounded-lg border border-slate-200 bg-white">
        <table className="w-full text-sm">
          <thead className="bg-slate-50 text-left text-xs text-slate-500">
            <tr>
              {COLUMNS.map((c) => (
                <th key={c.key} className="px-4 py-2.5 font-medium">
                  {fieldLabel(c, lang)}
                  {c.unit ? ` (${c.unit})` : ""}
                </th>
              ))}
              <th className="px-4 py-2.5 font-medium">{t.products.approvedAt}</th>
            </tr>
          </thead>
          <tbody>
            {(products ?? []).map((p) => {
              const a = p.attributes as Values;
              return (
                <tr key={p.id} className="border-t border-slate-100 hover:bg-slate-50">
                  {COLUMNS.map((c, i) => (
                    <td key={c.key} className="px-4 py-3 text-slate-700">
                      {i === 0 ? (
                        <Link href={`/dokumente/${p.document_id}`} className="font-medium text-slate-900 hover:text-emerald-700 hover:underline">
                          {a[c.key] ?? "–"}
                        </Link>
                      ) : (
                        (a[c.key] ?? "–")
                      )}
                    </td>
                  ))}
                  <td className="px-4 py-3 text-slate-500">{new Date(p.approved_at).toLocaleDateString(t.locale)}</td>
                </tr>
              );
            })}
            {products?.length === 0 && (
              <tr>
                <td colSpan={COLUMNS.length + 1} className="px-4 py-8 text-center text-slate-500">
                  {t.products.empty}
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
