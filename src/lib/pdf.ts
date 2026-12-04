// PDF -> text, one string per page. Keeping pages separate is what lets us show
// "Seite 2" as the source of a value or an answer.
import { extractText } from "unpdf";

export async function pdfToPages(data: Uint8Array): Promise<string[]> {
  // pass a copy: pdf.js may take over ("detach") the buffer it is given
  const { text } = await extractText(new Uint8Array(data), { mergePages: false });
  return text.map((t) => t.replace(/[ \t]+/g, " ").trim());
}

/** Pages with (almost) no text are probably scanned images; we can't read those without OCR. */
export function emptyPages(pages: string[]): number[] {
  return pages.flatMap((t, i) => (t.length < 30 ? [i + 1] : []));
}

export type Chunk = { page: number; content: string };

/**
 * Splits each page into overlapping pieces of about `size` characters.
 * Chunks never cross a page boundary, so every chunk has exactly one page number.
 */
export function chunkPages(pages: string[], size = 900, overlap = 150): Chunk[] {
  const chunks: Chunk[] = [];
  pages.forEach((text, i) => {
    let start = 0;
    while (start < text.length) {
      let end = Math.min(start + size, text.length);
      // try to end at a line break or space, not in the middle of a word
      if (end < text.length) {
        const cut = Math.max(text.lastIndexOf("\n", end), text.lastIndexOf(" ", end));
        if (cut > start + size / 2) end = cut;
      }
      const content = text.slice(start, end).trim();
      if (content.length > 20) chunks.push({ page: i + 1, content });
      if (end >= text.length) break;
      start = end - overlap;
    }
  });
  return chunks;
}
