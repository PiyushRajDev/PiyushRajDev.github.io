"use client";

import { useCallback, useEffect, useRef, type PointerEvent } from "react";
import type { Rgb } from "./solid";

const NAMES = ["board", "ground", "ink", "caller", "fail"] as const;
export type Colors = Record<(typeof NAMES)[number], Rgb>;

/** Reads the page's colours as numbers, whichever scheme is in use. */
function readColors(canvas: HTMLCanvasElement): Colors {
  const read = (name: string): Rgb => {
    canvas.style.color = `var(--${name})`;
    const [r, g, b] = getComputedStyle(canvas)
      .color.match(/[\d.]+/g)!
      .map(Number);
    return [r, g, b];
  };
  const colors = Object.fromEntries(NAMES.map((name) => [name, read(name)])) as Colors;
  canvas.style.color = "";
  return colors;
}

type Draw = (
  context: CanvasRenderingContext2D,
  width: number,
  height: number,
  colors: Colors,
) => boolean;

/**
 * Draws when something changed, and keeps going only while `draw` returns true.
 * Nothing runs while the scene is at rest.
 */
export function useScene(draw: Draw) {
  const ref = useRef<HTMLCanvasElement>(null);
  const drawRef = useRef(draw);
  const colorsRef = useRef<Colors | null>(null);
  const frameRef = useRef(0);

  const redraw = useCallback(() => {
    if (frameRef.current) return;
    const step = () => {
      frameRef.current = 0;
      const canvas = ref.current;
      const context = canvas?.getContext("2d");
      if (!canvas || !context) return;
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const [width, height] = [canvas.clientWidth, canvas.clientHeight];
      if (canvas.width !== Math.round(width * dpr) || canvas.height !== Math.round(height * dpr)) {
        canvas.width = Math.round(width * dpr);
        canvas.height = Math.round(height * dpr);
      }
      context.setTransform(dpr, 0, 0, dpr, 0, 0);
      context.clearRect(0, 0, width, height);
      colorsRef.current ??= readColors(canvas);
      if (drawRef.current(context, width, height, colorsRef.current)) {
        frameRef.current = requestAnimationFrame(step);
      }
    };
    frameRef.current = requestAnimationFrame(step);
  }, []);

  useEffect(() => {
    drawRef.current = draw;
    redraw();
  });

  useEffect(() => {
    const recolor = () => {
      colorsRef.current = null;
      redraw();
    };
    const resize = new ResizeObserver(redraw);
    if (ref.current) resize.observe(ref.current);
    const scheme = window.matchMedia("(prefers-color-scheme: dark)");
    scheme.addEventListener("change", recolor);
    window.addEventListener("schemechange", recolor);
    return () => {
      cancelAnimationFrame(frameRef.current);
      frameRef.current = 0;
      resize.disconnect();
      scheme.removeEventListener("change", recolor);
      window.removeEventListener("schemechange", recolor);
    };
  }, [redraw]);

  return { ref, redraw };
}

/** Drag sideways to turn a scene. */
export function useTurn(initial: number, limit: number, redraw: () => void) {
  const yaw = useRef(initial);
  const from = useRef<number | null>(null);
  return {
    yaw,
    handlers: {
      onPointerDown: (event: PointerEvent<HTMLCanvasElement>) => {
        event.currentTarget.setPointerCapture(event.pointerId);
        from.current = event.clientX;
      },
      onPointerMove: (event: PointerEvent<HTMLCanvasElement>) => {
        if (from.current === null) return;
        const next = yaw.current - (event.clientX - from.current) * 0.008;
        yaw.current = Math.max(initial - limit, Math.min(initial + limit, next));
        from.current = event.clientX;
        redraw();
      },
      onPointerUp: () => (from.current = null),
      onPointerCancel: () => (from.current = null),
    },
  };
}

export const prefersReducedMotion = () =>
  window.matchMedia("(prefers-reduced-motion: reduce)").matches;
