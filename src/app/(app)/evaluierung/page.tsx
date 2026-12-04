// Evaluierung: scores of the test set over time + details of the latest run
import EvalRunButton from "@/components/EvalRunButton";
import { PageTitle } from "@/components/ui";
import type { EvalSummary, ExtractionResult, QaResult } from "@/eval/run";
import { getDict } from "@/lib/i18n-server";
import { db } from "@/lib/supabase";

export const dynamic = "force-dynamic";

type Run = {
  id: string;
  created_at: string;
  model: string;
  summary: EvalSummary;
  results: { extraction: ExtractionResult[]; qa: QaResult[] };
};

const pct = (s: { correct: number; total: number }) =>
  s.total ? `${Math.round((100 * s.correct) / s.total)} %` : "–";

function Score({ label, s, hint }: { label: string; s: { correct: number; total: number }; hint: string }) {
  return (
    <div className="rounded-lg border border-slate-200 bg-white p-4">
      <div className="text-xs text-slate-500">{label}</div>
      <div className="mt-1 text-2xl font-semibold">{pct(s)}</div>
      <div className="text-xs text-slate-500">
        {s.correct} / {s.total} · {hint}
      </div>
    </div>
  );
}

const Ok = ({ ok }: { ok: boolean | null }) =>
  ok === null ? <span className="text-slate-400">–</span> : ok ? <span className="text-emerald-700">✓</span> : <span className="text-red-700">✗</span>;

export default async function EvalPage() {
  const { t } = await getDict();
  const { data } = await db().from("eval_runs").select("*").order("created_at", { ascending: false }).limit(10);
  const runs = (data ?? []) as Run[];
  const latest = runs[0];

  return (
    <div className="max-w-6xl">
      <PageTitle title={t.evaluation.title} subtitle={t.evaluation.subtitle} />
      <EvalRunButton />

      {latest && (
        <>
          <div className="mt-6 grid grid-cols-3 gap-4">
            <Score label={t.evaluation.extraction} s={latest.summary.extraction} hint={t.evaluation.extractionHint} />
            <Score label={t.evaluation.retrieval} s={latest.summary.retrieval} hint={t.evaluation.retrievalHint} />
            <Score label={t.evaluation.answers} s={latest.summary.answers} hint={t.evaluation.answersHint} />
          </div>
          <p className="mt-2 text-xs text-slate-500">
            {t.evaluation.lastRun}: {new Date(latest.created_at).toLocaleString(t.locale)} · {t.evaluation.model}: {latest.model}
            {latest.summary.missingFiles.length > 0 &&
              ` · ${t.evaluation.missing}: ${latest.summary.missingFiles.join(", ")}`}
          </p>

          <h2 className="mt-8 mb-2 text-sm font-semibold">{t.evaluation.qa}</h2>
          <table className="w-full overflow-hidden rounded-lg border border-slate-200 bg-white text-xs">
            <thead className="bg-slate-50 text-left text-slate-500">
              <tr>
                <th className="px-3 py-2">{t.evaluation.question}</th>
                <th className="px-3 py-2">{t.evaluation.answer}</th>
                <th className="px-3 py-2">{t.evaluation.search}</th>
                <th className="px-3 py-2">{t.evaluation.answerOk}</th>
              </tr>
            </thead>
            <tbody>
              {latest.results.qa.map((r) => (
                <tr key={r.question} className="border-t border-slate-100 align-top">
                  <td className="w-64 px-3 py-2 font-medium">{r.question}</td>
                  <td className="px-3 py-2 text-slate-600">{r.answer}</td>
                  <td className="px-3 py-2"><Ok ok={r.retrievalOk} /></td>
                  <td className="px-3 py-2"><Ok ok={r.answerOk} /></td>
                </tr>
              ))}
            </tbody>
          </table>

          <h2 className="mt-8 mb-2 text-sm font-semibold">{t.evaluation.deviations}</h2>
          <table className="w-full overflow-hidden rounded-lg border border-slate-200 bg-white text-xs">
            <thead className="bg-slate-50 text-left text-slate-500">
              <tr>
                <th className="px-3 py-2">{t.evaluation.file}</th>
                <th className="px-3 py-2">{t.evaluation.attribute}</th>
                <th className="px-3 py-2">{t.evaluation.expected}</th>
                <th className="px-3 py-2">{t.evaluation.ai}</th>
              </tr>
            </thead>
            <tbody>
              {latest.results.extraction.filter((r) => !r.ok).map((r) => (
                <tr key={r.filename + r.field} className="border-t border-slate-100">
                  <td className="px-3 py-2">{r.filename}</td>
                  <td className="px-3 py-2">{r.field}</td>
                  <td className="px-3 py-2">{r.expected}</td>
                  <td className="px-3 py-2 text-red-700">{r.actual ?? "–"}</td>
                </tr>
              ))}
              {latest.results.extraction.every((r) => r.ok) && (
                <tr>
                  <td colSpan={4} className="px-3 py-4 text-center text-emerald-700">{t.evaluation.allCorrect}</td>
                </tr>
              )}
            </tbody>
          </table>

          {runs.length > 1 && (
            <>
              <h2 className="mt-8 mb-2 text-sm font-semibold">{t.evaluation.history}</h2>
              <table className="w-full overflow-hidden rounded-lg border border-slate-200 bg-white text-xs">
                <thead className="bg-slate-50 text-left text-slate-500">
                  <tr>
                    <th className="px-3 py-2">{t.evaluation.time}</th>
                    <th className="px-3 py-2">{t.evaluation.model}</th>
                    <th className="px-3 py-2">{t.evaluation.extraction}</th>
                    <th className="px-3 py-2">{t.evaluation.search}</th>
                    <th className="px-3 py-2">{t.evaluation.answers}</th>
                  </tr>
                </thead>
                <tbody>
                  {runs.map((r) => (
                    <tr key={r.id} className="border-t border-slate-100">
                      <td className="px-3 py-2">{new Date(r.created_at).toLocaleString(t.locale)}</td>
                      <td className="px-3 py-2">{r.model}</td>
                      <td className="px-3 py-2">{pct(r.summary.extraction)}</td>
                      <td className="px-3 py-2">{pct(r.summary.retrieval)}</td>
                      <td className="px-3 py-2">{pct(r.summary.answers)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </>
          )}
        </>
      )}
    </div>
  );
}
