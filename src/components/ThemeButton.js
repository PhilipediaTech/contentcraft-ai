"use client";

import { Moon, Sun } from "lucide-react";

// Both labels are drawn and CSS shows one, so the server doesn't need to know the theme.
export default function ThemeButton({ className = "btn-plain px-3", label = false }) {
  function change() {
    const dark = document.documentElement.classList.toggle("dark");
    try {
      localStorage.setItem("theme", dark ? "dark" : "light");
    } catch {
      // Storage is blocked, so the choice isn't remembered.
    }
  }
  const text = label ? "" : "sr-only";
  return (
    <button type="button" className={className} onClick={change}>
      <span className="contents dark:hidden"><Moon size={19} aria-hidden /> <span className={text}>Dark mode</span></span>
      <span className="hidden dark:contents"><Sun size={19} aria-hidden /> <span className={text}>Light mode</span></span>
    </button>
  );
}
