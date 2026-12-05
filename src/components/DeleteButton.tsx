"use client";
// Delete a datasheet from the list: first click asks, second click deletes.
import { useRouter } from "next/navigation";
import { useState } from "react";
import { useT } from "@/components/I18nProvider";
import { IconTrash } from "@/components/shell/Icons";

export default function DeleteButton({ id, name }: { id: string; name: string }) {
  const { t } = useT();
  const router = useRouter();
  const [asking, setAsking] = useState(false);
  const [busy, setBusy] = useState(false);
  const [failed, setFailed] = useState(false);

  async function remove() {
    setBusy(true);
    const res = await fetch(`/api/documents/${id}`, { method: "DELETE" });
    if (!res.ok) {
      setBusy(false);
      setFailed(true);
      return;
    }
    router.refresh();
  }

  if (!asking) {
    return (
      <button
        type="button"
        onClick={() => setAsking(true)}
        title={`${t.datasheets.delete}: ${name}`}
        aria-label={`${t.datasheets.delete}: ${name}`}
        className="rounded-md p-1.5 text-slate-400 hover:bg-red-50 hover:text-red-700 focus-visible:outline-2 focus-visible:outline-red-700"
      >
        <IconTrash className="h-4 w-4" />
      </button>
    );
  }

  return (
    <div className="flex items-center justify-end gap-2 whitespace-nowrap text-xs">
      {failed ? (
        <span className="text-red-700">{t.datasheets.deleteFailed}</span>
      ) : (
        <span className="text-slate-600">{t.datasheets.deleteAsk}</span>
      )}
      <button
        type="button"
        onClick={remove}
        disabled={busy}
        className="rounded-md bg-red-700 px-2.5 py-1 font-medium text-white hover:bg-red-800 disabled:opacity-60"
      >
        {busy ? t.datasheets.deleting : t.datasheets.delete}
      </button>
      <button
        type="button"
        onClick={() => {
          setAsking(false);
          setFailed(false);
        }}
        disabled={busy}
        className="rounded-md px-2 py-1 text-slate-600 hover:bg-slate-100"
      >
        {t.datasheets.cancel}
      </button>
    </div>
  );
}
