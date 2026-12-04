// Runs the test set against the live system and scores it.
// Purpose: know that it works (and notice when a prompt or model change makes it worse).
import "server-only";
import { chatModel } from "@/lib/ai";
import type { Extraction } from "@/lib/fields";
import { answerQuestion } from "@/lib/rag";
import { db } from "@/lib/supabase";
import { parseNumber } from "@/lib/validation";
import { EXTRACTION_CASES, QA_CASES } from "./testset";

// "12,5 mm" -> "12.5mm" ; makes comparisons ignore case, spaces and decimal comma
const norm = (s: string) => s.toLowerCase().replace(/\s+/g, "").replace(/,/g, ".");

/** Extracted value vs expected ("a|b" = either): numbers must be equal, text must contain it. */
export function valueMatches(actual: string | null, expected: string): boolean {
  if (actual == null) return false;
  return expected.split("|").some((alt) => {
    const n = parseNumber(alt);
    if (!Number.isNaN(n)) return parseNumber(actual) === n;
    return norm(actual).includes(norm(alt));
  });
}

/** Does the answer text contain the keyword ("a|b" = either)? */
export function containsKeyword(text: string, keyword: string): boolean {
  return keyword.split("|").some((alt) => norm(text).includes(norm(alt)));
}

// A refusal is the fixed sentence on its own, not a side note inside a real answer.
export const isRefusal = (answer: string) => norm(answer).startsWith(norm("Das steht nicht in den Unterlagen"));

export type ExtractionResult = {
  filename: string;
  field: string;
  expected: string;
  actual: string | null;
  ok: boolean;
};
export type QaResult = {
  question: string;
  answer: string;
  retrievalOk: boolean | null; // null = not checked for this case
  answerOk: boolean;
  sources: string[];
};
export type EvalSummary = {
  extraction: { correct: number; total: number };
  retrieval: { correct: number; total: number };
  answers: { correct: number; total: number };
  missingFiles: string[];
};

export async function runEval() {
  // 1. Extraction: compare the AI's raw extraction (before human review) with the expected values
  const { data: docs, error } = await db()
    .from("documents")
    .select("filename, extraction, created_at")
    .order("created_at", { ascending: false });
  if (error) throw new Error(error.message);

  const extraction: ExtractionResult[] = [];
  const missingFiles: string[] = [];
  for (const c of EXTRACTION_CASES) {
    const doc = docs.find((d) => d.filename === c.filename); // newest upload of that file
    if (!doc) {
      missingFiles.push(c.filename);
      continue;
    }
    const ex = doc.extraction as Extraction;
    for (const [field, expected] of Object.entries(c.expected)) {
      const actual = ex[field]?.value ?? null;
      extraction.push({ filename: c.filename, field, expected, actual, ok: valueMatches(actual, expected) });
    }
  }

  // 2. Q&A: retrieval (did search find the right datasheet?) and answer (right facts / refusal?)
  const qa: QaResult[] = [];
  for (const c of QA_CASES) {
    const res = await answerQuestion(c.question);
    const files = [...new Set(res.sources.map((s) => s.filename))];
    const refused = isRefusal(res.answer);
    const answerOk = c.refuse
      ? refused
      : !refused && (c.keywords ?? []).every((k) => containsKeyword(res.answer, k));
    qa.push({
      question: c.question,
      answer: res.answer,
      retrievalOk: c.document ? files.includes(c.document) : null,
      answerOk,
      sources: files,
    });
  }

  const count = (xs: boolean[]) => ({ correct: xs.filter(Boolean).length, total: xs.length });
  const summary: EvalSummary = {
    extraction: count(extraction.map((r) => r.ok)),
    retrieval: count(qa.filter((r) => r.retrievalOk !== null).map((r) => r.retrievalOk!)),
    answers: count(qa.map((r) => r.answerOk)),
    missingFiles,
  };

  const { data: run, error: saveError } = await db()
    .from("eval_runs")
    .insert({ model: chatModel(), summary, results: { extraction, qa } })
    .select("id, created_at")
    .single();
  if (saveError) throw new Error(saveError.message);

  return { ...run, summary, results: { extraction, qa } };
}
