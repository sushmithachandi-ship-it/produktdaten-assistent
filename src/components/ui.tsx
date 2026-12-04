// Small shared display pieces.
import type { Issue } from "@/lib/validation";

export function StatusBadge({ status }: { status: string }) {
  return status === "freigegeben" ? (
    <span className="rounded bg-emerald-100 px-2 py-0.5 text-xs font-medium text-emerald-800">freigegeben</span>
  ) : (
    <span className="rounded bg-slate-100 px-2 py-0.5 text-xs font-medium text-slate-700">in Prüfung</span>
  );
}

export function IssueCount({ issues }: { issues: Issue[] }) {
  const errors = issues.filter((i) => i.level === "error").length;
  const warnings = issues.length - errors;
  if (!issues.length) return <span className="text-xs text-emerald-700">✓ keine Befunde</span>;
  return (
    <span className="text-xs">
      {errors > 0 && <span className="mr-2 text-red-700">{errors} Fehler</span>}
      {warnings > 0 && <span className="text-amber-700">{warnings} Hinweise</span>}
    </span>
  );
}

export function PageTitle({ title, subtitle }: { title: string; subtitle?: string }) {
  return (
    <div className="mb-6">
      <h1 className="text-xl font-semibold">{title}</h1>
      {subtitle && <p className="mt-1 max-w-3xl text-sm text-slate-600">{subtitle}</p>}
    </div>
  );
}
