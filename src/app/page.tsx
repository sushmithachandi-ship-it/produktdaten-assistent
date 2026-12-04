// Datenblätter: upload + list of all uploaded datasheets
import Link from "next/link";
import UploadForm from "@/components/UploadForm";
import { IssueCount, PageTitle, StatusBadge } from "@/components/ui";
import { db } from "@/lib/supabase";
import type { Issue } from "@/lib/validation";

export const dynamic = "force-dynamic"; // always read fresh data

export default async function Home() {
  const { data: docs, error } = await db()
    .from("documents")
    .select("id, filename, page_count, status, issues, created_at, produkt:extraction->produktname->>value")
    .order("created_at", { ascending: false });

  return (
    <>
      <PageTitle
        title="Datenblätter"
        subtitle="Lieferanten-Datenblatt hochladen: Die KI extrahiert die Produktattribute mit Quellenangabe, Regeln prüfen die Werte, ein Mensch gibt frei."
      />
      <UploadForm />

      {error && <p className="mt-6 text-sm text-red-600">Datenbankfehler: {error.message}</p>}

      <table className="mt-8 w-full overflow-hidden rounded-lg bg-white text-sm shadow-sm">
        <thead className="bg-slate-50 text-left text-xs text-slate-500">
          <tr>
            <th className="px-4 py-2">Datei</th>
            <th className="px-4 py-2">Produkt (KI)</th>
            <th className="px-4 py-2">Seiten</th>
            <th className="px-4 py-2">Prüfung</th>
            <th className="px-4 py-2">Status</th>
          </tr>
        </thead>
        <tbody>
          {(docs ?? []).map((d) => (
            <tr key={d.id} className="border-t border-slate-100 hover:bg-slate-50">
              <td className="px-4 py-2">
                <Link href={`/dokumente/${d.id}`} className="text-emerald-700 hover:underline">
                  {d.filename}
                </Link>
              </td>
              <td className="px-4 py-2">{d.produkt ?? "–"}</td>
              <td className="px-4 py-2">{d.page_count}</td>
              <td className="px-4 py-2">
                <IssueCount issues={d.issues as Issue[]} />
              </td>
              <td className="px-4 py-2">
                <StatusBadge status={d.status} />
              </td>
            </tr>
          ))}
          {docs?.length === 0 && (
            <tr>
              <td colSpan={5} className="px-4 py-6 text-center text-slate-500">
                Noch keine Datenblätter hochgeladen.
              </td>
            </tr>
          )}
        </tbody>
      </table>
    </>
  );
}
