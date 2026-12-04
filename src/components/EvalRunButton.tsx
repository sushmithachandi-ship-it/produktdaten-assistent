"use client";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { useT } from "@/components/I18nProvider";

export default function EvalRunButton() {
  const { t } = useT();
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function run() {
    setBusy(true);
    setError(null);
    const res = await fetch("/api/eval", { method: "POST" });
    if (!res.ok) setError((await res.json()).error ?? "Fehler");
    setBusy(false);
    router.refresh(); // reload the server page with the new run
  }

  return (
    <div className="flex items-center gap-3">
      <button
        onClick={run}
        disabled={busy}
        className="rounded-md bg-emerald-700 px-4 py-2 text-sm font-medium text-white hover:bg-emerald-800 disabled:bg-slate-300"
      >
        {busy ? t.evaluation.running : t.evaluation.run}
      </button>
      {error && <span className="text-sm text-red-600">{error}</span>}
    </div>
  );
}
