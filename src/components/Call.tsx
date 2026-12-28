"use client";

import { useEffect, useRef, useState } from "react";
import { drawCall, readPalette, type Palette } from "@/call/draw";
import { CallEngine, initialState, type CallState } from "@/call/engine";
import { lines } from "@/call/recording";

/** Splits a line after the last whole word that has been heard. */
function splitHeard(text: string, heard: number) {
  if (heard >= 1) return [text, ""];
  const cut = text.lastIndexOf(" ", Math.floor(text.length * heard));
  return cut < 0 ? ["", text] : [text.slice(0, cut), text.slice(cut)];
}

export function Call() {
  const [state, setState] = useState<CallState>(initialState);
  const [engine] = useState(() => new CallEngine(setState));
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const running = state.phase === "live" || state.phase === "down";

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)");
    const scheme = window.matchMedia("(prefers-color-scheme: dark)");
    let palette: Palette | null = null;
    let frame = 0;

    const draw = () => {
      palette ??= readPalette(canvas);
      drawCall(canvas, engine, palette, reduced.matches);
      if (running) frame = requestAnimationFrame(draw);
    };
    const redraw = () => {
      palette = null;
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(draw);
    };

    draw();
    const resize = new ResizeObserver(redraw);
    resize.observe(canvas);
    scheme.addEventListener("change", redraw);
    window.addEventListener("schemechange", redraw);
    return () => {
      cancelAnimationFrame(frame);
      resize.disconnect();
      scheme.removeEventListener("change", redraw);
      window.removeEventListener("schemechange", redraw);
    };
  }, [engine, running, state.phase]);

  useEffect(() => {
    const onHide = () => {
      if (document.hidden) engine.hangUp("The call ended because you left the tab.");
    };
    document.addEventListener("visibilitychange", onHide);
    return () => {
      document.removeEventListener("visibilitychange", onHide);
      engine.dispose();
    };
  }, [engine]);

  const line = lines[state.line];
  const [heard, rest] = line ? splitHeard(line.text, state.heard) : ["", ""];

  return (
    <section className="call" aria-label="A voice call you can break">
      <div className="call__controls">
        {running ? (
          <>
            {/* One button that changes its job, so keyboard focus stays put. */}
            <button
              type="button"
              className={state.phase === "down" ? "button" : "button button--kill"}
              aria-disabled={state.phase === "live" && state.serverDown}
              onClick={() => (state.phase === "down" ? engine.bringUpServer() : engine.kill())}
            >
              {state.phase === "down" ? "Start a new server" : "Kill the server"}
            </button>
            {state.soundAvailable ? (
              <button
                type="button"
                className="button button--quiet"
                onClick={() => engine.setMuted(!state.muted)}
              >
                {state.muted ? "Turn sound on" : "Mute"}
              </button>
            ) : null}
            <button type="button" className="button button--quiet" onClick={() => engine.hangUp()}>
              Hang up
            </button>
          </>
        ) : (
          <>
            <button
              type="button"
              className="button"
              aria-disabled={state.phase === "loading"}
              onClick={() => void engine.start(false)}
            >
              {state.phase === "ended" ? "Call again" : "Start the call"}
            </button>
            <button
              type="button"
              className="button button--quiet"
              aria-disabled={state.phase === "loading"}
              onClick={() => void engine.start(true)}
            >
              Start without sound
            </button>
          </>
        )}
        <label className="call__standby">
          <input
            type="checkbox"
            checked={state.standby}
            onChange={(event) => engine.setStandby(event.target.checked)}
          />
          Keep a standby server
        </label>
      </div>

      <div className="call__lanes">
        <span className="call__name call__name--caller">Caller</span>
        <span className="call__name call__name--bot">Bot</span>
        <canvas ref={canvasRef} aria-hidden="true" />
      </div>

      <div className="call__below">
        <p className="call__caption" data-who={line?.who}>
          {line ? (
            <>
              {heard}
              <span className="call__unheard">{rest}</span>
            </>
          ) : (
            "Start the call, then kill the server while the bot is talking."
          )}
        </p>
        <p className="call__note" role="status" data-down={state.serverDown || undefined}>
          {state.note}
        </p>
      </div>

      <details className="call__how">
        <summary>What is really happening here</summary>
        <div>
          <p>
            The server is a web worker in your browser. It streams the bot’s voice in 20 ms frames
            and stays about 120 ms ahead. The kill button terminates its thread, so it can’t say
            goodbye.
          </p>
          <p>
            After 300 ms without a frame, the page declares it dead and asks the standby to continue
            from the next unplayed frame. The server keeps no call state, so any other server can
            take over. The silence you see is counted in your browser, not scripted.
          </p>
          <p>
            Two limits: there is no network between these servers, so a real call would take longer
            to recover, and both voices are pre-generated speech.
          </p>
          <h3>The full conversation</h3>
          <ol>
            {lines.map((entry) => (
              <li key={entry.from}>
                <b>{entry.who === "bot" ? "Bot" : "Caller"}:</b> {entry.text}
              </li>
            ))}
          </ol>
        </div>
      </details>
    </section>
  );
}
