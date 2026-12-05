# Produktdaten-Assistent (Prototyp)

A weekend prototype that turns supplier datasheets (PDF) into checked, structured product data, and answers questions about them with sources.

**Flow:** sign in → upload a PDF → the AI extracts attributes (each with page and quote) → rules check the values → a person corrects and approves → the data is saved. A separate assistant answers questions about all the datasheets, cites document and page, and says *"Das steht nicht in den Unterlagen"* instead of guessing. An evaluation page scores the system against a hand-checked test set.

**Stack:** Next.js (TypeScript) on Vercel · Supabase (Postgres + pgvector + Storage) · Azure AI Foundry (Azure OpenAI chat and embedding models)

## How it works

```
PDF ──► text per page (unpdf) ──┬──► AI extraction (structured output, JSON schema)
                                │        └─► rules: required fields, units/ranges, EAN check digit,
                                │            Euroclass, "is the quote really on that page?"
                                │                 └─► person reviews ──► products table
                                │
                                └──► chunks (per page) ──► embeddings ──► pgvector
                                                                            │
Question ──► embedding ──► vector search (top 6, similarity ≥ 0.3) ─────────┘
         ──► AI answers ONLY from these passages, cites [1][2] ──► answer + sources
```

## Where things are

| File | What it does |
|---|---|
| `src/lib/fields.ts` | **The attribute list.** One place that drives the AI schema, the rules and the UI |
| `src/lib/extraction.ts` | Prompt + structured output: PDF text → `{value, page, quote}` for each field |
| `src/lib/validation.ts` | Deterministic rules, with unit tests in `validation.test.ts` |
| `src/lib/pdf.ts` | PDF → text per page, splitting pages into chunks |
| `src/lib/ingest.ts` | The upload pipeline: store → extract → check → chunk → embed → save |
| `src/lib/rag.ts` | Vector search and the answer with sources (RAG) |
| `src/lib/ai.ts` | Azure connection (the only file that knows the AI provider) |
| `src/eval/testset.ts`, `run.ts` | Test set (5 datasheets, 11 questions) and how it is scored |
| `supabase/schema.sql` | Tables, vector index, search function, storage bucket |
| `src/app/...` | Pages (Datenblätter with upload and approved products, Prüfen with PDF viewer, Assistent, Evaluierung, Login) and the API routes |
| `src/proxy.ts`, `src/lib/auth.ts` | Login with Supabase Auth: every page and API needs a signed-in user |
| `src/lib/i18n.ts` | All UI texts in German and English (switch in the user menu) |
| `src/app/actions.ts` | Sign in/out, language, profile (server actions) |

## Setup

1. **Azure AI Foundry:** deploy a chat model that supports structured outputs (e.g. `gpt-4.1-mini`, `gpt-4o`) and `text-embedding-3-small`.
2. **Supabase:** create a project, then run `supabase/schema.sql` in the SQL editor.
3. **Env:** `cp .env.example .env.local` and fill in the values.
4. **Run:** `npm install && npm run dev` → http://localhost:3000
5. **Demo data:** download the PDFs listed in `testdokumente/README.md` and upload them on the start page.
6. **Users:** create accounts in Supabase (Authentication → Users → Add user) and turn off public sign-ups.
7. **Deploy:** import the GitHub repo in Vercel and add the same env vars.

Checks: `npm test` (rules + chunking), `npm run typecheck`, `npm run lint`. GitHub Actions runs all of them on every push.

## Prototype limits (on purpose)

- Text PDFs only: scanned pages are detected and flagged, but there is no OCR.
- Uploads are limited to 4 MB because of Vercel's request size limit. Larger files would be uploaded straight to Storage instead.
- Vector search only. Hybrid search (vector + keyword) and a reranker would be the next step for larger collections.
- A single fixed attribute schema. In production it would come from the PIM's attribute model for each product class.

## Next steps toward a production platform

- **Backend in Python or Java:** the same pipeline as a LangGraph graph, or Spring AI, with the Next.js app as the UI only.
- **MCP:** expose `search_datasheets`, `get_product` and `extract_datasheet` as MCP tools, so any assistant or agent can use them.
- **Evaluation in CI:** run the test set on every prompt or model change and block the merge when scores drop.
- **Models:** switch models per task (cloud or local) behind `src/lib/ai.ts`, with token and cost tracking for every call.
