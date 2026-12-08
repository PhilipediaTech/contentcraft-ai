"use client";

import { useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { AudioLines, CalendarDays, CreditCard, FolderOpen, Library, LogOut, Menu, PenLine, Settings } from "lucide-react";
import { signOut } from "@/lib/actions";
import Logo from "./Logo";
import ThemeButton from "./ThemeButton";

const LINKS = [
  ["/app", "Write", PenLine],
  ["/app/library", "Library", Library],
  ["/app/calendar", "Calendar", CalendarDays],
  ["/app/projects", "Projects", FolderOpen],
  ["/app/voice", "Your voice", AudioLines],
  ["/app/plan", "Plan and credits", CreditCard],
  ["/app/settings", "Settings", Settings],
];

export default function AppNav({ credits }) {
  const path = usePathname();
  // Remembering the page it was opened on closes the menu after moving.
  const [openOn, setOpenOn] = useState(null);
  const open = openOn === path;
  const item = "flex min-h-11 w-full items-center gap-3 rounded-lg px-3 font-medium";
  return (
    <header className="border-b border-line bg-card lg:sticky lg:top-0 lg:flex lg:h-screen lg:w-60 lg:shrink-0 lg:flex-col lg:border-b-0 lg:border-r">
      <div className="flex items-center justify-between p-4">
        <Link href="/app"><Logo /></Link>
        <button className="btn-plain px-3 lg:hidden" aria-expanded={open} aria-controls="menu" onClick={() => setOpenOn(open ? null : path)}><Menu size={20} aria-hidden /> Menu</button>
      </div>
      <nav id="menu" aria-label="Main" className={`${open ? "flex" : "hidden"} flex-col gap-1 p-3 pt-0 lg:flex lg:flex-1`}>
        {LINKS.map(([href, label, Icon]) => {
          const here = href === "/app" ? path === href : path.startsWith(href);
          return <Link key={href} href={href} aria-current={here ? "page" : undefined} className={`${item} ${here ? "bg-brand-100 text-brand-800" : "text-soft hover:bg-brand-50 hover:text-ink"}`}><Icon size={19} aria-hidden /> {label}</Link>;
        })}
        <div className="lg:mt-auto">
          <p className="px-3 py-3 text-sm text-soft"><strong className="text-ink">{credits.left}</strong> of {credits.total} credits left</p>
          <ThemeButton label className={`${item} text-soft hover:bg-brand-50 hover:text-ink`} />
          <form action={signOut}><button className={`${item} text-soft hover:bg-brand-50 hover:text-ink`}><LogOut size={19} aria-hidden /> Sign out</button></form>
        </div>
      </nav>
    </header>
  );
}
