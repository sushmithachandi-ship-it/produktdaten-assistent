// Prüfen & Freigeben: one datasheet, its extracted values and the approval form
import Link from "next/link";
import { notFound } from "next/navigation";
import ReviewForm from "@/components/ReviewForm";
import { PageTitle, StatusBadge } from "@/components/ui";
import type { Extraction, Values } from "@/lib/fields";
import { BUCKET, db } from "@/lib/supabase";
import type { Issue } from "@/lib/validation";

export const dynamic = "force-dynamic";

export default async function DocumentPage(props: PageProps<"/dokumente/[id]">) {
  const { id } = await props.params;

  const { data: doc } = await db().from("documents").select("*").eq("id", id).maybeSingle();
  if (!doc) notFound();

  const { data: product } = await db()
    .from("products")
    .select("attributes")
    .eq("document_id", id)
    .maybeSingle();

  // Temporary link to the private PDF (valid 1 hour)
  const { data: signed } = await db().storage.from(BUCKET).createSignedUrl(doc.storage_path, 3600);

  return (
    <>
      <Link href="/" className="text-sm text-slate-500 hover:underline">
        ← Datenblätter
      </Link>
      <div className="mt-2 flex items-center gap-3">
        <PageTitle title={doc.filename} />
        <div className="mb-6">
          <StatusBadge status={doc.status} />
        </div>
      </div>
      {signed?.signedUrl && (
        <a href={signed.signedUrl} target="_blank" className="text-sm text-emerald-700 hover:underline">
          PDF öffnen ({doc.page_count} Seiten)
        </a>
      )}

      {(doc.issues as Issue[])
        .filter((i) => i.rule === "dokument")
        .map((i) => (
          <p key={i.message} className="mt-3 rounded bg-amber-50 px-3 py-2 text-sm text-amber-800">
            {i.message}
          </p>
        ))}

      <ReviewForm
        documentId={doc.id}
        extraction={doc.extraction as Extraction}
        storedIssues={doc.issues as Issue[]}
        approvedValues={(product?.attributes as Values) ?? null}
        pdfUrl={signed?.signedUrl ?? null}
      />
    </>
  );
}
