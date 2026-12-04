// The product attributes we extract from every datasheet.
// This one list drives everything: the AI schema, the validation rules and the review table.

export type FieldType = "text" | "number" | "euroclass" | "ean" | "yesno";

export type FieldDef = {
  key: string;
  label: string; // German label (also used in the AI prompt)
  labelEn: string;
  type: FieldType;
  required?: boolean;
  unit?: string;
  min?: number; // plausible range for numbers
  max?: number;
  hint?: string; // extra instruction for the AI
};

export const FIELDS: FieldDef[] = [
  { key: "produktname", label: "Produktname", labelEn: "Product name", type: "text", required: true },
  { key: "hersteller", label: "Hersteller", labelEn: "Manufacturer", type: "text", required: true },
  {
    key: "produktart",
    label: "Produktart", labelEn: "Product type",
    type: "text",
    required: true,
    hint: "kurze Kategorie, z.B. Gipsplatte, Dämmplatte, Fliesenkleber",
  },
  { key: "norm", label: "Norm", labelEn: "Standard", type: "text", hint: "z.B. EN 520, EN 13162, EN 12004" },
  { key: "laenge_mm", label: "Länge", labelEn: "Length", type: "number", unit: "mm", min: 10, max: 20000 },
  { key: "breite_mm", label: "Breite", labelEn: "Width", type: "number", unit: "mm", min: 10, max: 5000 },
  { key: "dicke_mm", label: "Dicke", labelEn: "Thickness", type: "number", unit: "mm", min: 0.1, max: 500 },
  {
    key: "flaechengewicht_kg_m2",
    label: "Flächengewicht", labelEn: "Weight per area",
    type: "number",
    unit: "kg/m²",
    min: 0.1,
    max: 200,
  },
  {
    key: "brandverhalten",
    label: "Brandverhalten", labelEn: "Reaction to fire",
    type: "euroclass",
    hint: "Euroklasse nach EN 13501-1, z.B. A1, A2-s1,d0, B-s1,d0",
  },
  {
    key: "waermeleitfaehigkeit",
    label: "Wärmeleitfähigkeit λ", labelEn: "Thermal conductivity λ",
    type: "number",
    unit: "W/(m·K)",
    min: 0.01,
    max: 3,
  },
  {
    key: "feuchtraum_geeignet",
    label: "Für Feuchträume geeignet", labelEn: "Suitable for wet rooms",
    type: "yesno",
    hint: "'ja' nur wenn das Datenblatt es ausdrücklich sagt (z.B. imprägniert, Typ H2, Feuchträume)",
  },
  { key: "ean", label: "EAN / GTIN", labelEn: "EAN / GTIN", type: "ean" },
];

export const fieldLabel = (f: FieldDef, lang: "de" | "en") => (lang === "en" ? f.labelEn : f.label);

export type FieldKey = (typeof FIELDS)[number]["key"];

// What the AI returns for each field: the value plus where it found it.
export type ExtractedField = {
  value: string | null;
  page: number | null;
  quote: string | null;
};
export type Extraction = Record<FieldKey, ExtractedField>;

// Plain values, e.g. after a person has reviewed and corrected them.
export type Values = Record<FieldKey, string | null>;

export function valuesOf(extraction: Extraction): Values {
  return Object.fromEntries(
    FIELDS.map((f) => [f.key, extraction[f.key]?.value ?? null]),
  ) as Values;
}
