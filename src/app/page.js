import Link from "next/link";
import { cookies } from "next/headers";
import { FolderOpen, PenLine, Search, SlidersHorizontal } from "lucide-react";
import Logo from "@/components/Logo";
import { ActionButton } from "@/components/forms";
import { startDemo } from "@/lib/actions";

const FEATURES = [
  [SlidersHorizontal, "Start from a short brief", "Say what it’s about, who it’s for and what to mention. Pick a tone."],
  [PenLine, "Make it yours", "Every draft opens in an editor. Change it, copy it or download it."],
  [FolderOpen, "Keep work together", "Group drafts into projects, one for each campaign or client."],
  [Search, "Find it again", "Search everything you’ve written, and star the ones you like."],
];

export default async function HomePage() {
  // Only checks that a cookie exists, so this page loads even if the database is down.
  const signedIn = (await cookies()).has("session");
  return (
    <>
      <header className="mx-auto flex max-w-6xl items-center justify-between gap-3 p-4 sm:px-8"><Logo /><Link className="btn-plain" href={signedIn ? "/app" : "/sign-in"}>{signedIn ? "Open app" : "Sign in"}</Link></header>
      <main>
        <section className="mx-auto grid max-w-6xl items-center gap-12 px-4 py-12 sm:px-8 lg:grid-cols-2 lg:py-20">
          <div>
            <h1 className="text-4xl leading-tight sm:text-5xl">From idea to first draft.</h1>
            <p className="mt-5 max-w-lg text-lg text-soft">Write blog posts, emails and social posts from a few notes, then edit and organise them in one place.</p>
            <div className="mt-8 flex flex-wrap gap-3">
              {signedIn ? <Link className="btn-main" href="/app">Open your account</Link> : <><ActionButton className="btn-main" busy="Opening the demo…" action={startDemo}>Try the demo</ActionButton><Link className="btn-plain" href="/sign-up">Create an account</Link></>}
            </div>
            {!signedIn && <p className="mt-3 text-sm text-soft">The demo opens straight away. No email needed.</p>}
          </div>
          <figure className="card p-0 shadow-sm">
            <div className="border-b border-line p-5">
              <p className="mb-1 text-sm font-semibold text-soft">Your notes</p>
              <p className="font-semibold">Spring plant sale</p>
              <ul className="mt-1 list-inside list-disc text-soft"><li>Starts Friday</li><li>20% off house plants</li><li>Free pots while they last</li></ul>
            </div>
            <div className="rounded-b-xl bg-brand-50 p-5">
              <p className="mb-2 text-sm font-semibold text-brand-800">Your draft</p>
              <p className="whitespace-pre-line">{"🌿 Your windowsill called. It’s lonely.\n\nOur spring sale starts on Friday:\n\n→ 20% off every house plant\n→ Free pots while they last\n\nTag the friend who talks to their plants."}</p>
            </div>
          </figure>
        </section>
        <section className="border-y border-line bg-white">
          <div className="mx-auto grid max-w-6xl gap-8 px-4 py-14 sm:grid-cols-2 sm:px-8 lg:grid-cols-4">
            {FEATURES.map(([Icon, title, text]) => <div key={title}><Icon className="mb-3 text-brand-700" aria-hidden /><h2 className="mb-1 text-lg">{title}</h2><p className="text-soft">{text}</p></div>)}
          </div>
        </section>
      </main>
      <footer className="mx-auto max-w-6xl px-4 py-8 text-sm text-soft sm:px-8">A portfolio project by <a className="underline" href="https://philipediatech.netlify.app">Philip Chukwu</a>.</footer>
    </>
  );
}
