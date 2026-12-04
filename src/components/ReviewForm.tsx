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
  extraction: Extraction;
  storedIssues: Issue[];
  approvedValues: Values | null;
  pdfUrl: string | null;
};

export default function ReviewForm({ documentId, extraction, storedIssues, approvedValues, pdfUrl }: Props) {
  const { t, lang } = useT();
  const router = useRouter();
  const aiValues = valuesOf(extraction);
  const [values, setValues] = useState<Values>(approvedValues ?? aiValues);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState<string | null>(null);

  // Format rules run live in the browser (same code as on the server)
  const formatIssues = useMemo(() => validateValues(values), [values]);
  const blocked = hasErrors(formatIssues);

  function issuesFor(key: string): Issue[] {
    const edited = (values[key] ?? "") !== (aiValues[key] ?? "");
    // Source warnings only apply to the AI's original value
    const source = edited ? [] : storedIssues.filter((i) => i.field === key && i.rule === "quelle");
    return [...formatIssues.filter((i) => i.field === key), ...source];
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
    <div className="mt-6">
      <div className="overflow-hidden rounded-lg border border-slate-200 bg-white">
      <table className="w-full text-sm">
        <thead className="bg-slate-50 text-left text-xs text-slate-500">
          <tr>
            <th className="w-48 px-4 py-2.5 font-medium">{t.review.attribute}</th>
            <th className="w-64 px-4 py-2.5 font-medium">{t.review.value}</th>
            <th className="px-4 py-2.5 font-medium">{t.review.source}</th>
            <th className="w-72 px-4 py-2.5 font-medium">{t.review.check}</th>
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
                    className="w-full rounded-md border border-slate-200 px-2 py-1.5 focus:border-emerald-600 focus:outline-none focus:ring-2 focus:ring-emerald-600/15"
                  />
                  {edited && <span className="text-xs text-blue-700">{t.review.edited}</span>}
                </td>
                <td className="px-4 py-2.5 text-xs text-slate-600">
                  {src?.page ? (
                    <>
                      <a
                        href={pdfUrl ? `${pdfUrl}#page=${src.page}` : undefined}
                        target="_blank"
                        className="mr-2 rounded bg-slate-100 px-1.5 py-0.5 font-medium text-slate-700 hover:bg-slate-200"
                      >
                        {t.review.page} {src.page}
                      </a>
                      {src.quote && <span className="italic">„{src.quote}“</span>}
                    </>
                  ) : (
                    <span className="text-slate-400">{t.review.notInSheet}</span>
                  )}
                </td>
                <td className="px-4 py-2.5 text-xs">
                  {issues.length === 0 && values[f.key] && <span className="text-emerald-700">✓ {t.review.ok}</span>}
                  {issues.map((i) => (
                    <div key={i.message} className={i.level === "error" ? "text-red-700" : "text-amber-700"}>
                      {i.level === "error" ? "✗ " : "⚠ "}
                      {issueText(i, t)}
                    </div>
                  ))}
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
      </div>

      <div className="mt-4 flex items-center gap-4">
        <button
          onClick={approve}
          disabled={blocked || saving}
          className="rounded-md bg-emerald-700 px-4 py-2 text-sm font-medium text-white hover:bg-emerald-800 disabled:cursor-not-allowed disabled:bg-slate-300"
        >
          {saving ? t.review.saving : approvedValues ? t.review.reapprove : t.review.approve}
        </button>
        {blocked && <span className="text-sm text-red-700">{t.review.fixFirst}</span>}
        {message && <span className="text-sm text-slate-700">{message}</span>}
      </div>
    </div>
  );
}
