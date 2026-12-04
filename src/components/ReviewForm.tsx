"use client";
// The review table: AI value + source, editable by a person; rules re-check on every edit.
import { useRouter } from "next/navigation";
import { useMemo, useState } from "react";
import { FIELDS, valuesOf, type Extraction, type Values } from "@/lib/fields";
import { hasErrors, validateValues, type Issue } from "@/lib/validation";

type Props = {
  documentId: string;
  extraction: Extraction;
  storedIssues: Issue[];
  approvedValues: Values | null;
  pdfUrl: string | null;
};

export default function ReviewForm({ documentId, extraction, storedIssues, approvedValues, pdfUrl }: Props) {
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
    if (!res.ok) return setMessage(json.error ?? "Fehler beim Speichern");
    setMessage("Freigegeben und als Produktdaten gespeichert.");
    router.refresh();
  }

  return (
    <div className="mt-6">
      <table className="w-full overflow-hidden rounded-lg bg-white text-sm shadow-sm">
        <thead className="bg-slate-50 text-left text-xs text-slate-500">
          <tr>
            <th className="w-48 px-4 py-2">Attribut</th>
            <th className="w-64 px-4 py-2">Wert</th>
            <th className="px-4 py-2">Quelle (Zitat aus dem Datenblatt)</th>
            <th className="w-72 px-4 py-2">Prüfung</th>
          </tr>
        </thead>
        <tbody>
          {FIELDS.map((f) => {
            const src = extraction[f.key];
            const edited = (values[f.key] ?? "") !== (aiValues[f.key] ?? "");
            const issues = issuesFor(f.key);
            return (
              <tr key={f.key} className="border-t border-slate-100 align-top">
                <td className="px-4 py-2 font-medium">
                  {f.label}
                  {f.required && <span className="text-red-600"> *</span>}
                  {f.unit && <span className="block text-xs font-normal text-slate-500">{f.unit}</span>}
                </td>
                <td className="px-4 py-2">
                  <input
                    value={values[f.key] ?? ""}
                    onChange={(e) => setValues({ ...values, [f.key]: e.target.value || null })}
                    placeholder="–"
                    className="w-full rounded border border-slate-200 px-2 py-1 focus:border-emerald-500 focus:outline-none"
                  />
                  {edited && <span className="text-xs text-blue-700">manuell geändert</span>}
                </td>
                <td className="px-4 py-2 text-xs text-slate-600">
                  {src?.page ? (
                    <>
                      <a
                        href={pdfUrl ? `${pdfUrl}#page=${src.page}` : undefined}
                        target="_blank"
                        className="mr-2 rounded bg-slate-100 px-1.5 py-0.5 font-medium text-slate-700 hover:bg-slate-200"
                      >
                        S. {src.page}
                      </a>
                      {src.quote && <span className="italic">„{src.quote}“</span>}
                    </>
                  ) : (
                    <span className="text-slate-400">nicht im Datenblatt</span>
                  )}
                </td>
                <td className="px-4 py-2 text-xs">
                  {issues.length === 0 && values[f.key] && <span className="text-emerald-700">✓ ok</span>}
                  {issues.map((i) => (
                    <div key={i.message} className={i.level === "error" ? "text-red-700" : "text-amber-700"}>
                      {i.level === "error" ? "✗ " : "⚠ "}
                      {i.message}
                    </div>
                  ))}
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>

      <div className="mt-4 flex items-center gap-4">
        <button
          onClick={approve}
          disabled={blocked || saving}
          className="rounded-md bg-emerald-700 px-4 py-2 text-sm font-medium text-white hover:bg-emerald-800 disabled:cursor-not-allowed disabled:bg-slate-300"
        >
          {saving ? "Speichere …" : approvedValues ? "Erneut freigeben" : "Freigeben"}
        </button>
        {blocked && <span className="text-sm text-red-700">Erst Fehler beheben, dann freigeben.</span>}
        {message && <span className="text-sm text-slate-700">{message}</span>}
      </div>
    </div>
  );
}
