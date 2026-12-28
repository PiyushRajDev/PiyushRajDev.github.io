import data from "./recording.json";

export type Speaker = "caller" | "bot";
export type Line = { who: Speaker; from: number; to: number; text: string };

const TEXT = [
  "Hi. Is this Piyush Raj’s portfolio?",
  "It is. I’m the voice on the page, and I’m here to be killed. Go on, press the red button while I’m still talking. You’ll hear me drop out, and then a standby server will carry on from the exact syllable where I stopped.",
  "Okay. What has he actually built?",
  "Vāk. It’s a live voice room where everyone speaks their own language, and hears everyone else in theirs. Eleven languages, over plain WebSockets. He also tracked down a Redis read that took almost two seconds, and got it down to about one millisecond.",
  "So, should I hire him?",
  "I’m a web worker, so I really can’t say. But his email is at the bottom of the page.",
];

export const lines: readonly Line[] = data.segs.map((seg, index) => ({
  who: seg.who as Speaker,
  from: seg.from_,
  to: seg.to,
  text: TEXT[index],
}));

/** First frame after the conversation. */
export const END = data.end;

/** "Hello? … Are you still there?", kept for when nobody picks up. */
export const HELLO = { from: data.hello[0], to: data.hello[1] };

export const lineAt = (seq: number) => lines.findIndex((line) => seq >= line.from && seq < line.to);

export const botIsSpeaking = (seq: number) =>
  lines.some((line) => line.who === "bot" && seq >= line.from && seq < line.to);

/** Loudness of each frame from 0 to 1, stored as one base-36 digit per frame. */
export const loudness = (seq: number) => parseInt(data.peaks[seq] ?? "0", 36) / 35;
