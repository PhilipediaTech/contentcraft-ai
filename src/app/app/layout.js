import AppNav from "@/components/AppNav";
import { creditsFor } from "@/lib/plans";
import { requireUser } from "@/lib/session";

export default async function AppLayout({ children }) {
  const user = await requireUser();
  return (
    <div className="lg:flex">
      <a href="#main" className="sr-only focus:not-sr-only focus:absolute focus:z-10 focus:bg-white focus:p-3">Skip to content</a>
      <AppNav credits={creditsFor(user)} />
      <main id="main" className="mx-auto min-w-0 max-w-5xl flex-1 p-4 sm:p-8">
        {user.demoUntil && <p className="mb-5 rounded-lg bg-brand-100 px-4 py-3 text-brand-800">This is your own demo. Change anything you like. It is deleted after a day.</p>}
        {children}
      </main>
    </div>
  );
}
