// Sign-in page: product pitch on the left, form on the right.
import LoginForm from "@/components/LoginForm";
import LanguageSwitch from "@/components/shell/LanguageSwitch";
import { LogoMark } from "@/components/shell/Logo";
import { getDict } from "@/lib/i18n-server";

export default async function LoginPage(props: PageProps<"/login">) {
  const { t } = await getDict();
  const { next } = await props.searchParams;

  return (
    <div className="grid min-h-dvh lg:grid-cols-[1.1fr_1fr]">
      {/* left: what this is */}
      <section className="relative hidden overflow-hidden bg-[#14202e] px-14 py-12 text-white lg:flex lg:flex-col">
        <div className="flex items-center gap-3">
          <LogoMark className="h-9 w-9" />
          <div className="leading-tight">
            <div className="text-sm font-semibold">{t.brand.name}</div>
            <div className="text-xs text-emerald-300/90">{t.brand.client}</div>
          </div>
        </div>

        <div className="relative mt-auto max-w-md">
          <h1 className="text-3xl font-semibold leading-tight tracking-tight">{t.login.pitchTitle}</h1>
          <ul className="mt-8 flex flex-col gap-3.5">
            {t.login.pitch.map((p) => (
              <li key={p} className="flex gap-3 text-[15px] leading-6 text-slate-300">
                <svg viewBox="0 0 20 20" className="mt-1 h-4 w-4 shrink-0 text-emerald-400" fill="currentColor" aria-hidden>
                  <path fillRule="evenodd" d="M16.7 5.3a1 1 0 0 1 0 1.4l-8 8a1 1 0 0 1-1.4 0l-4-4a1 1 0 1 1 1.4-1.4L8 12.6l7.3-7.3a1 1 0 0 1 1.4 0Z" clipRule="evenodd" />
                </svg>
                {p}
              </li>
            ))}
          </ul>
        </div>
        <p className="relative mt-16 text-xs text-slate-500">{t.brand.by}</p>
      </section>

      {/* right: sign in */}
      <section className="flex flex-col bg-white px-6 py-8 sm:px-12">
        <div className="flex items-center justify-between lg:justify-end">
          <div className="flex items-center gap-2 lg:hidden">
            <LogoMark className="h-7 w-7" />
            <span className="text-sm font-semibold">{t.brand.name}</span>
          </div>
          <LanguageSwitch />
        </div>
        <div className="mx-auto my-auto w-full max-w-sm py-12">
          <h2 className="text-2xl font-semibold tracking-tight text-slate-900">{t.login.title}</h2>
          <p className="mt-1.5 text-sm text-slate-500">{t.login.subtitle}</p>
          <LoginForm next={typeof next === "string" ? next : "/"} />
        </div>
      </section>
    </div>
  );
}
