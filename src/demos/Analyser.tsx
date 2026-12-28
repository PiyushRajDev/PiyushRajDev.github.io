"use client";

import { useEffect, useRef, useState } from "react";
import { TRAITS, repositoryWith, scoreRepository, type Trait } from "./score";
import { css, drawSolids, fillPath, mix, project, tube, type Camera, type Vec } from "./solid";
import { prefersReducedMotion, useScene, useTurn } from "./useScene";

const FLOOR = 0.045; // height of one point
const GAP = 0.07;
const radiusAt = (z: number) => 1.15 - z * 0.075;

export function Analyser() {
  const [traits, setTraits] = useState<ReadonlySet<Trait>>(new Set<Trait>(["ci", "cycles"]));
  const { total, dimensions } = scoreRepository(repositoryWith(traits));
  const shown = useRef<number[] | null>(null);
  const redrawRef = useRef<() => void>(() => undefined);
  const { yaw, handlers } = useTurn(0.35, 1.1, () => redrawRef.current());

  const { ref, redraw } = useScene((context, width, height, colors) => {
    const target = [...dimensions.map((dimension) => dimension.score), total];
    if (!shown.current || prefersReducedMotion()) shown.current = target;
    shown.current = shown.current.map((value, i) => {
      const left = target[i] - value;
      return Math.abs(left) < 0.05 ? target[i] : value + left * 0.14;
    });
    const values = shown.current;

    const camera: Camera = {
      yaw: yaw.current,
      pitch: 0.24,
      scale: height / 7.4,
      x: width * 0.62,
      y: height * 0.93,
    };
    const filled = mix(colors.board, colors.ink, 0.78);
    const empty = mix(colors.board, colors.ink, 0.14);

    let z = 0;
    const floors = dimensions.flatMap(({ max }, i) => {
      const [from, level, to] = [z, z + values[i] * FLOOR, z + max * FLOOR];
      z = to + GAP;
      const parts = [];
      if (level > from) parts.push(tube(radiusAt(from), radiusAt(level), from, level, filled));
      if (level < to) parts.push(tube(radiusAt(level), radiusAt(to), level, to, empty));
      return parts;
    });

    // The beam reaches as far as the score does.
    const lamp = z + 0.22;
    const reach = 0.4 + (values[6] / 100) * Math.min(5, camera.x / camera.scale - 0.4);
    const beam: Vec[] = [
      [-0.3, 0, lamp + 0.13],
      [-reach, 0, lamp + 0.13 + reach * 0.17],
      [-reach, 0, lamp - 0.13 - reach * 0.17],
      [-0.3, 0, lamp - 0.13],
    ];
    const corners = beam.map((point) => project(point, camera));
    const gradient = context.createLinearGradient(corners[0][0], 0, corners[1][0], 0);
    const light = mix(colors.ground, [255, 255, 255], 0.75);
    gradient.addColorStop(0, css(light, 1));
    gradient.addColorStop(1, css(light, 0));
    context.fillStyle = gradient;
    fillPath(context, corners);

    drawSolids(
      context,
      [
        ...floors,
        tube(0.36, 0.36, z, z + 0.44, light),
        tube(0.52, 0.02, z + 0.44, z + 0.86, filled),
      ],
      camera,
    );
    return values.some((value, i) => value !== target[i]);
  });
  useEffect(() => {
    redrawRef.current = redraw;
  }, [redraw]);

  const toggle = (trait: Trait) =>
    setTraits((current) => {
      const next = new Set(current);
      if (!next.delete(trait)) next.add(trait);
      return next;
    });

  return (
    <div className="demo analyser">
      <fieldset>
        <legend className="demo__label">Describe a repository</legend>
        {TRAITS.map(({ id, label }) => (
          <label key={id} className="check">
            <input type="checkbox" checked={traits.has(id)} onChange={() => toggle(id)} />
            {label}
          </label>
        ))}
      </fieldset>

      <div className="analyser__model">
        <canvas ref={ref} aria-hidden="true" {...handlers} />
        <p role="status">
          <b>{total}</b> <span>out of 100</span>
        </p>
      </div>

      <ol className="analyser__floors" reversed>
        {[...dimensions].reverse().map(({ name, score, max }) => (
          <li key={name}>
            <span>{name}</span>
            <b>
              {Math.round(score)}/{max}
            </b>
          </li>
        ))}
      </ol>
    </div>
  );
}
