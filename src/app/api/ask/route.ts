// POST /api/ask  { question }  ->  { answer, sources, cited }
import { answerQuestion } from "@/lib/rag";

export const maxDuration = 60;

export async function POST(request: Request) {
  const { question } = (await request.json()) as { question?: string };
  if (!question?.trim()) {
    return Response.json({ error: "Bitte eine Frage eingeben." }, { status: 400 });
  }
  try {
    return Response.json(await answerQuestion(question.trim().slice(0, 1000)));
  } catch (e) {
    console.error(e);
    return Response.json({ error: (e as Error).message }, { status: 500 });
  }
}
