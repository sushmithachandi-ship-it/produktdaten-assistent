// RAG = Retrieval-Augmented Generation:
// 1. find the datasheet passages that match the question (vector search in Supabase/pgvector)
// 2. let the model answer ONLY from those passages, with source numbers [1], [2] ...
import "server-only";
import { ai, chatModel, embed } from "./ai";
import { db } from "./supabase";

export const NOT_FOUND = "Das steht nicht in den Unterlagen.";

// Passages less similar than this are treated as unrelated (cosine similarity, 0..1).
const MIN_SIMILARITY = 0.3;
const TOP_K = 6;

export type Source = {
  n: number; // the number used in the answer, e.g. [1]
  document_id: string;
  filename: string;
  page: number;
  content: string;
  similarity: number;
};

export type Answer = { answer: string; sources: Source[]; cited: number[] };

export async function search(question: string): Promise<Source[]> {
  const [queryEmbedding] = await embed([question]);
  const { data, error } = await db().rpc("match_chunks", {
    query_embedding: queryEmbedding,
    match_count: TOP_K,
  });
  if (error) throw new Error(`Suche fehlgeschlagen: ${error.message}`);

  return (data as Omit<Source, "n">[])
    .filter((r) => r.similarity >= MIN_SIMILARITY)
    .map((r, i) => ({ ...r, n: i + 1 }));
}

const SYSTEM_PROMPT = `Du bist ein Assistent für Baustoff-Produktdaten.
Beantworte die Frage NUR mit den nummerierten Quellen unten. Antworte auf Deutsch, kurz und sachlich.
Belege jede Aussage mit der Quellennummer in eckigen Klammern, z.B. [1] oder [2][3].
Wenn die Quellen die Frage nicht beantworten, antworte genau: "${NOT_FOUND}"`;

export async function answerQuestion(question: string): Promise<Answer> {
  const sources = await search(question);

  // Nothing relevant found: refuse without even asking the model, so it can't guess.
  if (sources.length === 0) return { answer: NOT_FOUND, sources: [], cited: [] };

  const context = sources
    .map((s) => `[${s.n}] (${s.filename}, Seite ${s.page})\n${s.content}`)
    .join("\n\n");

  const completion = await ai().chat.completions.create({
    model: chatModel(),
    messages: [
      { role: "system", content: SYSTEM_PROMPT },
      { role: "user", content: `Quellen:\n${context}\n\nFrage: ${question}` },
    ],
  });

  const answer = completion.choices[0]?.message.content?.trim() || NOT_FOUND;
  const cited = [...new Set([...answer.matchAll(/\[(\d+)\]/g)].map((m) => Number(m[1])))];
  return { answer, sources, cited };
}
