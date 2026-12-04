"use client";
// The chat: conversation state, streaming from /api/ask, and the layout.
import { useEffect, useRef, useState } from "react";
import AnswerText from "./AnswerText";
import SourceList, { type Source } from "./SourceList";

type UserMsg = { id: number; role: "user"; content: string };
type AssistantMsg = {
  id: number;
  role: "assistant";
  content: string;
  status: "searching" | "writing" | "done" | "error";
  query?: string; // what was actually searched (differs for follow-up questions)
  sources?: Source[];
  error?: string;
};
type Msg = UserMsg | AssistantMsg;

const SUGGESTIONS = [
  "Welche Gipsplatten sind für Feuchträume geeignet?",
  "Welche Produkte sind nicht brennbar?",
  "Wie viel Wasser braucht man für 25 kg ARDEX X 7 G S?",
  "Was kostet eine Rigips Bauplatte RBI?",
];

const isRefusal = (text: string) => /nicht in den Unterlagen/i.test(text) && text.length < 80;
const cited = (text: string) => [...new Set([...text.matchAll(/\[(\d+)\]/g)].map((m) => Number(m[1])))];

let nextId = 1;

export default function Chat() {
  const [messages, setMessages] = useState<Msg[]>([]);
  const [input, setInput] = useState("");
  const [busy, setBusy] = useState(false);
  const [active, setActive] = useState<{ msg: number; n: number } | null>(null);
  const scrollRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLTextAreaElement>(null);
  const stick = useRef(true); // keep scrolled to the bottom unless the user scrolled up

  useEffect(() => {
    const el = scrollRef.current;
    if (el && stick.current) el.scrollTop = el.scrollHeight;
  }, [messages]);

  // textarea grows with its content (up to a limit)
  useEffect(() => {
    const el = inputRef.current;
    if (!el) return;
    el.style.height = "auto";
    el.style.height = `${Math.min(el.scrollHeight, 180)}px`;
  }, [input]);

  const update = (id: number, patch: Partial<AssistantMsg> | ((m: AssistantMsg) => Partial<AssistantMsg>)) =>
    setMessages((ms) =>
      ms.map((m) => (m.id === id && m.role === "assistant" ? { ...m, ...(typeof patch === "function" ? patch(m) : patch) } : m)),
    );

  async function ask(text: string) {
    const question = text.trim();
    if (!question || busy) return;

    // earlier, finished turns go along as context for follow-up questions
    const history = messages
      .filter((m) => m.role === "user" || m.status === "done")
      .map((m) => ({ role: m.role, content: m.content }));

    const answerId = nextId + 1;
    setMessages((ms) => [
      ...ms,
      { id: nextId, role: "user", content: question },
      { id: answerId, role: "assistant", content: "", status: "searching" },
    ]);
    nextId += 2;
    setInput("");
    setBusy(true);
    stick.current = true;

    try {
      const res = await fetch("/api/ask", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ question, history }),
      });
      if (!res.ok || !res.body) throw new Error((await res.json().catch(() => null))?.error ?? "Anfrage fehlgeschlagen");

      // read the stream line by line (one JSON object per line)
      const reader = res.body.getReader();
      const decoder = new TextDecoder();
      let buffer = "";
      for (;;) {
        const { value, done } = await reader.read();
        if (done) break;
        buffer += decoder.decode(value, { stream: true });
        let nl;
        while ((nl = buffer.indexOf("\n")) >= 0) {
          const line = buffer.slice(0, nl);
          buffer = buffer.slice(nl + 1);
          if (!line) continue;
          const ev = JSON.parse(line);
          if (ev.type === "sources") update(answerId, { query: ev.query, sources: ev.sources, status: "writing" });
          if (ev.type === "delta") update(answerId, (m) => ({ content: m.content + ev.text }));
          if (ev.type === "done") update(answerId, { status: "done" });
          if (ev.type === "error") throw new Error(ev.message);
        }
      }
    } catch (e) {
      update(answerId, { status: "error", error: (e as Error).message });
    } finally {
      setBusy(false);
      inputRef.current?.focus();
    }
  }

  function reset() {
    setMessages([]);
    setActive(null);
    setInput("");
    inputRef.current?.focus();
  }

  const empty = messages.length === 0;

  return (
    <div className="-mx-8 -my-6 flex h-dvh flex-col">
      {/* header */}
      <div className="flex items-center justify-between border-b border-slate-200 bg-white px-8 py-3">
        <div>
          <h1 className="text-[15px] font-semibold">Assistent</h1>
          <p className="text-xs text-slate-500">Antworten nur aus den hochgeladenen Datenblättern, mit Quellenangabe</p>
        </div>
        {!empty && (
          <button
            type="button"
            onClick={reset}
            disabled={busy}
            className="rounded-md border border-slate-200 px-3 py-1.5 text-sm text-slate-700 hover:bg-slate-50 disabled:opacity-50"
          >
            Neuer Chat
          </button>
        )}
      </div>

      {/* conversation */}
      <div
        ref={scrollRef}
        onScroll={(e) => {
          const el = e.currentTarget;
          stick.current = el.scrollHeight - el.scrollTop - el.clientHeight < 80;
        }}
        className="flex-1 overflow-y-auto"
      >
        <div className="mx-auto flex max-w-3xl flex-col gap-8 px-6 py-8">
          {empty && (
            <div className="pt-[12vh]">
              <h2 className="text-2xl font-semibold tracking-tight text-slate-900">Was möchten Sie über Ihre Produkte wissen?</h2>
              <p className="mt-2 max-w-xl text-[15px] leading-7 text-slate-600">
                Der Assistent durchsucht alle Datenblätter und belegt jede Aussage mit Datei und Seite. Rückfragen
                wie „Und wie dick ist die?“ versteht er im Zusammenhang.
              </p>
              <div className="mt-8 grid gap-2 sm:grid-cols-2">
                {SUGGESTIONS.map((q) => (
                  <button
                    key={q}
                    type="button"
                    onClick={() => ask(q)}
                    className="rounded-lg border border-slate-200 bg-white px-4 py-3 text-left text-sm text-slate-700 hover:border-emerald-300 hover:bg-emerald-50/40 focus-visible:outline-2 focus-visible:outline-emerald-700"
                  >
                    {q}
                  </button>
                ))}
              </div>
            </div>
          )}

          {messages.map((m) =>
            m.role === "user" ? (
              <div key={m.id} className="flex justify-end">
                <div className="max-w-[85%] whitespace-pre-wrap rounded-2xl rounded-br-md bg-slate-800 px-4 py-2.5 text-[15px] leading-6 text-white">
                  {m.content}
                </div>
              </div>
            ) : (
              <AssistantMessage
                key={m.id}
                m={m}
                question={(messages.find((x) => x.id === m.id - 1) as UserMsg | undefined)?.content}
                active={active?.msg === m.id ? active.n : null}
                onCite={(n) => setActive(active?.msg === m.id && active.n === n ? null : { msg: m.id, n })}
              />
            ),
          )}
        </div>
      </div>

      {/* input */}
      <div className="border-t border-slate-200 bg-white/80 px-6 pb-5 pt-3 backdrop-blur">
        <form
          onSubmit={(e) => {
            e.preventDefault();
            ask(input);
          }}
          className="mx-auto flex max-w-3xl items-end gap-2 rounded-xl border border-slate-300 bg-white p-2 shadow-sm focus-within:border-emerald-600 focus-within:ring-2 focus-within:ring-emerald-600/15"
        >
          <textarea
            ref={inputRef}
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter" && !e.shiftKey && !e.nativeEvent.isComposing) {
                e.preventDefault();
                ask(input);
              }
            }}
            rows={1}
            autoFocus
            placeholder={empty ? "Frage zu den Datenblättern stellen …" : "Rückfrage stellen …"}
            aria-label="Frage"
            className="max-h-[180px] flex-1 resize-none bg-transparent px-2 py-1.5 text-[15px] leading-6 outline-none placeholder:text-slate-400"
          />
          <button
            type="submit"
            disabled={busy || !input.trim()}
            aria-label="Senden"
            className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-emerald-700 text-white hover:bg-emerald-800 disabled:bg-slate-200 disabled:text-slate-400 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-700"
          >
            <svg viewBox="0 0 20 20" fill="currentColor" className="h-4 w-4" aria-hidden>
              <path d="M10 3.5a.75.75 0 0 1 .53.22l5 5a.75.75 0 1 1-1.06 1.06l-3.72-3.72V16a.75.75 0 0 1-1.5 0V6.06L5.53 9.78a.75.75 0 0 1-1.06-1.06l5-5A.75.75 0 0 1 10 3.5Z" />
            </svg>
          </button>
        </form>
        <p className="mx-auto mt-2 max-w-3xl px-1 text-[11px] text-slate-400">
          Enter zum Senden, Umschalt + Enter für eine neue Zeile. Prototyp: Angaben vor Verwendung im Datenblatt prüfen.
        </p>
      </div>
    </div>
  );
}

function AssistantMessage({
  m,
  question,
  active,
  onCite,
}: {
  m: AssistantMsg;
  question?: string;
  active: number | null;
  onCite: (n: number) => void;
}) {
  const [copied, setCopied] = useState(false);
  const sources = m.sources ?? [];
  const rewritten = m.query && question && m.query.trim() !== question.trim();
  const refused = m.status === "done" && isRefusal(m.content);

  return (
    <div className="flex gap-3" aria-live={m.status === "done" ? undefined : "polite"}>
      <div className="mt-1 flex h-7 w-7 shrink-0 items-center justify-center rounded-md bg-emerald-700 text-[11px] font-semibold text-white">
        PA
      </div>
      <div className="min-w-0 flex-1">
        {rewritten && (
          <div className="mb-2 flex items-center gap-1.5 text-xs text-slate-500">
            <svg viewBox="0 0 20 20" fill="currentColor" className="h-3.5 w-3.5" aria-hidden>
              <path fillRule="evenodd" d="M9 3.5a5.5 5.5 0 1 0 3.47 9.77l3.38 3.38a.75.75 0 1 0 1.06-1.06l-3.38-3.38A5.5 5.5 0 0 0 9 3.5ZM5 9a4 4 0 1 1 8 0 4 4 0 0 1-8 0Z" clipRule="evenodd" />
            </svg>
            Gesucht nach: „{m.query}“
          </div>
        )}

        {m.status === "searching" && <Status text="Durchsuche Datenblätter …" />}
        {m.status === "writing" && !m.content && <Status text={`${sources.length} Textstellen gefunden, formuliere Antwort …`} />}

        {m.status === "error" && (
          <div className="rounded-md border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-800">
            Die Antwort konnte nicht erstellt werden: {m.error}
          </div>
        )}

        {refused ? (
          <div className="rounded-md border-l-4 border-amber-500 bg-amber-50 px-4 py-3">
            <p className="text-[15px] font-medium text-amber-900">Das steht nicht in den Unterlagen.</p>
            <p className="mt-1 text-[13px] leading-5 text-amber-800">
              In den Datenblättern gibt es dazu keine Angabe. Der Assistent rät nicht, sondern antwortet nur mit
              belegten Inhalten.
            </p>
          </div>
        ) : (
          m.content && (
            <>
              <AnswerText text={m.content} validSources={sources.map((s) => s.n)} active={active} onCite={onCite} />
              {m.status === "writing" && (
                <span className="ml-0.5 inline-block h-4 w-1.5 translate-y-0.5 bg-emerald-700 motion-safe:animate-pulse" aria-hidden />
              )}
            </>
          )
        )}

        {m.status === "done" && !refused && (
          <>
            <SourceList sources={sources} cited={cited(m.content)} active={active} />
            <button
              type="button"
              onClick={() => {
                navigator.clipboard.writeText(m.content);
                setCopied(true);
                setTimeout(() => setCopied(false), 1500);
              }}
              className="mt-3 text-xs text-slate-400 hover:text-slate-700"
            >
              {copied ? "Kopiert" : "Antwort kopieren"}
            </button>
          </>
        )}
      </div>
    </div>
  );
}

function Status({ text }: { text: string }) {
  return (
    <div className="flex items-center gap-2 text-sm text-slate-500">
      <span className="flex gap-1" aria-hidden>
        {[0, 150, 300].map((d) => (
          <span
            key={d}
            className="h-1.5 w-1.5 rounded-full bg-emerald-600 motion-safe:animate-bounce"
            style={{ animationDelay: `${d}ms` }}
          />
        ))}
      </span>
      {text}
    </div>
  );
}
