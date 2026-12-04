import { describe, expect, it } from "vitest";
import { FIELDS, type Extraction, type Values } from "./fields";
import {
  checkSources,
  hasErrors,
  isValidEan,
  isValidEuroclass,
  parseNumber,
  validateValues,
} from "./validation";

const emptyValues = (): Values =>
  Object.fromEntries(FIELDS.map((f) => [f.key, null])) as Values;

const goodValues = (): Values => ({
  ...emptyValues(),
  produktname: "Feuchtraumplatte GKBI",
  hersteller: "Beispiel GmbH",
  produktart: "Gipsplatte",
  dicke_mm: "12,5",
  brandverhalten: "A2-s1,d0",
  ean: "4006381333931",
  feuchtraum_geeignet: "ja",
});

describe("helpers", () => {
  it("parses German decimal numbers", () => {
    expect(parseNumber("12,5")).toBe(12.5);
    expect(parseNumber("12.5")).toBe(12.5);
    expect(parseNumber("12,5 mm")).toBeNaN();
  });

  it("checks the EAN check digit", () => {
    expect(isValidEan("4006381333931")).toBe(true);
    expect(isValidEan("4006381333932")).toBe(false);
    expect(isValidEan("12345")).toBe(false);
  });

  it("accepts Euroclasses", () => {
    for (const ok of ["A1", "A2-s1,d0", "B-s1, d0", "E", "A1fl"]) {
      expect(isValidEuroclass(ok)).toBe(true);
    }
    expect(isValidEuroclass("B1")).toBe(false); // old German DIN 4102 class, not Euroclass
  });
});

describe("validateValues", () => {
  it("passes a complete, correct product", () => {
    expect(validateValues(goodValues())).toEqual([]);
  });

  it("flags missing required fields as errors", () => {
    const issues = validateValues({ ...goodValues(), hersteller: null });
    expect(issues).toEqual([
      { field: "hersteller", level: "error", rule: "format", code: "required", message: "Pflichtfeld fehlt" },
    ]);
    expect(hasErrors(issues)).toBe(true);
  });

  it("warns about implausible numbers (probably wrong unit)", () => {
    const issues = validateValues({ ...goodValues(), dicke_mm: "1250" });
    expect(issues[0]).toMatchObject({ field: "dicke_mm", level: "warning" });
    expect(hasErrors(issues)).toBe(false);
  });
});

describe("checkSources", () => {
  const pages = ["Produktdatenblatt Feuchtraumplatte", "Dicke: 12,5 mm\nBrandverhalten A2-s1,d0"];

  const extraction = (quote: string, page = 2): Extraction => {
    const e = Object.fromEntries(
      FIELDS.map((f) => [f.key, { value: null, page: null, quote: null }]),
    ) as Extraction;
    e.dicke_mm = { value: "12.5", page, quote };
    return e;
  };

  it("accepts a quote that is on the cited page", () => {
    expect(checkSources(extraction("Dicke: 12,5 mm"), pages)).toEqual([]);
  });

  it("warns when the quote is not on the cited page", () => {
    expect(checkSources(extraction("Dicke: 15 mm"), pages)).toHaveLength(1);
    expect(checkSources(extraction("Dicke: 12,5 mm", 1), pages)).toHaveLength(1);
  });
});
