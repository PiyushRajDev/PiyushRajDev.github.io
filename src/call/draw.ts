import type { CallEngine, Slot } from "./engine";
import { FRAME_MS } from "./protocol";
import { END, botIsSpeaking, loudness } from "./recording";

export type Palette = { caller: string; bot: string; fail: string };

export function readPalette(element: HTMLElement): Palette {
  const styles = getComputedStyle(element);
  const read = (name: string) => styles.getPropertyValue(name).trim();
  return { caller: read("--caller"), bot: read("--bot"), fail: read("--fail") };
}

const NOT_SENT = 0.2;
const BUFFERED = 0.6;

/**
 * Left of the line is what the caller has heard. Right of it, darker bars are
 * frames waiting in the buffer and faint bars have not been sent yet. One bar
 * is one 20 ms frame.
 */
export function drawCall(
  canvas: HTMLCanvasElement,
  engine: CallEngine,
  palette: Palette,
  reducedMotion: boolean,
) {
  const context = canvas.getContext("2d");
  if (!context) return;
  const width = canvas.clientWidth;
  const height = canvas.clientHeight;
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  if (canvas.width !== Math.round(width * dpr) || canvas.height !== Math.round(height * dpr)) {
    canvas.width = Math.round(width * dpr);
    canvas.height = Math.round(height * dpr);
  }
  context.setTransform(dpr, 0, 0, dpr, 0, 0);
  context.clearRect(0, 0, width, height);

  const small = width < 700;
  const pitch = small ? 4 : 6;
  const bar = pitch - 2;
  // Each lane has a strip above it for its name, so text never meets a bar.
  const strip = 26;
  const callerMax = (height - strip * 2) * 0.2;
  const botMax = (height - strip * 2) * 0.3;
  const callerY = strip + callerMax;
  const botY = height - botMax;
  const botStrip = botY - botMax - strip / 2;
  const { slots, playout } = engine;

  // With reduced motion the line moves and the page turns, instead of scrolling.
  const position = reducedMotion ? Math.floor(engine.position) : engine.position;
  const perPage = Math.floor((width * 0.8) / pitch);
  const nowX = reducedMotion
    ? width * 0.15 + (position % perPage) * pitch
    : width * (small ? 0.42 : 0.38);
  const x = (slot: number) => nowX + (slot - position) * pitch;

  const drawBar = (
    left: number,
    y: number,
    max: number,
    level: number,
    color: string,
    alpha: number,
  ) => {
    const half = Math.max(1, level * max);
    context.globalAlpha = level < 0.03 ? alpha * 0.5 : alpha;
    context.fillStyle = color;
    context.beginPath();
    context.roundRect(left, y - half, bar, half * 2, bar / 2);
    context.fill();
  };

  const drawnGaps = new Set<Slot["gap"]>();
  const first = Math.max(0, Math.floor(position - nowX / pitch) - 1);
  for (let index = first; index < slots.length; index += 1) {
    const { caller, bot, gap } = slots[index];
    const alpha = index < position ? 1 : BUFFERED;
    drawBar(x(index), callerY, callerMax, caller, palette.caller, alpha);
    if (!gap) {
      drawBar(x(index), botY, botMax, bot, palette.bot, alpha);
    } else if (!drawnGaps.has(gap)) {
      drawnGaps.add(gap);
      const left = x(gap.start);
      const right = x(gap.start + gap.slots) - 2;
      context.globalAlpha = 1;
      context.fillStyle = palette.fail;
      context.fillRect(left, botY - 2.5, right - left, 5);
      context.fillRect(left, botY - botMax, 3, botMax * 2);
      // The strip's left end belongs to the lane's name.
      if (left > (small ? 60 : 130)) {
        context.fillRect(left, botStrip - strip / 2, 3, strip);
        context.font = `700 ${small ? 17 : 22}px ${getComputedStyle(canvas).fontFamily}`;
        context.textBaseline = "middle";
        const label = `${(gap.slots * FRAME_MS).toLocaleString("en-US")} ms`;
        context.fillText(label, left + 10, botStrip);
      }
    }
  }

  // Everything still to come, pushed back by any silence so far.
  const ended = engine.state.phase === "ended";
  for (let index = slots.length; !ended && x(index) < width; index += 1) {
    const seq = playout.next + index - slots.length;
    if (seq >= END) break;
    const bot = botIsSpeaking(seq);
    const level = loudness(seq);
    const alpha = playout.has(seq) ? BUFFERED : NOT_SENT;
    drawBar(x(index), callerY, callerMax, bot ? 0 : level, palette.caller, NOT_SENT);
    drawBar(x(index), botY, botMax, bot ? level : 0, palette.bot, alpha);
  }

  context.globalAlpha = 1;
  context.fillStyle = palette.bot;
  context.fillRect(Math.round(nowX) - 1, 0, 2, height);
}
