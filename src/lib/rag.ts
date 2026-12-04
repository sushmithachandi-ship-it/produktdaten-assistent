// RAG = Retrieval-Augmented Generation:
// 1. (follow-up?) rewrite the question so it makes sense on its own
// 2. find the datasheet passages that match it (vector search in Supabase/pgvector)
// 3. let the model answer ONLY from those passages, with source numbers [1], [2] ...
import "server-only";
import type { ChatCompletionMessageParam } from "openai/resources/chat/completions";
import { ai, chatModel, embed } from "./ai";
import type { Lang } from "./i18n";
import { db } from "./supabase";

export const NOT_FOUND = "Das steht nicht in den Unterlagen.";
const NOT_FOUND_EN = "This is not in the documents.";
export const notFoundText = (lang: Lang) => (lang === "en" ? NOT_FOUND_EN : NOT_FOUND);

// Passages less similar than this are treated as unrelated (cosine similarity, 0..1).
const MIN_SIMILARITY = 0.3;
const TOP_K = 6;
const MAX_HISTORY = 8; // messages of earlier conversation we send along

export type Source = {
  n: number; // the number used in the answer, e.g. [1]
  document_id: string;
  filename: string;
  page: number;
  content: string;
  similarity: number;
};

export type ChatMessage = { role: "user" | "assistant"; content: string };

export type Answer = { answer: string; query: string; sources: Source[]; cited: number[] };

export async function search(query: string): Promise<Source[]> {
  const [queryEmbedding] = await embed([query]);
  const { data, error } = await db().rpc("match_chunks", {
    query_embedding: queryEmbedding,
    match_count: TOP_K,
  });
  if (error) throw new Error(`Suche fehlgeschlagen: ${error.message}`);

  return (data as Omit<Source, "n">[])
    .filter((r) => r.similarity >= MIN_SIMILARITY)
    .map((r, i) => ({ ...r, n: i + 1 }));
}

/**
 * Follow-up questions like "Und wie dick ist die?" can't be searched as they are.
 * The model rewrites them into a standalone German question using the conversation so far.
 */
export async function standaloneQuestion(question: string, history: ChatMessage[], lang: Lang = "de"): Promise<string> {
  // German question without history: search with it as it is.
  // English questions are rewritten too, because the datasheets are German.
  if (history.length === 0 && lang === "de") return question;

  const conversation = history.map((m) => `${m.role === "user" ? "Nutzer" : "Assistent"}: ${m.content}`).join("\n");
  const completion = await ai().chat.completions.create({
    model: chatModel(),
    messages: [
      {
        role: "system",
        content:
          "Formuliere die letzte Frage des Nutzers als eigenständige Suchanfrage auf Deutsch, " +
          "die ohne den Gesprächsverlauf verständlich ist (Produktnamen ausschreiben). " +
          "Gib nur die Frage zurück. Ist sie schon eigenständig, gib sie unverändert zurück.",
      },
      { role: "user", content: `Gesprächsverlauf:\n${conversation}\n\nLetzte Frage: ${question}` },
    ],
  });
  return completion.choices[0]?.message.content?.trim() || question;
}

const systemPrompt = (lang: Lang) => `Du bist ein Assistent für Baustoff-Produktdaten.
Beantworte die Frage NUR mit den nummerierten Quellen der letzten Nachricht. Antworte auf ${lang === "en" ? "Englisch" : "Deutsch"}, kurz und sachlich.
Belege jede Aussage mit der Quellennummer in eckigen Klammern direkt nach der Aussage, z.B. [1] oder [2][3].
Bei Aufzählungen nutze eine Liste mit "- ". Nutze **fett** nur für Produktnamen.
Nenne nur Produkte, auf die die Quellen die Frage beantworten. Erwähne keine Produkte, zu denen die Quellen nichts dazu sagen.
Wenn die Quellen die Frage nicht beantworten, antworte genau: "${notFoundText(lang)}"`;

/** Steps 1+2, and the messages for step 3. `messages` is null when nothing relevant was found. */
export async function prepareAnswer(question: string, history: ChatMessage[] = [], lang: Lang = "de") {
  const recent = history.slice(-MAX_HISTORY);
  const query = await standaloneQuestion(question, recent, lang);
  const sources = await search(query);
  if (sources.length === 0) return { query, sources, messages: null };

  const context = sources
    .map((s) => `[${s.n}] (${s.filename}, Seite ${s.page})\n${s.content}`)
    .join("\n\n");

  const messages: ChatCompletionMessageParam[] = [
    { role: "system", content: systemPrompt(lang) },
    ...recent, // earlier turns, so the answer fits the conversation
    { role: "user", content: `Quellen:\n${context}\n\nFrage: ${question}` },
  ];
  return { query, sources, messages };
}

export const citedNumbers = (answer: string) =>
  [...new Set([...answer.matchAll(/\[(\d+)\]/g)].map((m) => Number(m[1])))];

/** Complete answer in one go (used by the evaluation). The chat UI streams instead, see /api/ask. */
export async function answerQuestion(question: string, history: ChatMessage[] = []): Promise<Answer> {
  const { query, sources, messages } = await prepareAnswer(question, history);
  // Nothing relevant found: refuse without even asking the model, so it can't guess.
  if (!messages) return { answer: NOT_FOUND, query, sources: [], cited: [] };

  const completion = await ai().chat.completions.create({ model: chatModel(), messages });
  const answer = completion.choices[0]?.message.content?.trim() || NOT_FOUND;
  return { answer, query, sources, cited: citedNumbers(answer) };
}
