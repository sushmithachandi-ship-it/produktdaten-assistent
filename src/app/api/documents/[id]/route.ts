// DELETE /api/documents/:id  – remove a datasheet with its PDF; chunks and product data go with it (on delete cascade)
import { BUCKET, db } from "@/lib/supabase";

export async function DELETE(_request: Request, ctx: RouteContext<"/api/documents/[id]">) {
  const { id } = await ctx.params;
  const { data: doc } = await db().from("documents").select("storage_path").eq("id", id).maybeSingle();
  if (!doc) return Response.json({ error: "Nicht gefunden." }, { status: 404 });

  const { error } = await db().from("documents").delete().eq("id", id);
  if (error) return Response.json({ error: error.message }, { status: 500 });

  await db().storage.from(BUCKET).remove([doc.storage_path]);
  return Response.json({ ok: true });
}
