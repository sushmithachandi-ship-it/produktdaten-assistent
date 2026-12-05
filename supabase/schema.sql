-- Produktdaten-Assistent: database schema.
-- Run once in the Supabase SQL editor (or: supabase db query --linked -f supabase/schema.sql).

create extension if not exists vector with schema extensions;

-- One row per uploaded datasheet, with the AI extraction waiting for review
create table if not exists public.documents (
  id uuid primary key default gen_random_uuid(),
  filename text not null,
  storage_path text not null unique,
  page_count int not null,
  extraction jsonb not null,            -- {field: {value, page, quote}}
  issues jsonb not null default '[]',   -- validation results
  status text not null default 'in_pruefung' check (status in ('in_pruefung', 'freigegeben', 'abgelehnt')),
  created_at timestamptz not null default now()
);

-- Text pieces of each datasheet with their embedding, for the Q&A search
create table if not exists public.chunks (
  id bigint generated always as identity primary key,
  document_id uuid not null references public.documents(id) on delete cascade,
  page int not null,
  content text not null,
  embedding extensions.vector(1536) not null
);
create index if not exists chunks_document_id_idx on public.chunks (document_id);
create index if not exists chunks_embedding_idx on public.chunks
  using hnsw (embedding extensions.vector_cosine_ops);

-- Approved product data (only written after a person clicks "Freigeben")
create table if not exists public.products (
  id uuid primary key default gen_random_uuid(),
  document_id uuid not null unique references public.documents(id) on delete cascade,
  attributes jsonb not null,            -- {field: value}
  approved_at timestamptz not null default now()
);

-- Results of evaluation runs
create table if not exists public.eval_runs (
  id uuid primary key default gen_random_uuid(),
  created_at timestamptz not null default now(),
  model text not null,
  summary jsonb not null,               -- scores
  results jsonb not null                -- per test case
);

-- Only the server (secret key) talks to the database. RLS on + no policies = the public
-- (publishable) key can read or write nothing.
alter table public.documents enable row level security;
alter table public.chunks enable row level security;
alter table public.products enable row level security;
alter table public.eval_runs enable row level security;

grant select, insert, update, delete on public.documents, public.chunks, public.products, public.eval_runs to service_role;

-- Vector search: the closest chunks to a question (cosine similarity, 1 = identical meaning)
create or replace function public.match_chunks(
  query_embedding extensions.vector(1536),
  match_count int default 6
)
returns table (document_id uuid, filename text, page int, content text, similarity float)
language sql
stable
set search_path = public, extensions
as $$
  select c.document_id, d.filename, c.page, c.content,
         1 - (c.embedding <=> query_embedding) as similarity
  from chunks c
  join documents d on d.id = c.document_id
  order by c.embedding <=> query_embedding
  limit match_count;
$$;

revoke execute on function public.match_chunks(extensions.vector, int) from public, anon, authenticated;
grant execute on function public.match_chunks(extensions.vector, int) to service_role;

-- Private storage bucket for the PDFs
insert into storage.buckets (id, name, public)
values ('datasheets', 'datasheets', false)
on conflict (id) do nothing;
