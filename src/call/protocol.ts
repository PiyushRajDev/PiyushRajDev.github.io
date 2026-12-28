/** One frame is 20 ms of audio, the usual packet size for a voice call. */
export const FRAME_MS = 20;
export const SAMPLE_RATE = 24_000;
export const FRAME_SAMPLES = (SAMPLE_RATE * FRAME_MS) / 1000;

/** How far ahead of the speaker the server is allowed to run. */
export const BUFFER_FRAMES = 6;

/** Silence on the wire for this long means the server is gone. */
export const DEAD_AFTER_MS = 300;

export type ToServer =
  { type: "load"; pcm: Float32Array } | { type: "stream"; from: number; until: number };

export type FromServer = { type: "ready" } | { type: "frame"; seq: number; samples: Float32Array };
