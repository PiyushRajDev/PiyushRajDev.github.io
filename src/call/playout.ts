export type Step<T> =
  /** The frame arrived in time. */
  | { kind: "play"; seq: number; frame: T }
  /** The frame never arrived, but the bot had nothing to say in it. */
  | { kind: "unheard"; seq: number }
  /** The bot should be speaking and there is nothing to play. */
  | { kind: "silence"; seq: number };

/**
 * Decides what the caller hears in each 20 ms slot. During the bot's turn a
 * missing frame holds the conversation until someone supplies it. At any other
 * time nobody would notice, so the call moves on.
 */
export class Playout<T> {
  next = 0;
  private readonly frames = new Map<number, T>();

  private readonly botIsSpeaking: (seq: number) => boolean;

  constructor(botIsSpeaking: (seq: number) => boolean) {
    this.botIsSpeaking = botIsSpeaking;
  }

  push(seq: number, frame: T) {
    if (seq >= this.next) this.frames.set(seq, frame);
  }

  get buffered() {
    return this.frames.size;
  }

  has(seq: number) {
    return this.frames.has(seq);
  }

  step(): Step<T> {
    const seq = this.next;
    const frame = this.frames.get(seq);
    if (frame !== undefined) {
      this.frames.delete(seq);
      this.next += 1;
      return { kind: "play", seq, frame };
    }
    if (!this.botIsSpeaking(seq)) {
      this.next += 1;
      return { kind: "unheard", seq };
    }
    return { kind: "silence", seq };
  }
}
