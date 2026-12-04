"use client";
// Assistent: questions about all datasheets, answers with sources (RAG)
import { useState } from "react";
import { PageTitle } from "@/components/ui";

type Source = { n: number; filename: string; page: number; content: string; similarity: number };
type Turn = { question: string; answer?: string; sources?: Source[]; cited?: number[]; error?: string };

const EXAMPLES = [
  "Welche Gipsplatten sind für Feuchträume geeignet?",
  "Wie viel Wasser braucht man für 25 kg ARDEX X 7 G S?",
  "Welche Produkte sind nicht brennbar (A1)?",
  "Was kostet eine Rigips RBI Platte?",
];

export default function AssistantPage() {
  const [turns, setTurns] = useState<Turn[]>([]);
  const [input, setInput] = useState("");
  const [busy, setBusy] = useState(false);

  async function ask(question: string) {
    if (!question.trim() || busy) return;
    setBusy(true);
    setInput("");
    setTurns((t) => [{ question }, ...t]);

    const res = await fetch("/api/ask", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ question }),
    });
    const json = await res.json();
    setTurns((t) => [{ question, ...(res.ok ? json : { error: json.error }) }, ...t.slice(1)]);
    setBusy(false);
  }

  return (
    <div className="max-w-4xl">
      <PageTitle
        title="Assistent"
        subtitle="Fragen zu allen hochgeladenen Datenblättern. Jede Antwort nennt ihre Quellen (Datei + Seite). Steht etwas nicht in den Unterlagen, sagt der Assistent das – statt zu raten."
      />

      <form
        onSubmit={(e) => {
          e.preventDefault();
          ask(input);
        }}
        className="flex gap-2"
      >
        <input
          value={input}
          onChange={(e) => setInput(e.target.value)}
          placeholder="Frage zu den Datenblättern …"
          className="flex-1 rounded-md border border-slate-300 bg-white px-3 py-2 text-sm focus:border-emerald-500 focus:outline-none"
        />
        <button
          disabled={busy}
          className="rounded-md bg-emerald-700 px-4 py-2 text-sm font-medium text-white hover:bg-emerald-800 disabled:bg-slate-300"
        >
          Fragen
        </button>
      </form>
      <div className="mt-3 flex flex-wrap gap-2">
        {EXAMPLES.map((q) => (
          <button
            key={q}
            onClick={() => ask(q)}
            className="rounded-full border border-slate-200 bg-white px-3 py-1 text-xs text-slate-600 hover:bg-slate-50"
          >
            {q}
          </button>
        ))}
      </div>

      <div className="mt-6 flex flex-col gap-4">
        {turns.map((t, i) => (
          <div key={turns.length - i} className="rounded-lg bg-white p-4 shadow-sm">
            <div className="text-sm font-medium">{t.question}</div>
            {!t.answer && !t.error && <div className="mt-2 text-sm text-slate-500">Suche in den Datenblättern …</div>}
            {t.error && <div className="mt-2 text-sm text-red-600">{t.error}</div>}
            {t.answer && <p className="mt-2 whitespace-pre-wrap text-sm leading-relaxed">{t.answer}</p>}

            {t.sources && t.sources.length > 0 && (
              <details className="mt-3">
                <summary className="cursor-pointer text-xs text-slate-500">
                  {t.sources.length} gefundene Textstellen ({t.cited?.length ?? 0} zitiert)
                </summary>
                <div className="mt-2 flex flex-col gap-2">
                  {t.sources.map((s) => (
                    <div
                      key={s.n}
                      className={`rounded border px-3 py-2 text-xs ${
                        t.cited?.includes(s.n) ? "border-emerald-300 bg-emerald-50" : "border-slate-200"
                      }`}
                    >
                      <div className="mb-1 font-medium text-slate-700">
                        [{s.n}] {s.filename} · Seite {s.page}
                        <span className="ml-2 font-normal text-slate-400">Ähnlichkeit {s.similarity.toFixed(2)}</span>
                      </div>
                      <div className="line-clamp-3 text-slate-600">{s.content}</div>
                    </div>
                  ))}
                </div>
              </details>
            )}
          </div>
        ))}
      </div>
    </div>
  );
}
