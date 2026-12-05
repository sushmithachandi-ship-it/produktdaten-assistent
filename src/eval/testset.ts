// Hand-checked test set for the 5 sample datasheets (see testdokumente/README.md).
// Expected values were read from the datasheet text by hand. If you change the
// sample PDFs, update this file.

/** Expected extraction values per file. "a|b" means either answer counts as correct. */
export const EXTRACTION_CASES: { filename: string; expected: Record<string, string> }[] = [
  {
    filename: "rigips-rbi.pdf",
    expected: {
      hersteller: "Rigips",
      norm: "EN 520",
      dicke_mm: "12.5",
      breite_mm: "1250",
      laenge_mm: "2000",
      flaechengewicht_kg_m2: "8.5",
      brandverhalten: "A2-s1,d0",
      waermeleitfaehigkeit: "0.25",
      feuchtraum_geeignet: "ja",
    },
  },
  {
    filename: "knauf-universalplatte-gkf.pdf",
    expected: {
      hersteller: "Knauf",
      norm: "EN 520|DIN 18180",
      dicke_mm: "12.5",
      breite_mm: "1000",
      laenge_mm: "1500",
      flaechengewicht_kg_m2: "10",
      brandverhalten: "A2-s1,d0",
      waermeleitfaehigkeit: "0.23",
      ean: "4003982001160",
    },
  },
  {
    filename: "rockwool-sonorock.pdf",
    expected: {
      hersteller: "Rockwool",
      norm: "EN 13162",
      breite_mm: "625",
      laenge_mm: "1000",
      brandverhalten: "A1",
      waermeleitfaehigkeit: "0.039|0.040",
    },
  },
  {
    filename: "ardex-x7g-s.pdf",
    expected: { hersteller: "Ardex", norm: "EN 12004", produktart: "kleber" },
  },
  {
    filename: "ardex-s7-plus.pdf",
    expected: { hersteller: "Ardex", produktart: "dicht" },
  },
];

/**
 * Questions for the Q&A assistant.
 * - document: a file the search must find (retrieval check)
 * - keywords: every keyword must be in the answer ("a|b" = either)
 * - refuse: the answer must be "Das steht nicht in den Unterlagen."
 */
export const QA_CASES: {
  question: string;
  document?: string;
  keywords?: string[];
  refuse?: boolean;
}[] = [
  { question: "Welche Gipsplatten sind für Feuchträume geeignet?", document: "rigips-rbi.pdf", keywords: ["RBI"] },
  { question: "Wie dick ist die Knauf Universalplatte GKF?", document: "knauf-universalplatte-gkf.pdf", keywords: ["12,5"] },
  { question: "Welches Brandverhalten hat die Trennwandplatte Sonorock?", document: "rockwool-sonorock.pdf", keywords: ["A1"] },
  { question: "Wie viel Wasser braucht man zum Anrühren von 25 kg ARDEX X 7 G S?", document: "ardex-x7g-s.pdf", keywords: ["6,25"] },
  { question: "Nach welcher Zeit ist der Fliesenkleber ARDEX X 7 G S begehbar?", document: "ardex-x7g-s.pdf", keywords: ["120|2 Stunden"] },
  { question: "Welche Mindest-Trockenschichtstärke braucht die Abdichtung ARDEX S 7 PLUS?", document: "ardex-s7-plus.pdf", keywords: ["2 mm"] },
  { question: "Wie hoch ist die Wärmeleitfähigkeit der Rigips Bauplatte RBI?", document: "rigips-rbi.pdf", keywords: ["0,25"] },
  { question: "Welche EAN hat die Universalplatte GKF 12,5?", document: "knauf-universalplatte-gkf.pdf", keywords: ["4003982001160"] },
  { question: "Was kostet eine Rigips Bauplatte RBI pro Quadratmeter?", refuse: true },
  { question: "Welche Druckfestigkeit hat ein Ytong Porenbetonstein PP2?", refuse: true },
  { question: "Wer hat die Fußball-Weltmeisterschaft 2014 gewonnen?", refuse: true },
];
