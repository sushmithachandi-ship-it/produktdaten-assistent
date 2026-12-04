// Deterministic checks that run after the AI. The AI suggests, these rules check,
// and a person decides. No AI is involved here, so the results are reproducible.

import { FIELDS, type Extraction, type FieldDef, type Values } from "./fields";

export type Issue = {
  field: string;
  level: "error" | "warning"; // errors block approval, warnings only need a look
  rule: "format" | "quelle" | "dokument"; // which check produced it
  code: string; // message key, so the UI can show it in German or English (see i18n.ts)
  params?: Record<string, string>;
  message: string; // German text (stored, used in logs)
};

const isEmpty = (v: string | null | undefined) => v == null || v.trim() === "";

/** "12,5" -> 12.5 ; returns NaN if it is not a plain number */
export function parseNumber(v: string): number {
  const cleaned = v.trim().replace(/\s/g, "").replace(",", ".");
  return /^-?\d+(\.\d+)?$/.test(cleaned) ? Number(cleaned) : NaN;
}

/** EAN-8 / EAN-13 / GTIN-14 check digit */
export function isValidEan(v: string): boolean {
  const digits = v.replace(/\s/g, "");
  if (!/^(\d{8}|\d{13}|\d{14})$/.test(digits)) return false;
  const nums = digits.split("").map(Number);
  const check = nums.pop()!;
  const sum = nums
    .reverse()
    .reduce((acc, n, i) => acc + n * (i % 2 === 0 ? 3 : 1), 0);
  return (10 - (sum % 10)) % 10 === check;
}

/** Euroclass per EN 13501-1, e.g. A1, A2-s1,d0, B-s1,d0, E, A1fl */
export function isValidEuroclass(v: string): boolean {
  return /^(A1|A2|B|C|D|E|F)(fl)?(\s*-\s*s[1-3])?(\s*,\s*d[0-2])?$/i.test(v.trim());
}

function checkField(field: FieldDef, value: string | null): Issue[] {
  if (isEmpty(value)) {
    return field.required
      ? [{ field: field.key, level: "error", rule: "format", code: "required", message: "Pflichtfeld fehlt" }]
      : [];
  }
  const v = value!.trim();

  switch (field.type) {
    case "number": {
      const n = parseNumber(v);
      if (Number.isNaN(n)) {
        return [{ field: field.key, level: "error", rule: "format", code: "not_number", params: { unit: field.unit ?? "" }, message: `Keine Zahl in ${field.unit}` }];
      }
      if ((field.min !== undefined && n < field.min) || (field.max !== undefined && n > field.max)) {
        return [
          {
            field: field.key,
            level: "warning",
            rule: "format",
            code: "out_of_range",
            params: { min: String(field.min), max: String(field.max), unit: field.unit ?? "" },
            message: `Unplausibler Wert (erwartet ${field.min}–${field.max} ${field.unit}). Einheit prüfen?`,
          },
        ];
      }
      return [];
    }
    case "ean":
      return isValidEan(v)
        ? []
        : [{ field: field.key, level: "error", rule: "format", code: "bad_ean", message: "Ungültige EAN (Prüfziffer/Länge)" }];
    case "euroclass":
      return isValidEuroclass(v)
        ? []
        : [{ field: field.key, level: "error", rule: "format", code: "bad_euroclass", message: "Keine gültige Euroklasse (EN 13501-1)" }];
    case "yesno":
      return ["ja", "nein"].includes(v.toLowerCase())
        ? []
        : [{ field: field.key, level: "error", rule: "format", code: "bad_yesno", message: "Nur 'ja' oder 'nein' erlaubt" }];
    default:
      return [];
  }
}

/** Format rules: required fields, numbers, ranges, EAN, Euroclass. */
export function validateValues(values: Values): Issue[] {
  return FIELDS.flatMap((f) => checkField(f, values[f.key] ?? null));
}

// Lowercase and drop whitespace, so "12,5 mm" matches "12,5mm" across line breaks.
const normalize = (s: string) => s.toLowerCase().replace(/\s+/g, "");

/**
 * Source check: every value the AI found must point to a page, and the quote it gives
 * must really appear on that page. This catches made-up values ("hallucinations").
 */
export function checkSources(extraction: Extraction, pages: string[]): Issue[] {
  const issues: Issue[] = [];
  for (const f of FIELDS) {
    const item = extraction[f.key];
    if (!item || isEmpty(item.value)) continue;

    if (!item.page || !item.quote) {
      issues.push({ field: f.key, level: "warning", rule: "quelle", code: "no_source", message: "Keine Quelle angegeben" });
      continue;
    }
    const pageText = pages[item.page - 1];
    if (pageText === undefined || !normalize(pageText).includes(normalize(item.quote))) {
      issues.push({
        field: f.key,
        level: "warning",
        rule: "quelle",
        code: "quote_not_found",
        params: { page: String(item.page) },
        message: `Zitat nicht auf Seite ${item.page} gefunden – bitte prüfen`,
      });
    }
  }
  return issues;
}

export const hasErrors = (issues: Issue[]) => issues.some((i) => i.level === "error");
