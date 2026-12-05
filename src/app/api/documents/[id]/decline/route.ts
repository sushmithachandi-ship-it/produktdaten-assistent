// POST /api/documents/:id/decline  – a person rejects the extracted values; the datasheet goes back into review
import { db } from "@/lib/supabase";

export async function POST(_request: Request, ctx: RouteContext<"/api/documents/[id]/decline">) {
  const { id } = await ctx.params;

  // a declined datasheet is no longer product data
  const { error } = await db().from("products").delete().eq("document_id", id);
  if (error) return Response.json({ error: error.message }, { status: 500 });

  const { data, error: updateError } = await db()
    .from("documents")
    .update({ status: "abgelehnt" })
    .eq("id", id)
    .select("id");
  if (updateError) return Response.json({ error: updateError.message }, { status: 500 });
  if (!data?.length) return Response.json({ error: "Nicht gefunden." }, { status: 404 });
  return Response.json({ ok: true });
}
