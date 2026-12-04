// Einstellungen: profile name, language, session
import { signOut } from "@/app/actions";
import ProfileForm from "@/components/ProfileForm";
import { IconLogout } from "@/components/shell/Icons";
import LanguageSwitch from "@/components/shell/LanguageSwitch";
import { PageTitle } from "@/components/ui";
import { currentUser } from "@/lib/auth";
import { getDict } from "@/lib/i18n-server";

export default async function SettingsPage() {
  const [{ t }, user] = await Promise.all([getDict(), currentUser()]);
  if (!user) return null;

  const section = "grid gap-4 border-t border-slate-200 py-6 sm:grid-cols-[14rem_1fr]";
  return (
    <div className="max-w-3xl">
      <PageTitle title={t.settings.title} />

      <section className={section}>
        <h2 className="text-sm font-semibold text-slate-900">{t.settings.profile}</h2>
        <ProfileForm name={user.name} email={user.email} />
      </section>

      <section className={section}>
        <div>
          <h2 className="text-sm font-semibold text-slate-900">{t.settings.language}</h2>
          <p className="mt-1 text-xs leading-5 text-slate-500">{t.settings.languageHint}</p>
        </div>
        <div>
          <LanguageSwitch />
        </div>
      </section>

      <section className={section}>
        <h2 className="text-sm font-semibold text-slate-900">{t.settings.session}</h2>
        <div>
          <p className="text-sm text-slate-600">
            {t.settings.sessionHint} <span className="font-medium text-slate-900">{user.email}</span>
          </p>
          <form action={signOut} className="mt-3">
            <button className="inline-flex items-center gap-2 rounded-md border border-slate-300 bg-white px-3 py-2 text-sm text-slate-700 hover:bg-slate-50">
              <IconLogout className="h-4 w-4" />
              {t.user.signOut}
            </button>
          </form>
        </div>
      </section>
    </div>
  );
}
