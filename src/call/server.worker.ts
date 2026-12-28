import { BUFFER_FRAMES, FRAME_MS, FRAME_SAMPLES, type FromServer, type ToServer } from "./protocol";

/**
 * The bot's server. It holds the audio and streams it in real time, one 20 ms
 * frame at a time. It keeps no call state: the client says which frame to
 * start from, which is why any other server can take over.
 */
let pcm: Float32Array = new Float32Array(0);
let timer: ReturnType<typeof setInterval> | undefined;

const send = (message: FromServer) => self.postMessage(message);

self.onmessage = ({ data }: MessageEvent<ToServer>) => {
  if (data.type === "load") {
    pcm = data.pcm;
    send({ type: "ready" });
    return;
  }

  clearInterval(timer);
  let seq = data.from;
  const startedAt = performance.now();

  const pump = () => {
    const elapsed = Math.floor((performance.now() - startedAt) / FRAME_MS);
    const target = Math.min(data.until, data.from + elapsed + BUFFER_FRAMES);
    for (; seq < target; seq += 1) {
      const at = seq * FRAME_SAMPLES;
      send({ type: "frame", seq, samples: pcm.slice(at, at + FRAME_SAMPLES) });
    }
    if (seq >= data.until) clearInterval(timer);
  };

  timer = setInterval(pump, FRAME_MS / 2);
  pump();
};
