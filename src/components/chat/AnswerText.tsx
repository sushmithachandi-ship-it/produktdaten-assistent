// Renders an answer: short paragraphs, "- " lists, **bold**, and [n] citations as clickable chips.
import { Fragment, type ReactNode } from "react";

type Props = {
  text: string;
  validSources: number[]; // only numbers that really exist become chips
  active: number | null;
  onCite: (n: number) => void;
};

function inline(text: string, props: Props, keyPrefix: string): ReactNode[] {
  return text.split(/(\[\d+\]|\*\*[^*]+\*\*)/g).map((part, i) => {
    const key = `${keyPrefix}-${i}`;
    const cite = part.match(/^\[(\d+)\]$/);
    if (cite && props.validSources.includes(Number(cite[1]))) {
      const n = Number(cite[1]);
      return (
        <button
          key={key}
          type="button"
          onClick={() => props.onCite(n)}
          aria-label={`Quelle ${n} anzeigen`}
          className={`mx-0.5 inline-flex h-[1.35em] min-w-[1.35em] -translate-y-px items-center justify-center rounded px-1 align-middle text-[0.72em] font-semibold tabular-nums transition-colors focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-emerald-700 ${
            props.active === n
              ? "bg-emerald-700 text-white"
              : "bg-emerald-50 text-emerald-800 ring-1 ring-emerald-200 hover:bg-emerald-100"
          }`}
        >
          {n}
        </button>
      );
    }
    if (part.startsWith("**") && part.endsWith("**")) {
      return <strong key={key} className="font-semibold text-slate-900">{part.slice(2, -2)}</strong>;
    }
    return <Fragment key={key}>{part}</Fragment>;
  });
}

export default function AnswerText(props: Props) {
  // group lines into paragraphs and lists
  const blocks: { type: "p" | "ul"; lines: string[] }[] = [];
  for (const raw of props.text.split("\n")) {
    const line = raw.trim();
    if (!line) continue;
    const item = line.match(/^[-*•]\s+(.*)$/);
    const last = blocks.at(-1);
    if (item) {
      if (last?.type === "ul") last.lines.push(item[1]);
      else blocks.push({ type: "ul", lines: [item[1]] });
    } else {
      blocks.push({ type: "p", lines: [line] });
    }
  }

  return (
    <div className="flex flex-col gap-2.5 text-[15px] leading-7 text-slate-800">
      {blocks.map((b, i) =>
        b.type === "p" ? (
          <p key={i}>{inline(b.lines[0], props, `p${i}`)}</p>
        ) : (
          <ul key={i} className="flex flex-col gap-1 pl-5 marker:text-slate-400 [list-style:disc]">
            {b.lines.map((l, j) => (
              <li key={j}>{inline(l, props, `l${i}-${j}`)}</li>
            ))}
          </ul>
        ),
      )}
    </div>
  );
}
