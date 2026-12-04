// Produkte: the approved product data (the "result" of the workflow)
import Link from "next/link";
import { PageTitle } from "@/components/ui";
import { FIELDS, type Values } from "@/lib/fields";
import { db } from "@/lib/supabase";

export const dynamic = "force-dynamic";

const COLUMNS = FIELDS.filter((f) =>
  ["produktname", "hersteller", "produktart", "dicke_mm", "brandverhalten", "feuchtraum_geeignet", "ean"].includes(f.key),
);

export default async function ProductsPage() {
  const { data: products, error } = await db()
    .from("products")
    .select("id, document_id, attributes, approved_at")
    .order("approved_at", { ascending: false });

  return (
    <>
      <PageTitle
        title="Produkte"
        subtitle="Nur freigegebene Daten landen hier – geprüft von Regeln und einem Menschen."
      />
      {error && <p className="text-sm text-red-600">Datenbankfehler: {error.message}</p>}
      <table className="w-full overflow-hidden rounded-lg bg-white text-sm shadow-sm">
        <thead className="bg-slate-50 text-left text-xs text-slate-500">
          <tr>
            {COLUMNS.map((c) => (
              <th key={c.key} className="px-4 py-2">
                {c.label}
                {c.unit ? ` (${c.unit})` : ""}
              </th>
            ))}
            <th className="px-4 py-2">Freigegeben</th>
          </tr>
        </thead>
        <tbody>
          {(products ?? []).map((p) => {
            const a = p.attributes as Values;
            return (
              <tr key={p.id} className="border-t border-slate-100">
                {COLUMNS.map((c, i) => (
                  <td key={c.key} className="px-4 py-2">
                    {i === 0 ? (
                      <Link href={`/dokumente/${p.document_id}`} className="text-emerald-700 hover:underline">
                        {a[c.key] ?? "–"}
                      </Link>
                    ) : (
                      (a[c.key] ?? "–")
                    )}
                  </td>
                ))}
                <td className="px-4 py-2 text-slate-500">
                  {new Date(p.approved_at).toLocaleDateString("de-DE")}
                </td>
              </tr>
            );
          })}
          {products?.length === 0 && (
            <tr>
              <td colSpan={COLUMNS.length + 1} className="px-4 py-6 text-center text-slate-500">
                Noch keine freigegebenen Produkte.
              </td>
            </tr>
          )}
        </tbody>
      </table>
    </>
  );
}
