"use client";
// Small shared display pieces.
import { useT } from "@/components/I18nProvider";
import type { Issue } from "@/lib/validation";

export function StatusBadge({ status }: { status: string }) {
  const { t } = useT();
  if (status === "abgelehnt") {
    return (
      <span className="whitespace-nowrap rounded-full bg-red-50 px-2.5 py-0.5 text-xs font-medium text-red-800 ring-1 ring-red-200">
        {t.status.declined}
      </span>
    );
  }
  return status === "freigegeben" ? (
    <span className="whitespace-nowrap rounded-full bg-emerald-50 px-2.5 py-0.5 text-xs font-medium text-emerald-800 ring-1 ring-emerald-200">
      {t.status.approved}
    </span>
  ) : (
    <span className="whitespace-nowrap rounded-full bg-slate-50 px-2.5 py-0.5 text-xs font-medium text-slate-600 ring-1 ring-slate-200">
      {t.status.review}
    </span>
  );
}

export function IssueCount({ issues }: { issues: Issue[] }) {
  const { t } = useT();
  const errors = issues.filter((i) => i.level === "error").length;
  const warnings = issues.length - errors;
  if (!issues.length) return <span className="whitespace-nowrap text-xs text-emerald-700">✓ {t.issues.none}</span>;
  return (
    <span className="whitespace-nowrap text-xs">
      {errors > 0 && <span className="mr-2 text-red-700">{t.issues.errors(errors)}</span>}
      {warnings > 0 && <span className="text-amber-700">{t.issues.warnings(warnings)}</span>}
    </span>
  );
}

export function PageIntro({ text }: { text: string }) {
  return <p className="mb-6 max-w-3xl text-sm leading-6 text-slate-600">{text}</p>;
}
