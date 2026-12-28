"use client";

import { useState } from "react";

export function CopyButton({ text, what }: { text: string; what: string }) {
  const [label, setLabel] = useState("Copy");

  async function copy() {
    try {
      await navigator.clipboard.writeText(text);
      setLabel("Copied");
    } catch {
      setLabel("Couldn’t copy");
    }
    window.setTimeout(() => setLabel("Copy"), 2000);
  }

  return (
    <button type="button" className="button button--quiet" onClick={copy}>
      <span aria-live="polite">{label}</span>
      <span className="visually-hidden"> {what}</span>
    </button>
  );
}
