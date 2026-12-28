"use client";

import { SCHEME_KEY } from "@/data/scheme";

function toggle() {
  const root = document.documentElement;
  const system = matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light";
  const target = (root.dataset.scheme ?? system) === "dark" ? "light" : "dark";

  // Choosing what the system already uses means following the system again.
  if (target === system) delete root.dataset.scheme;
  else root.dataset.scheme = target;

  try {
    if (target === system) localStorage.removeItem(SCHEME_KEY);
    else localStorage.setItem(SCHEME_KEY, target);
  } catch {
    // Storage is blocked. The choice still applies to this visit.
  }
  window.dispatchEvent(new Event("schemechange"));
}

export function SchemeToggle() {
  return (
    <button type="button" className="footer__scheme" onClick={toggle}>
      Switch light and dark
    </button>
  );
}
