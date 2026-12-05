"use client";
// The review table: AI value + source, editable by a person; rules re-check on every edit.
import { useRouter } from "next/navigation";
import { useMemo, useState } from "react";
import { useT } from "@/components/I18nProvider";
import { FIELDS, fieldLabel, valuesOf, type Extraction, type Values } from "@/lib/fields";
import { issueText } from "@/lib/i18n";
import { hasErrors, validateValues, type Issue } from "@/lib/validation";

type Props = {
  documentId: string;
  status: string;
  extraction: Extraction;
  storedIssues: Issue[];
  approvedValues: Values | null;
  pdfUrl: string | null;
};

export default function ReviewForm({ documentId, status, extraction, storedIssues, approvedValues, pdfUrl }: Props) {
  const { t, lang } = useT();
  const router = useRouter();
  const aiValues = valuesOf(extraction);
  const [values, setValues] = useState<Values>(approvedValues ?? aiValues);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const [page, setPage] = useState(1); // page shown in the PDF viewer

  // Format rules run live in the browser (same code as on the server)
  const formatIssues = useMemo(() => validateValues(values), [values]);
  const blocked = hasErrors(formatIssues);

  function issuesFor(key: string): Issue[] {
    const edited = (values[key] ?? "") !== (aiValues[key] ?? "");
    // Source warnings only apply to the AI's original value
    const source = edited ? [] : storedIssues.filter((i) => i.field === key && i.rule === "quelle");
    return [...formatIssues.filter((i) => i.field === key), ...source];
  }

  async function decline() {
    setSaving(true);
    setMessage(null);
    const res = await fetch(`/api/documents/${documentId}/decline`, { method: "POST" });
    const json = await res.json();
    setSaving(false);
    if (!res.ok) return setMessage(json.error ?? t.review.saveFailed);
    setValues(aiValues);
    setMessage(t.review.declined);
    router.refresh();
  }

  async function approve() {
    setSaving(true);
    setMessage(null);
    const res = await fetch(`/api/documents/${documentId}/approve`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ values }),
    });
    const json = await res.json();
    setSaving(false);
    if (!res.ok) return setMessage(json.error ?? t.review.saveFailed);
    setMessage(t.review.approved);
    router.refresh();
  }

  return (
    <div className="mt-6 grid items-start gap-6 xl:grid-cols-[minmax(0,1fr)_minmax(0,0.85fr)]">
      <div>
        <div className="overflow-hidden rounded-lg border border-slate-200 bg-white">
          <table className="w-full text-sm">
            <thead className="bg-slate-50 text-left text-xs text-slate-500">
              <tr>
                <th className="w-44 px-4 py-2.5 font-medium">{t.review.attribute}</th>
                <th className="w-56 px-4 py-2.5 font-medium">{t.review.value}</th>
                <th className="px-4 py-2.5 font-medium">{t.review.source}</th>
              </tr>
            </thead>
            <tbody>
              {FIELDS.map((f) => {
                const src = extraction[f.key];
                const edited = (values[f.key] ?? "") !== (aiValues[f.key] ?? "");
                const issues = issuesFor(f.key);
                return (
                  <tr key={f.key} className="border-t border-slate-100 align-top">
                    <td className="px-4 py-2.5 font-medium text-slate-800">
                      {fieldLabel(f, lang)}
                      {f.required && <span className="text-red-600"> *</span>}
                      {f.unit && <span className="block text-xs font-normal text-slate-500">{f.unit}</span>}
                    </td>
                    <td className="px-4 py-2.5">
                      <input
                        value={values[f.key] ?? ""}
                        onChange={(e) => setValues({ ...values, [f.key]: e.target.value || null })}
                        placeholder="–"
                        aria-label={fieldLabel(f, lang)}
                        aria-invalid={issues.some((i) => i.level === "error")}
                        className={`w-full rounded-md border px-2 py-1.5 focus:outline-none focus:ring-2 ${
                          issues.some((i) => i.level === "error")
                            ? "border-red-300 focus:border-red-500 focus:ring-red-500/15"
                            : "border-slate-200 focus:border-emerald-600 focus:ring-emerald-600/15"
                        }`}
                      />
                      {edited && <span className="text-xs text-blue-700">{t.review.edited}</span>}
                    </td>
                    <td className="px-4 py-2.5 text-xs text-slate-600">
                      {src?.page ? (
                        <div className="flex items-start gap-2">
                          <button
                            type="button"
                            onClick={() => setPage(src.page!)}
                            className={`shrink-0 rounded px-1.5 py-0.5 font-medium ${
                              page === src.page ? "bg-emerald-700 text-white" : "bg-slate-100 text-slate-700 hover:bg-slate-200"
                            }`}
                          >
                            {t.review.page} {src.page}
                          </button>
                          {src.quote && <span className="italic leading-5">„{src.quote}“</span>}
                        </div>
                      ) : (
                        <span className="text-slate-400">{t.review.notInSheet}</span>
                      )}
                      {/* rule results for this value */}
                      <div className="mt-1">
                        {issues.length === 0 && values[f.key] && <span className="text-emerald-700">✓ {t.review.ok}</span>}
                        {issues.map((i) => (
                          <div key={i.message} className={i.level === "error" ? "text-red-700" : "text-amber-700"}>
                            {i.level === "error" ? "✗ " : "⚠ "}
                            {issueText(i, t)}
                          </div>
                        ))}
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>

        <div className="sticky bottom-0 mt-4 flex items-center gap-4 bg-[#f4f6f8] py-3">
          <button
            onClick={approve}
            disabled={blocked || saving}
            className="rounded-md bg-emerald-700 px-5 py-2 text-sm font-medium text-white hover:bg-emerald-800 disabled:cursor-not-allowed disabled:bg-slate-300"
          >
            {saving ? t.review.saving : approvedValues ? t.review.reapprove : t.review.approve}
          </button>
          <button
            onClick={decline}
            disabled={saving || status === "abgelehnt"}
            className="rounded-md border border-red-300 bg-white px-5 py-2 text-sm font-medium text-red-700 hover:bg-red-50 disabled:cursor-not-allowed disabled:border-slate-200 disabled:text-slate-400"
          >
            {t.review.decline}
          </button>
          {blocked && <span className="text-sm text-red-700">{t.review.fixFirst}</span>}
          {message && <span className="text-sm text-slate-700">{message}</span>}
        </div>
      </div>

      {/* the datasheet itself, next to the values; page buttons jump here */}
      {pdfUrl && (
        <div className="sticky top-0 hidden h-[calc(100dvh-8rem)] overflow-hidden rounded-lg border border-slate-200 bg-white xl:block">
          <iframe key={page} src={`${pdfUrl}#page=${page}&view=FitH&navpanes=0`} title="PDF" className="h-full w-full" />
        </div>
      )}
    </div>
  );
}
