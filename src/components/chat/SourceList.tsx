// The datasheet passages behind an answer. Cited ones are shown, the rest can be expanded.
import Link from "next/link";
import { useEffect, useRef, useState } from "react";

export type Source = {
  n: number;
  document_id: string;
  filename: string;
  page: number;
  content: string;
  similarity: number;
};

// The stored chunk starts with "Produkt: …" (added for search); don't show that line twice.
const snippet = (content: string) => content.replace(/^Produkt:.*\n/, "").replace(/\s+/g, " ").trim();
const productOf = (content: string) => content.match(/^Produkt: (.*)$/m)?.[1];

function SourceCard({ s, active }: { s: Source; active: boolean }) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (active) ref.current?.scrollIntoView({ behavior: "smooth", block: "nearest" });
  }, [active]);

  return (
    <div
      ref={ref}
      className={`rounded-md border bg-white px-3 py-2.5 transition-colors ${
        active ? "border-emerald-600 ring-2 ring-emerald-600/15" : "border-slate-200"
      }`}
    >
      <div className="flex items-baseline gap-2 text-xs">
        <span
          className={`inline-flex h-5 min-w-5 items-center justify-center rounded px-1 font-semibold tabular-nums ${
            active ? "bg-emerald-700 text-white" : "bg-slate-100 text-slate-700"
          }`}
        >
          {s.n}
        </span>
        <span className="truncate font-medium text-slate-800">{productOf(s.content) ?? s.filename}</span>
        <span className="shrink-0 text-slate-500">Seite {s.page}</span>
        <Link
          href={`/dokumente/${s.document_id}`}
          className="ml-auto shrink-0 text-emerald-700 hover:underline"
        >
          Datenblatt
        </Link>
      </div>
      <p className={`mt-1.5 text-[13px] leading-5 text-slate-600 ${active ? "" : "line-clamp-2"}`}>
        {snippet(s.content)}
      </p>
    </div>
  );
}

export default function SourceList({
  sources,
  cited,
  active,
}: {
  sources: Source[];
  cited: number[];
  active: number | null;
}) {
  const [showAll, setShowAll] = useState(false);
  const primary = sources.filter((s) => cited.includes(s.n));
  const rest = sources.filter((s) => !cited.includes(s.n));
  // collapsed: only the cited passages (plus a clicked one, if it isn't cited)
  const visible = showAll ? sources : [...primary, ...rest.filter((s) => s.n === active)];

  if (sources.length === 0) return null;
  return (
    <div className="mt-4">
      {primary.length > 0 && (
        <div className="mb-2 text-xs font-medium text-slate-500">
          Belegt durch {primary.length} {primary.length === 1 ? "Textstelle" : "Textstellen"}
        </div>
      )}
      <div className="flex flex-col gap-2">
        {visible.map((s) => (
          <SourceCard key={s.n} s={s} active={active === s.n} />
        ))}
      </div>
      {rest.length > 0 && (
        <button
          type="button"
          onClick={() => setShowAll(!showAll)}
          className="mt-2 text-xs text-slate-500 hover:text-slate-800"
        >
          {showAll ? "Weniger anzeigen" : `${rest.length} weitere gefundene ${rest.length === 1 ? "Textstelle" : "Textstellen"} anzeigen`}
        </button>
      )}
    </div>
  );
}
