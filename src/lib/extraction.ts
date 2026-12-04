// Datasheet text -> structured product attributes, using "structured output":
// the model must answer in exactly our JSON schema, so we never parse free text.
import "server-only";
import { z } from "zod";
import { zodResponseFormat } from "openai/helpers/zod";
import { ai, chatModel } from "./ai";
import { FIELDS, type Extraction } from "./fields";

// For every field: value + page + a short verbatim quote as evidence.
const FieldSchema = z.object({
  value: z.string().nullable(),
  page: z.number().int().nullable(),
  quote: z.string().nullable(),
});
const ExtractionSchema = z.object(
  Object.fromEntries(FIELDS.map((f) => [f.key, FieldSchema])),
);

const fieldList = FIELDS.map(
  (f) =>
    `- ${f.key}: ${f.label}${f.unit ? ` (Zahl in ${f.unit}, ohne Einheit)` : ""}${
      f.hint ? ` – ${f.hint}` : ""
    }`,
).join("\n");

const SYSTEM_PROMPT = `Du extrahierst Produktattribute aus technischen Datenblättern für Baustoffe.

Felder:
${fieldList}

Regeln:
- Nutze NUR den Text des Datenblatts. Erfinde nichts. Wenn ein Wert fehlt: value, page und quote = null.
- page = Seitennummer aus der Markierung "=== Seite N ===".
- quote = kurzes wörtliches Zitat (max. 80 Zeichen) aus genau dieser Seite, das den Wert belegt.
- Zahlen ohne Einheit angeben, in der geforderten Einheit (z.B. 1,25 m -> 1250 bei mm). Dezimaltrennzeichen Punkt.
- Wenn mehrere Varianten (z.B. Dicken) genannt werden, nimm die erste/Standardvariante.
- Ja/Nein-Felder: "ja" oder "nein", sonst null.`;

export async function extractAttributes(pages: string[]): Promise<Extraction> {
  const document = pages.map((text, i) => `=== Seite ${i + 1} ===\n${text}`).join("\n\n");

  const completion = await ai().chat.completions.parse({
    model: chatModel(),
    messages: [
      { role: "system", content: SYSTEM_PROMPT },
      { role: "user", content: document },
    ],
    response_format: zodResponseFormat(ExtractionSchema, "produktattribute"),
  });

  const parsed = completion.choices[0]?.message.parsed;
  if (!parsed) throw new Error("Das Modell hat keine gültige Extraktion geliefert");
  return parsed as Extraction;
}
