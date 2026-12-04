"use client";
import { useActionState } from "react";
import { updateProfile } from "@/app/actions";
import { useT } from "@/components/I18nProvider";

export default function ProfileForm({ name, email }: { name: string; email: string }) {
  const { t } = useT();
  const [state, action, pending] = useActionState(updateProfile, null);

  return (
    <form action={action} className="flex max-w-sm flex-col gap-4">
      <label className="text-sm font-medium text-slate-700">
        {t.settings.name}
        <input
          name="name"
          defaultValue={name}
          required
          className="mt-1.5 w-full rounded-md border border-slate-300 bg-white px-3 py-2 text-sm outline-none focus:border-emerald-600 focus:ring-2 focus:ring-emerald-600/15"
        />
      </label>
      <label className="text-sm font-medium text-slate-700">
        {t.settings.email}
        <input
          value={email}
          readOnly
          className="mt-1.5 w-full rounded-md border border-slate-200 bg-slate-50 px-3 py-2 text-sm text-slate-500"
        />
      </label>
      <div className="flex items-center gap-3">
        <button
          type="submit"
          disabled={pending}
          className="rounded-md bg-emerald-700 px-4 py-2 text-sm font-medium text-white hover:bg-emerald-800 disabled:opacity-60"
        >
          {t.settings.save}
        </button>
        {state?.saved && !pending && <span className="text-sm text-emerald-700">✓ {t.settings.saved}</span>}
      </div>
    </form>
  );
}
