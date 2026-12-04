"use client";
import { useActionState } from "react";
import { signIn } from "@/app/actions";
import { useT } from "@/components/I18nProvider";

const input =
  "mt-1.5 w-full rounded-md border border-slate-300 px-3 py-2.5 text-[15px] outline-none focus:border-emerald-600 focus:ring-2 focus:ring-emerald-600/15";

export default function LoginForm({ next }: { next: string }) {
  const { t } = useT();
  const [state, action, pending] = useActionState(signIn, null);

  return (
    <form action={action} className="mt-8 flex flex-col gap-5">
      <input type="hidden" name="next" value={next} />
      <label className="text-sm font-medium text-slate-700">
        {t.login.email}
        <input name="email" type="email" autoComplete="email" required autoFocus className={input} />
      </label>
      <label className="text-sm font-medium text-slate-700">
        {t.login.password}
        <input name="password" type="password" autoComplete="current-password" required className={input} />
      </label>
      {state?.error && (
        <p role="alert" className="rounded-md bg-red-50 px-3 py-2 text-sm text-red-700">
          {t.login.failed}
        </p>
      )}
      <button
        type="submit"
        disabled={pending}
        className="mt-1 rounded-md bg-emerald-700 px-4 py-2.5 text-[15px] font-medium text-white hover:bg-emerald-800 disabled:opacity-60 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-700"
      >
        {pending ? t.login.submitting : t.login.submit}
      </button>
    </form>
  );
}
