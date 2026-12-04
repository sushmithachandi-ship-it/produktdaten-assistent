// POST /api/documents  – upload a datasheet PDF (multipart form field "file")
import { ingestPdf } from "@/lib/ingest";

export const maxDuration = 120; // seconds; extraction + embeddings take ~10–40 s

const MAX_BYTES = 4 * 1024 * 1024; // Vercel functions accept request bodies up to 4.5 MB

export async function POST(request: Request) {
  const form = await request.formData();
  const file = form.get("file");

  if (!(file instanceof File) || file.type !== "application/pdf") {
    return Response.json({ error: "Bitte eine PDF-Datei hochladen." }, { status: 400 });
  }
  if (file.size > MAX_BYTES) {
    return Response.json({ error: "Die Datei ist größer als 4 MB." }, { status: 413 });
  }

  try {
    const id = await ingestPdf(file.name, new Uint8Array(await file.arrayBuffer()));
    return Response.json({ id });
  } catch (e) {
    console.error(e);
    return Response.json({ error: (e as Error).message }, { status: 500 });
  }
}
