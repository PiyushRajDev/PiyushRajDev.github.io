/** Sample line from Vāk's landing page, in the languages it was written out in. */
export const LINES = {
  "hi-IN": { name: "Hindi", text: "कल कॉलेज आ रहे हो?" },
  "ta-IN": { name: "Tamil", text: "நாளைக்கு நீ காலேஜுக்கு வருகிறாயா?" },
  "kn-IN": { name: "Kannada", text: "ನೀನು ನಾಳೆ ಕಾಲೇಜಿಗೆ ಬರುತ್ತೀಯಾ?" },
  "te-IN": { name: "Telugu", text: "రేపు కాలేజీకి వస్తున్నావా?" },
  "bn-IN": { name: "Bengali", text: "তুমি কি কাল কলেজে আসছ?" },
  "mr-IN": { name: "Marathi", text: "तू उद्या कॉलेजला येतोयस का?" },
} as const;

export type Language = keyof typeof LINES;
export type Listener = { id: string; language: Language; voice: string };
export type Group = { language: Language; voice: string; participantIds: string[] };

/**
 * From vak/backend/src/services/rooms/room-voice-router.js: everyone who wants
 * the same language in the same voice shares one translation and one synthesis.
 */
export function groupListeners(listeners: readonly Listener[]): Group[] {
  const groups = new Map<string, Group>();
  for (const { id, language, voice } of listeners) {
    const key = JSON.stringify([language, voice]);
    if (!groups.has(key)) groups.set(key, { language, voice, participantIds: [] });
    groups.get(key)!.participantIds.push(id);
  }
  return [...groups.values()];
}
