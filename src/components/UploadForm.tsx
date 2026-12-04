"use client";
// Upload box: sends the PDF to /api/documents, then opens the review page.
import { useRouter } from "next/navigation";
import { useState } from "react";

export default function UploadForm() {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function upload(file: File) {
    setBusy(true);
    setError(null);
    const form = new FormData();
    form.append("file", file);
    const res = await fetch("/api/documents", { method: "POST", body: form });
    const json = await res.json();
    if (!res.ok) {
      setError(json.error ?? "Upload fehlgeschlagen");
      setBusy(false);
      return;
    }
    router.push(`/dokumente/${json.id}`);
  }

  return (
    <div className="rounded-lg border-2 border-dashed border-slate-300 bg-white p-6 text-center">
      {busy ? (
        <p className="text-sm text-slate-600">
          Datenblatt wird gelesen, KI extrahiert Attribute, Regeln prüfen … (ca. 20–40 s)
        </p>
      ) : (
        <label className="cursor-pointer text-sm text-slate-600">
          <span className="font-medium text-emerald-700 underline">PDF-Datenblatt auswählen</span>
          {" "}(Text-PDF, max. 4 MB)
          <input
            type="file"
            accept="application/pdf"
            className="hidden"
            onChange={(e) => e.target.files?.[0] && upload(e.target.files[0])}
          />
        </label>
      )}
      {error && <p className="mt-3 text-sm text-red-600">{error}</p>}
    </div>
  );
}
