import { Playout } from "./playout";
import {
  DEAD_AFTER_MS,
  FRAME_MS,
  FRAME_SAMPLES,
  SAMPLE_RATE,
  type FromServer,
  type ToServer,
} from "./protocol";
import { END, HELLO, botIsSpeaking, lineAt, lines, loudness } from "./recording";

export type Phase = "idle" | "loading" | "live" | "down" | "ended";

export type CallState = {
  phase: Phase;
  /** Index of the line being spoken, and how much of it has been heard. */
  line: number;
  heard: number;
  muted: boolean;
  soundAvailable: boolean;
  standby: boolean;
  /** True from the kill until a new server is streaming. */
  serverDown: boolean;
  kills: number;
  totalSilenceMs: number;
  /** What just happened, in one sentence. */
  note: string;
};

/** What the caller heard in one 20 ms slot. The canvas draws these. */
export type Slot = {
  caller: number;
  bot: number;
  gap: Gap | null;
};
export type Gap = { start: number; slots: number };

type Server = { worker: Worker; ready: boolean };

const SLOT = FRAME_MS / 1000;
const LOOKAHEAD = 0.06;
const HELLO_AFTER_SLOTS = 1500 / FRAME_MS;
const HANG_UP_AFTER_SLOTS = HELLO_AFTER_SLOTS + (HELLO.to - HELLO.from) + 1200 / FRAME_MS;

export const initialState: CallState = {
  phase: "idle",
  line: -1,
  heard: 0,
  muted: false,
  soundAvailable: true,
  standby: true,
  serverDown: false,
  kills: 0,
  totalSilenceMs: 0,
  note: "",
};

export const formatMs = (ms: number) => `${ms.toLocaleString("en-US")} ms`;

export class CallEngine {
  state = initialState;
  slots: Slot[] = [];
  playout = new Playout<Float32Array>(botIsSpeaking);

  private pcm: Float32Array | null = null;
  private context: AudioContext | null = null;
  private gain: GainNode | null = null;
  private useAudioClock = false;
  private origin = 0;
  private active: Server | null = null;
  private spare: Server | null = null;
  private lastFrameAt = 0;
  private lastTickAt = 0;
  private received = 0;
  private gap: Gap | null = null;
  private fadeIn = false;
  private ticker: ReturnType<typeof setInterval> | undefined;

  constructor(private readonly onChange: (state: CallState) => void) {}

  /** Playback position in slots, as a fraction. */
  get position() {
    if (this.state.phase !== "live" && this.state.phase !== "down") {
      return this.slots.length;
    }
    return Math.min(this.slots.length, Math.max(0, (this.now() - this.origin) / SLOT));
  }

  async start(muted: boolean) {
    if (this.state.phase === "loading") return;
    this.teardown();
    this.slots = [];
    this.playout = new Playout<Float32Array>(botIsSpeaking);
    this.received = 0;
    this.gap = null;
    this.update({
      ...initialState,
      standby: this.state.standby,
      muted,
      phase: "loading",
      note: "Connecting the call.",
    });

    try {
      // Created inside the click, so the browser allows sound later on too.
      this.context = new AudioContext({ sampleRate: SAMPLE_RATE });
      this.gain = new GainNode(this.context, { gain: muted ? 0 : 1 });
      this.gain.connect(this.context.destination);
      void this.context.resume().catch(() => undefined);

      this.pcm ??= await this.fetchRecording();
      this.useAudioClock = await this.audioIsMoving();
    } catch {
      this.teardown();
      this.update({ phase: "idle", note: "The call could not load. Try again." });
      return;
    }

    this.active = this.spawn();
    if (this.state.standby) this.spare = this.spawn();
    this.stream(this.active, 0);
    this.origin = this.now() + 0.15;
    this.lastFrameAt = this.lastTickAt = performance.now();
    this.ticker = setInterval(() => this.tick(), FRAME_MS / 2);
    this.update({
      phase: "live",
      soundAvailable: this.useAudioClock,
      note: "Call connected.",
    });
  }

  /** Ends the worker's thread. It gets no chance to say goodbye. */
  kill() {
    if (!this.active || this.state.serverDown) return;
    this.active.worker.terminate();
    this.active = null;
    this.update({
      serverDown: true,
      kills: this.state.kills + 1,
      note: "Server killed. Playing what was already buffered.",
    });
  }

  /** Only needed when there was no standby. */
  bringUpServer() {
    if (this.active || this.state.phase !== "down") return;
    this.takeOver(this.spawn());
  }

  setStandby(standby: boolean) {
    this.update({ standby });
    if (this.state.phase !== "live" && this.state.phase !== "down") return;
    if (standby) {
      this.spare ??= this.spawn();
    } else {
      this.spare?.worker.terminate();
      this.spare = null;
    }
  }

  setMuted(muted: boolean) {
    if (this.gain) this.gain.gain.value = muted ? 0 : 1;
    this.update({ muted });
  }

  hangUp(note = "You hung up.") {
    if (this.state.phase !== "live" && this.state.phase !== "down") return;
    this.closeGap();
    this.teardown();
    this.update({ phase: "ended", serverDown: false, line: -1, heard: 0, note });
  }

  dispose() {
    this.teardown();
  }

  private async fetchRecording() {
    const response = await fetch("/call.mp3");
    if (!response.ok) throw new Error(`call.mp3: ${response.status}`);
    const offline = new OfflineAudioContext(1, 1, SAMPLE_RATE);
    const audio = await offline.decodeAudioData(await response.arrayBuffer());
    return audio.getChannelData(0).slice();
  }

  /** Some machines have no audio output, and then the audio clock stands still. */
  private async audioIsMoving() {
    const before = this.context?.currentTime ?? 0;
    for (let waited = 0; waited < 600; waited += 50) {
      await new Promise((resolve) => setTimeout(resolve, 50));
      if ((this.context?.currentTime ?? 0) > before) return true;
    }
    return false;
  }

  private now() {
    return this.useAudioClock && this.context ? this.context.currentTime : performance.now() / 1000;
  }

  private spawn(): Server {
    const worker = new Worker(new URL("./server.worker.ts", import.meta.url), {
      type: "module",
    });
    const server: Server = { worker, ready: false };
    worker.onmessage = ({ data }: MessageEvent<FromServer>) => {
      if (data.type === "ready") {
        server.ready = true;
        return;
      }
      if (server !== this.active) return;
      this.lastFrameAt = performance.now();
      this.received = Math.max(this.received, data.seq + 1);
      this.playout.push(data.seq, data.samples);
    };
    this.post(server, { type: "load", pcm: this.pcm! });
    return server;
  }

  private post(server: Server, message: ToServer) {
    server.worker.postMessage(message);
  }

  private stream(server: Server, from: number) {
    this.post(server, { type: "stream", from, until: END });
  }

  private takeOver(server: Server) {
    this.active = server;
    this.lastFrameAt = performance.now();
    this.stream(server, this.playout.next);
    if (this.state.standby) this.spare = this.spawn();
  }

  private tick() {
    const now = performance.now();
    // If this page was busy, frames may be waiting in the queue. That is our
    // fault, not the server's, so it doesn't count against it.
    if (now - this.lastTickAt > 100) this.lastFrameAt = now;
    this.lastTickAt = now;

    const expectingFrames = this.received < END;
    if (this.active && expectingFrames && now - this.lastFrameAt > DEAD_AFTER_MS) {
      this.active.worker.terminate();
      this.active = null;
    }
    if (!this.active && expectingFrames && now - this.lastFrameAt > DEAD_AFTER_MS) {
      if (this.spare?.ready) {
        const standby = this.spare;
        this.spare = null;
        this.takeOver(standby);
      } else if (!this.spare && this.state.phase === "live") {
        this.update({ phase: "down", note: "No standby. Nobody is coming." });
      }
    }

    while (this.origin + this.slots.length * SLOT < this.now() + LOOKAHEAD) {
      if (!this.playSlot()) return;
    }
  }

  /** Fills the next 20 ms. Returns false when the call is over. */
  private playSlot() {
    const at = this.origin + this.slots.length * SLOT;
    const step = this.playout.step();

    if (step.kind === "silence") {
      this.gap ??= { start: this.slots.length, slots: 0 };
      this.gap.slots += 1;
      const hello = HELLO.from + this.gap.slots - HELLO_AFTER_SLOTS;
      const asking = hello >= HELLO.from && hello < HELLO.to;
      if (asking) this.playSamples(this.localFrame(hello), at);
      this.slots.push({ caller: asking ? loudness(hello) : 0, bot: 0, gap: this.gap });
      if (this.gap.slots >= HANG_UP_AFTER_SLOTS) {
        const waited = formatMs(this.gap.slots * FRAME_MS);
        this.hangUp(`The caller hung up after ${waited} of silence.`);
        return false;
      }
      return true;
    }

    if (step.seq >= END) {
      const { kills, totalSilenceMs } = this.state;
      this.hangUp(
        kills
          ? `The call survived. Servers killed: ${kills}. Silence the caller heard: ${formatMs(totalSilenceMs)}.`
          : "The call ended normally. Next time, kill the server.",
      );
      return false;
    }

    if (this.gap) {
      this.fadeIn = true;
      this.closeGap();
    } else if (this.state.serverDown && this.active && step.kind === "play") {
      this.recovered(
        "Server killed and replaced while the bot was quiet. The caller heard nothing.",
      );
    }

    const bot = botIsSpeaking(step.seq);
    const line = lineAt(step.seq);
    const level = loudness(step.seq);
    // The caller's own voice never went through the bot's server.
    const samples = step.kind === "play" && bot ? step.frame : this.localFrame(step.seq);
    const cutOff = bot && !this.playout.has(step.seq + 1) && botIsSpeaking(step.seq + 1);
    this.playSamples(samples, at, cutOff);
    this.slots.push({ caller: bot ? 0 : level, bot: bot ? level : 0, gap: null });
    this.trackLine(line, step.seq);
    return true;
  }

  private closeGap() {
    if (!this.gap) return;
    const silence = this.gap.slots * FRAME_MS;
    this.gap = null;
    this.update({ totalSilenceMs: this.state.totalSilenceMs + silence });
    this.recovered(`Recovered. The caller heard ${formatMs(silence)} of silence.`);
  }

  private recovered(note: string) {
    this.update({ phase: "live", serverDown: false, note });
  }

  private trackLine(line: number, seq: number) {
    if (line < 0) return;
    const { from, to } = lines[line];
    const heard = Math.round(((seq - from + 1) / (to - from)) * 40) / 40;
    if (line !== this.state.line || heard !== this.state.heard) {
      this.update({ line, heard });
    }
  }

  private localFrame(seq: number) {
    return this.pcm!.subarray(seq * FRAME_SAMPLES, (seq + 1) * FRAME_SAMPLES);
  }

  private playSamples(samples: Float32Array, at: number, fadeOut = false) {
    if (!this.context || !this.gain || !this.useAudioClock || !samples.length) return;
    const buffer = this.context.createBuffer(1, FRAME_SAMPLES, SAMPLE_RATE);
    const channel = buffer.getChannelData(0);
    channel.set(samples);
    // Soften the edges of a gap so it sounds like silence, not a click.
    const ramp = 96;
    if (this.fadeIn) for (let i = 0; i < ramp; i += 1) channel[i] *= i / ramp;
    if (fadeOut) {
      for (let i = 0; i < ramp; i += 1) channel[FRAME_SAMPLES - 1 - i] *= i / ramp;
    }
    this.fadeIn = false;
    const source = new AudioBufferSourceNode(this.context, { buffer });
    source.connect(this.gain);
    source.start(Math.max(at, this.context.currentTime));
  }

  private teardown() {
    clearInterval(this.ticker);
    this.active?.worker.terminate();
    this.spare?.worker.terminate();
    this.active = this.spare = null;
    void this.context?.close().catch(() => undefined);
    this.context = this.gain = null;
  }

  private update(patch: Partial<CallState>) {
    this.state = { ...this.state, ...patch };
    this.onChange(this.state);
  }
}
