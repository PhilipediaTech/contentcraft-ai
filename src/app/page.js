import Image from "next/image";
import Link from "next/link";
import { cookies } from "next/headers";
import { AudioLines, CalendarDays, CircleCheck, GitCompare, History, Repeat2 } from "lucide-react";
import Logo from "@/components/Logo";
import ThemeButton from "@/components/ThemeButton";
import { ActionButton } from "@/components/forms";
import { startDemo } from "@/lib/actions";

const FEATURES = [
  [GitCompare, "See every change first", "Ask for shorter, clearer or friendlier. You get each word it would cut and add, and nothing changes until you agree."],
  [AudioLines, "Sound like yourself", "Describe your voice once. Every draft follows it, and the editor spots the words you never use."],
  [CircleCheck, "Know when it’s ready", "Reading level, length, subject line and unfinished notes are checked as you type."],
];
const ALSO = [
  [Repeat2, "One draft into three formats"],
  [CalendarDays, "A calendar for what goes out when"],
  [History, "Twenty earlier versions of each draft"],
];
const BUILT = [
  ["Words arrive as they’re written", "Drafts stream from the server. If the AI fails half-way, a template takes over instead of an error."],
  ["Credits can’t be overspent", "Each one is taken in a single database step, so fast clicking can’t spend it twice. Failed work is refunded."],
  ["A limit on the AI bill", "The whole site has a daily cap, so a busy demo can’t run up a cost."],
  ["Tested like a real product", "Unit, API and browser tests run on every change, with accessibility checks in light and dark mode."],
];

export default async function HomePage() {
  // Only checks that a cookie exists, so this page loads even if the database is down.
  const signedIn = (await cookies()).has("session");
  const start = signedIn ? <Link className="btn-main" href="/app">Open your account</Link> : <><ActionButton className="btn-main" busy="Opening the demo…" action={startDemo}>Try the demo</ActionButton><Link className="btn-plain" href="/sign-up">Create an account</Link></>;
  return (
    <>
      <header className="mx-auto flex max-w-6xl items-center justify-between gap-3 p-4 sm:px-8"><Logo /><div className="flex gap-2"><ThemeButton /><Link className="btn-plain" href={signedIn ? "/app" : "/sign-in"}>{signedIn ? "Open app" : "Sign in"}</Link></div></header>
      <main>
        <section className="mx-auto max-w-6xl px-4 pb-16 pt-10 sm:px-8 sm:pt-16">
          <h1 className="max-w-3xl text-4xl leading-[1.08] sm:text-6xl">From idea to first draft. Then to your best one.</h1>
          <p className="mt-5 max-w-xl text-lg text-soft">Write blog posts, emails and social posts from a few notes, with an AI editor that asks before it changes a word.</p>
          <div className="mt-8 flex flex-wrap gap-3">{start}</div>
          {!signedIn && <p className="mt-3 text-sm text-soft">The demo opens straight away. No email needed.</p>}
          <div className="mt-12 overflow-hidden rounded-xl border border-line shadow-xl">
            <Image src="/preview-light.webp" width={1280} height={800} sizes="(min-width: 1152px) 1088px, 100vw" priority alt="The editor, showing the words an AI suggestion would cut and add" className="block w-full dark:hidden" />
            <Image src="/preview-dark.webp" width={1280} height={800} sizes="(min-width: 1152px) 1088px, 100vw" alt="" className="hidden w-full dark:block" />
          </div>
        </section>
        <section className="border-y border-line bg-card">
          <div className="mx-auto max-w-6xl px-4 py-16 sm:px-8">
            <div className="grid gap-10 md:grid-cols-3">
              {FEATURES.map(([Icon, title, text]) => <div key={title}><Icon size={28} className="mb-4 text-brand-700" aria-hidden /><h2 className="mb-2 text-xl">{title}</h2><p className="text-soft">{text}</p></div>)}
            </div>
            <ul className="mt-12 flex flex-wrap gap-x-10 gap-y-3 border-t border-line pt-8">
              {ALSO.map(([Icon, text]) => <li key={text} className="flex items-center gap-2"><Icon size={19} className="text-brand-700" aria-hidden /> {text}</li>)}
            </ul>
          </div>
        </section>
        <section className="mx-auto max-w-6xl px-4 py-16 sm:px-8">
          <h2 className="text-3xl">How it’s built</h2>
          <p className="mt-2 max-w-xl text-soft">Next.js and React, with Prisma, MongoDB and OpenAI, running on Vercel. <a className="link" href="https://github.com/PhilipediaTech/contentcraft-ai">Read the code</a></p>
          <dl className="mt-8 grid gap-x-12 gap-y-8 sm:grid-cols-2">
            {BUILT.map(([title, text]) => <div key={title} className="border-t border-line pt-4"><dt className="text-lg font-semibold">{title}</dt><dd className="mt-1 text-soft">{text}</dd></div>)}
          </dl>
          <div className="mt-12 flex flex-wrap gap-3">{start}</div>
        </section>
      </main>
      <footer className="mx-auto max-w-6xl border-t border-line px-4 py-8 text-sm text-soft sm:px-8">A portfolio project by <a className="underline" href="https://philipediatech.netlify.app">Philip Chukwu</a>.</footer>
    </>
  );
}
