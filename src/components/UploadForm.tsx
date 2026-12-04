"use client";
// Upload box (click or drag & drop): sends the PDF to /api/documents, then opens the review page.
import { useRouter } from "next/navigation";
import { useState } from "react";
import { useT } from "@/components/I18nProvider";
import { IconUpload } from "@/components/shell/Icons";

export default function UploadForm() {
  const { t } = useT();
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [dragging, setDragging] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function upload(file: File) {
    if (file.type !== "application/pdf") return setError(t.datasheets.onlyPdf);
    setBusy(true);
    setError(null);
    const form = new FormData();
    form.append("file", file);
    const res = await fetch("/api/documents", { method: "POST", body: form });
    const json = await res.json();
    if (!res.ok) {
      setError(json.error ?? "Upload failed");
      setBusy(false);
      return;
    }
    router.push(`/dokumente/${json.id}`);
  }

  return (
    <div
      onDragOver={(e) => {
        e.preventDefault();
        setDragging(true);
      }}
      onDragLeave={() => setDragging(false)}
      onDrop={(e) => {
        e.preventDefault();
        setDragging(false);
        const f = e.dataTransfer.files?.[0];
        if (f && !busy) upload(f);
      }}
      className={`rounded-lg border-2 border-dashed px-6 py-6 text-center transition-colors ${
        dragging ? "border-emerald-500 bg-emerald-50" : "border-slate-300 bg-white"
      }`}
    >
      {busy ? (
        <div className="flex flex-col items-center gap-3">
          <div className="h-1 w-48 overflow-hidden rounded-full bg-slate-100">
            <div className="h-full w-1/3 rounded-full bg-emerald-600 motion-safe:animate-[slide_1.2s_ease-in-out_infinite]" />
          </div>
          <p className="text-sm text-slate-700">{t.datasheets.working}</p>
          <p className="text-xs text-slate-500">{t.datasheets.workingHint}</p>
        </div>
      ) : (
        <label className="flex cursor-pointer items-center justify-center gap-4">
          <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-emerald-50 text-emerald-700">
            <IconUpload />
          </span>
          <span className="text-left">
            <span className="block text-sm font-medium text-emerald-700 hover:underline">{t.datasheets.pick}</span>
            <span className="block text-xs text-slate-500">{t.datasheets.pickHint}</span>
          </span>
          <input
            type="file"
            accept="application/pdf"
            className="sr-only"
            onChange={(e) => e.target.files?.[0] && upload(e.target.files[0])}
          />
        </label>
      )}
      {error && <p className="mt-3 text-sm text-red-600">{error}</p>}
    </div>
  );
}
