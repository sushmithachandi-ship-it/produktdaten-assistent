// Shell for all signed-in pages: sidebar, top bar with user menu, content area.
import { redirect } from "next/navigation";
import SideNav from "@/components/shell/SideNav";
import UserMenu from "@/components/shell/UserMenu";
import { currentUser } from "@/lib/auth";
import { getDict } from "@/lib/i18n-server";

export default async function AppLayout({ children }: LayoutProps<"/">) {
  const user = await currentUser();
  if (!user) redirect("/login"); // proxy.ts already does this; double-check on the server
  const { t } = await getDict();

  return (
    <div className="flex h-dvh bg-[#f4f6f8]">
      <SideNav />
      <div className="flex min-w-0 flex-1 flex-col">
        <header className="flex h-14 shrink-0 items-center justify-between border-b border-slate-200 bg-white px-8">
          <span className="text-xs text-slate-500">{t.brand.client}</span>
          <UserMenu user={user} />
        </header>
        <main className="flex-1 overflow-y-auto">
          <div className="px-8 py-6">{children}</div>
        </main>
      </div>
    </div>
  );
}
