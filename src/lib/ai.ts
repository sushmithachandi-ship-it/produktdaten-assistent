// Connection to the models deployed in Azure AI Foundry (Azure OpenAI v1 API).
// Everything AI-related goes through this file, so switching provider means changing only this file.
import "server-only";
import OpenAI from "openai";

function required(name: string): string {
  const v = process.env[name];
  if (!v) throw new Error(`Umgebungsvariable ${name} fehlt (siehe .env.example)`);
  return v;
}

let client: OpenAI | null = null;

export function ai(): OpenAI {
  if (!client) {
    const endpoint = required("AZURE_OPENAI_ENDPOINT").replace(/\/+$/, "");
    const apiKey = required("AZURE_OPENAI_API_KEY");
    client = new OpenAI({
      baseURL: `${endpoint}/openai/v1/`,
      apiKey,
      defaultHeaders: { "api-key": apiKey }, // Azure key header
    });
  }
  return client;
}

export const chatModel = () => required("AZURE_CHAT_DEPLOYMENT");
const embeddingModel = () => required("AZURE_EMBEDDING_DEPLOYMENT");

// Must match vector(1536) in supabase/schema.sql
export const EMBEDDING_DIMENSIONS = 1536;

/** Turns texts into vectors (numbers that capture meaning) for semantic search. */
export async function embed(texts: string[]): Promise<number[][]> {
  const res = await ai().embeddings.create({
    model: embeddingModel(),
    input: texts,
    dimensions: EMBEDDING_DIMENSIONS,
  });
  return res.data.map((d) => d.embedding);
}
