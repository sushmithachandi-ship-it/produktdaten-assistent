// POST /api/documents/:id/approve  – a person has reviewed the values; save them as product data
import { FIELDS, type Values } from "@/lib/fields";
import { db } from "@/lib/supabase";
import { hasErrors, validateValues } from "@/lib/validation";

export async function POST(request: Request, ctx: RouteContext<"/api/documents/[id]/approve">) {
  const { id } = await ctx.params;
  const body = (await request.json()) as { values?: Record<string, unknown> };

  // keep only known fields, as trimmed strings or null
  const values = Object.fromEntries(
    FIELDS.map((f) => {
      const v = body.values?.[f.key];
      return [f.key, typeof v === "string" && v.trim() !== "" ? v.trim() : null];
    }),
  ) as Values;

  // Same rules as after extraction – the server never trusts the browser
  const issues = validateValues(values);
  if (hasErrors(issues)) {
    return Response.json({ error: "Es gibt noch Fehler.", issues }, { status: 422 });
  }

  const { error } = await db()
    .from("products")
    .upsert({ document_id: id, attributes: values, approved_at: new Date().toISOString() }, { onConflict: "document_id" });
  if (error) return Response.json({ error: error.message }, { status: 500 });

  await db().from("documents").update({ status: "freigegeben" }).eq("id", id);
  return Response.json({ ok: true, issues });
}
