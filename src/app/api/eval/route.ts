// POST /api/eval  – run the test set (takes ~30–60 s)
import { runEval } from "@/eval/run";

export const maxDuration = 300;

export async function POST() {
  try {
    return Response.json(await runEval());
  } catch (e) {
    console.error(e);
    return Response.json({ error: (e as Error).message }, { status: 500 });
  }
}
