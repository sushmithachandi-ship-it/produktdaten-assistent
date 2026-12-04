// Prüfen & Freigeben: one datasheet, its extracted values and the approval form
import Link from "next/link";
import { notFound } from "next/navigation";
import ReviewForm from "@/components/ReviewForm";
import { StatusBadge } from "@/components/ui";
import type { Extraction, Values } from "@/lib/fields";
import { issueText } from "@/lib/i18n";
import { getDict } from "@/lib/i18n-server";
import { BUCKET, db } from "@/lib/supabase";
import type { Issue } from "@/lib/validation";

export const dynamic = "force-dynamic";

export default async function DocumentPage(props: PageProps<"/dokumente/[id]">) {
  const { id } = await props.params;
  const { t } = await getDict();

  const { data: doc } = await db().from("documents").select("*").eq("id", id).maybeSingle();
  if (!doc) notFound();

  const { data: product } = await db()
    .from("products")
    .select("attributes")
    .eq("document_id", id)
    .maybeSingle();

  // Temporary link to the private PDF (valid 1 hour)
  const { data: signed } = await db().storage.from(BUCKET).createSignedUrl(doc.storage_path, 3600);
  const extraction = doc.extraction as Extraction;

  return (
    <div className="max-w-6xl">
      <Link href="/datenblaetter" className="text-sm text-slate-500 hover:text-slate-800 hover:underline">
        ← {t.review.back}
      </Link>
      <div className="mt-3 flex flex-wrap items-start justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-slate-900">
            {extraction.produktname?.value ?? doc.filename}
          </h1>
          <div className="mt-1 flex items-center gap-3 text-sm text-slate-500">
            <span>{doc.filename}</span>
            <StatusBadge status={doc.status} />
          </div>
        </div>
        {signed?.signedUrl && (
          <a
            href={signed.signedUrl}
            target="_blank"
            className="rounded-md border border-slate-200 bg-white px-3 py-2 text-sm text-slate-700 hover:bg-slate-50"
          >
            {t.review.openPdf(doc.page_count)}
          </a>
        )}
      </div>

      {(doc.issues as Issue[])
        .filter((i) => i.rule === "dokument")
        .map((i) => (
          <p key={i.message} className="mt-4 rounded-md border-l-4 border-amber-500 bg-amber-50 px-3 py-2 text-sm text-amber-900">
            {issueText(i, t)}
          </p>
        ))}

      <ReviewForm
        documentId={doc.id}
        extraction={extraction}
        storedIssues={doc.issues as Issue[]}
        approvedValues={(product?.attributes as Values) ?? null}
        pdfUrl={signed?.signedUrl ?? null}
      />
    </div>
  );
}
