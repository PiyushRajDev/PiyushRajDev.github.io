"use client";

import localFont from "next/font/local";
import { useState } from "react";
import { LINES, groupListeners, type Language, type Listener } from "./vak";

const devanagari = localFont({ src: "../fonts/anek-devanagari.woff2", preload: false });
const tamil = localFont({ src: "../fonts/anek-tamil.woff2", preload: false });
const kannada = localFont({ src: "../fonts/anek-kannada.woff2", preload: false });
const telugu = localFont({ src: "../fonts/anek-telugu.woff2", preload: false });
const bangla = localFont({ src: "../fonts/anek-bangla.woff2", preload: false });

const FONTS: Record<Language, string> = {
  "hi-IN": devanagari.className,
  "mr-IN": devanagari.className,
  "ta-IN": tamil.className,
  "kn-IN": kannada.className,
  "te-IN": telugu.className,
  "bn-IN": bangla.className,
};

const START: Listener[] = [
  { id: "Karthik", language: "ta-IN", voice: "one" },
  { id: "Meera", language: "kn-IN", voice: "one" },
  { id: "Asha", language: "ta-IN", voice: "one" },
  { id: "Arjun", language: "bn-IN", voice: "one" },
];

const choices = (Object.keys(LINES) as Language[]).filter((code) => code !== "hi-IN");
const count = (n: number, noun: string) => `${n} ${noun}${n === 1 ? "" : "s"}`;

function Line({ language }: { language: Language }) {
  return (
    <span lang={language} className={FONTS[language]}>
      {LINES[language].text}
    </span>
  );
}

export function VakRoom() {
  const [listeners, setListeners] = useState(START);
  const [spoken, setSpoken] = useState(false);
  const groups = groupListeners(listeners);

  const choose = (id: string, language: Language) => {
    setSpoken(false);
    setListeners((all) => all.map((one) => (one.id === id ? { ...one, language } : one)));
  };

  return (
    <div className="demo room">
      <div className="room__speaker">
        <p className="demo__label">Priya speaks Hindi</p>
        <p className="room__line">
          <Line language="hi-IN" />
        </p>
        <button type="button" className="button" onClick={() => setSpoken(true)}>
          Say it to the room
        </button>
      </div>

      <ul className="room__listeners">
        {listeners.map(({ id, language }) => (
          <li key={id} data-heard={spoken || undefined}>
            <label>
              {id} hears
              <select
                value={language}
                onChange={(event) => choose(id, event.target.value as Language)}
              >
                {choices.map((code) => (
                  <option key={code} value={code}>
                    {LINES[code].name}
                  </option>
                ))}
              </select>
            </label>
            <p>{spoken ? <Line language={language} /> : "Waiting"}</p>
          </li>
        ))}
      </ul>

      <p className="demo__status" role="status">
        {spoken
          ? `${count(groups.length, "translation")} and ${count(groups.length, "voice")} made for ${listeners.length} listeners: ${groups
              .map(
                (group) =>
                  `${LINES[group.language].name} for ${group.participantIds.join(" and ")}`,
              )
              .join(", ")}.`
          : "Give two people the same language and see how much work the room saves."}
      </p>
    </div>
  );
}
