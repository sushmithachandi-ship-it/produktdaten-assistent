// POST /api/ask  { question, history }  ->  a stream of JSON lines (NDJSON):
//   {"type":"sources","query":"…","sources":[…]}   first: what was searched and found
//   {"type":"delta","text":"…"}                     then: the answer, piece by piece
//   {"type":"done"}  or  {"type":"error","message":"…"}
import { ai, chatModel } from "@/lib/ai";
import { isLang } from "@/lib/i18n";
import { notFoundText, prepareAnswer, type ChatMessage } from "@/lib/rag";

export const maxDuration = 60;

export async function POST(request: Request) {
  const body = (await request.json()) as { question?: string; history?: ChatMessage[]; lang?: string };
  const lang = isLang(body.lang) ? body.lang : "de";
  const question = body.question?.trim().slice(0, 1000);
  if (!question) return Response.json({ error: "Bitte eine Frage eingeben." }, { status: 400 });

  // only accept well-formed history from the browser
  const history = (body.history ?? [])
    .filter((m) => (m.role === "user" || m.role === "assistant") && typeof m.content === "string")
    .map((m) => ({ role: m.role, content: m.content.slice(0, 4000) }));

  const encoder = new TextEncoder();
  const stream = new ReadableStream({
    async start(controller) {
      const send = (obj: object) => controller.enqueue(encoder.encode(JSON.stringify(obj) + "\n"));
      try {
        const { query, sources, messages } = await prepareAnswer(question, history, lang);
        send({ type: "sources", query, sources });

        if (!messages) {
          send({ type: "delta", text: notFoundText(lang) });
        } else {
          const completion = await ai().chat.completions.create({ model: chatModel(), messages, stream: true });
          for await (const chunk of completion) {
            const text = chunk.choices[0]?.delta?.content;
            if (text) send({ type: "delta", text });
          }
        }
        send({ type: "done" });
      } catch (e) {
        console.error(e);
        send({ type: "error", message: (e as Error).message });
      } finally {
        controller.close();
      }
    },
  });

  return new Response(stream, { headers: { "Content-Type": "application/x-ndjson; charset=utf-8" } });
}
