// Datenblätter: upload + list of all uploaded datasheets
import Link from "next/link";
import UploadForm from "@/components/UploadForm";
import { IssueCount, PageTitle, StatusBadge } from "@/components/ui";
import { getDict } from "@/lib/i18n-server";
import { db } from "@/lib/supabase";
import type { Issue } from "@/lib/validation";

export const dynamic = "force-dynamic"; // always read fresh data

export default async function DatasheetsPage() {
  const { t } = await getDict();
  const { data: docs, error } = await db()
    .from("documents")
    .select("id, filename, page_count, status, issues, created_at, produkt:extraction->produktname->>value")
    .order("created_at", { ascending: false });

  return (
    <div className="max-w-6xl">
      <PageTitle title={t.datasheets.title} subtitle={t.datasheets.subtitle} />
      <UploadForm />

      {error && <p className="mt-6 text-sm text-red-600">{error.message}</p>}

      <div className="mt-8 overflow-hidden rounded-lg border border-slate-200 bg-white">
        <table className="w-full text-sm">
          <thead className="bg-slate-50 text-left text-xs text-slate-500">
            <tr>
              <th className="px-4 py-2.5 font-medium">{t.datasheets.product}</th>
              <th className="px-4 py-2.5 font-medium">{t.datasheets.pages}</th>
              <th className="px-4 py-2.5 font-medium">{t.datasheets.check}</th>
              <th className="px-4 py-2.5 font-medium">{t.datasheets.uploaded}</th>
              <th className="px-4 py-2.5 font-medium">{t.datasheets.status}</th>
            </tr>
          </thead>
          <tbody>
            {(docs ?? []).map((d) => (
              <tr key={d.id} className="border-t border-slate-100 hover:bg-slate-50">
                <td className="px-4 py-3">
                  <Link href={`/dokumente/${d.id}`} className="font-medium text-slate-900 hover:text-emerald-700 hover:underline">
                    {d.produkt ?? d.filename}
                  </Link>
                  <div className="text-xs text-slate-500">{d.filename}</div>
                </td>
                <td className="px-4 py-3 tabular-nums text-slate-600">{d.page_count}</td>
                <td className="px-4 py-3">
                  <IssueCount issues={d.issues as Issue[]} />
                </td>
                <td className="px-4 py-3 text-slate-600">{new Date(d.created_at).toLocaleDateString(t.locale)}</td>
                <td className="px-4 py-3">
                  <StatusBadge status={d.status} />
                </td>
              </tr>
            ))}
            {docs?.length === 0 && (
              <tr>
                <td colSpan={5} className="px-4 py-8 text-center text-slate-500">
                  {t.datasheets.empty}
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
