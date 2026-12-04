// What happens when a datasheet is uploaded:
// store PDF -> read text per page -> AI extraction -> rule checks -> chunks + embeddings -> save.
import "server-only";
import { embed } from "./ai";
import { extractAttributes } from "./extraction";
import { chunkPages, emptyPages, pdfToPages } from "./pdf";
import { BUCKET, db } from "./supabase";
import { checkSources, validateValues } from "./validation";
import { valuesOf } from "./fields";

export async function ingestPdf(filename: string, data: Uint8Array): Promise<string> {
  const pages = await pdfToPages(data);
  const scanned = emptyPages(pages);
  if (scanned.length === pages.length) {
    throw new Error("Das PDF enthält keinen lesbaren Text (vermutlich ein Scan). OCR ist im Prototyp nicht enthalten.");
  }

  // 1. Store the original PDF (private bucket)
  const storagePath = `${crypto.randomUUID()}.pdf`;
  const upload = await db().storage.from(BUCKET).upload(storagePath, data, {
    contentType: "application/pdf",
  });
  if (upload.error) throw new Error(`Speichern fehlgeschlagen: ${upload.error.message}`);

  try {
    // 2. AI extraction + deterministic checks
    const extraction = await extractAttributes(pages);
    const issues = [...validateValues(valuesOf(extraction)), ...checkSources(extraction, pages)];
    if (scanned.length) {
      issues.push({
        field: "dokument",
        level: "warning",
        rule: "dokument",
        code: "scanned_pages",
        params: { pages: scanned.join(", ") },
        message: `Seite(n) ${scanned.join(", ")} ohne Text (Scan?) – dort wurde nichts gelesen`,
      });
    }

    const { data: doc, error } = await db()
      .from("documents")
      .insert({
        filename,
        storage_path: storagePath,
        page_count: pages.length,
        extraction,
        issues,
      })
      .select("id")
      .single();
    if (error) throw new Error(`Datenbankfehler: ${error.message}`);

    // 3. Chunks for the Q&A search. Each chunk gets the product name as a prefix,
    //    so a passage like "Dicke 12,5 mm" still knows which product it belongs to.
    const product = [extraction.produktname?.value, extraction.hersteller?.value]
      .filter(Boolean)
      .join(" – ");
    const chunks = chunkPages(pages).map((c) => ({
      ...c,
      content: product ? `Produkt: ${product}\n${c.content}` : c.content,
    }));

    for (let i = 0; i < chunks.length; i += 64) {
      const batch = chunks.slice(i, i + 64);
      const vectors = await embed(batch.map((c) => c.content));
      const { error: chunkError } = await db()
        .from("chunks")
        .insert(
          batch.map((c, j) => ({
            document_id: doc.id,
            page: c.page,
            content: c.content,
            embedding: vectors[j],
          })),
        );
      if (chunkError) throw new Error(`Chunks speichern fehlgeschlagen: ${chunkError.message}`);
    }

    return doc.id as string;
  } catch (e) {
    // Don't leave half-processed data behind
    await db().storage.from(BUCKET).remove([storagePath]);
    await db().from("documents").delete().eq("storage_path", storagePath);
    throw e;
  }
}
