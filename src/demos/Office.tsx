"use client";

import { useEffect, useRef, useState, type KeyboardEvent } from "react";
import { ELEMENTS, HEIGHT, RoomServer, START, WIDTH, canStep, type Tile } from "./office";
import {
  box,
  css,
  drawSolids,
  fillPath,
  mix,
  project,
  type Camera,
  type Rgb,
  type Solid,
} from "./solid";
import { prefersReducedMotion, useScene, useTurn } from "./useScene";

const KEYS: Record<string, [dx: number, dy: number]> = {
  ArrowUp: [0, -1],
  w: [0, -1],
  ArrowLeft: [-1, 0],
  a: [-1, 0],
  ArrowDown: [0, 1],
  s: [0, 1],
  ArrowRight: [1, 0],
  d: [1, 0],
};

const PEOPLE: (Tile & { name: string })[] = [
  { x: 10, y: 3, name: "Karthik" },
  { x: 2, y: 4, name: "Meera" },
];

// Close to the colours of the real room: slate walls, wooden desks, green plants.
const MATERIAL = {
  slate: [92, 104, 124],
  wood: [172, 116, 66],
  leg: [112, 74, 44],
  leaf: [70, 140, 88],
  pot: [150, 96, 66],
  skin: [226, 186, 150],
  shirts: [
    [198, 140, 40],
    [40, 134, 134],
  ],
} satisfies Record<string, Rgb | Rgb[]>;

const person = (x: number, y: number, color: Rgb, head: Rgb): Solid[] => [
  box(x + 0.27, y + 0.3, 0, 0.46, 0.4, 0.62, color),
  box(x + 0.32, y + 0.34, 0.62, 0.36, 0.34, 0.34, head),
];

export function Office() {
  const [delay, setDelay] = useState(150);
  const [cheat, setCheat] = useState(false);
  const [note, setNote] = useState("Click the room, then use the arrow keys.");
  const [refused, setRefused] = useState(false);

  // Where this browser thinks you are, where the server says you are, and
  // where you are drawn while gliding between tiles.
  const local = useRef<Tile>({ ...START });
  const confirmed = useRef<Tile>({ ...START });
  const drawn = useRef<Tile>({ ...START });
  const server = useRef<RoomServer | null>(null);
  const timers = useRef(new Set<ReturnType<typeof setTimeout>>());
  const redrawRef = useRef<() => void>(() => undefined);
  const { yaw, handlers } = useTurn(-0.3, 0.55, () => redrawRef.current());

  const { ref, redraw } = useScene((context, width, height, colors) => {
    const camera: Camera = {
      yaw: yaw.current,
      pitch: 0.88,
      scale: Math.min(width / 14.6, height / 10.6),
      x: width / 2,
      y: height / 2 + height * 0.05,
    };
    const at = (x: number, y: number, z = 0) => project([x - WIDTH / 2, y - HEIGHT / 2, z], camera);
    const tile = ({ x, y }: Tile, color: string, inset = 0) => {
      context.fillStyle = color;
      const [a, b] = [inset, 1 - inset];
      fillPath(context, [at(x + a, y + a), at(x + b, y + a), at(x + b, y + b), at(x + a, y + b)]);
    };

    for (let y = 0; y < HEIGHT; y += 1) {
      for (let x = 0; x < WIDTH; x += 1) {
        tile({ x, y }, css(mix(colors.board, colors.ink, (x + y) % 2 ? 0.05 : 0.1)));
      }
    }
    // The server's version of you, until it catches up.
    const behind =
      confirmed.current.x !== local.current.x || confirmed.current.y !== local.current.y;
    if (behind) tile(confirmed.current, css(colors.caller, 0.35), 0.08);

    const glide = prefersReducedMotion() ? 1 : 0.22; // the same factor Metaspace uses
    const step = (from: number, to: number) =>
      Math.abs(to - from) < 0.01 ? to : from + (to - from) * glide;
    drawn.current = {
      x: step(drawn.current.x, local.current.x),
      y: step(drawn.current.y, local.current.y),
    };

    const solids = ELEMENTS.flatMap(({ x, y, type }): Solid[] => {
      if (type === "desk")
        return [
          box(x + 0.06, y + 0.14, 0.34, 0.88, 0.72, 0.1, MATERIAL.wood),
          box(x + 0.14, y + 0.22, 0, 0.72, 0.56, 0.34, MATERIAL.leg),
        ];
      if (type === "plant")
        return [
          box(x + 0.32, y + 0.32, 0, 0.36, 0.36, 0.26, MATERIAL.pot),
          box(x + 0.22, y + 0.22, 0.26, 0.56, 0.56, 0.6, MATERIAL.leaf),
        ];
      return [box(x, y, 0, 1, 1, y === HEIGHT - 1 ? 0.3 : 0.95, MATERIAL.slate)];
    });
    solids.push(
      ...PEOPLE.flatMap(({ x, y }, i) => person(x, y, MATERIAL.shirts[i], MATERIAL.skin)),
      ...person(drawn.current.x, drawn.current.y, colors.caller, MATERIAL.skin),
    );
    const centred = solids.map((solid) => ({
      ...solid,
      centre: [solid.centre[0] - WIDTH / 2, solid.centre[1] - HEIGHT / 2, solid.centre[2]] as const,
      faces: solid.faces.map((face) => ({
        ...face,
        points: face.points.map(([x, y, z]) => [x - WIDTH / 2, y - HEIGHT / 2, z] as const),
      })),
    }));
    drawSolids(context, centred, camera);

    context.font = `600 ${width < 500 ? 13 : 15}px ${getComputedStyle(context.canvas).fontFamily}`;
    context.textAlign = "center";
    context.fillStyle = css(colors.ink);
    for (const { x, y, name } of [...PEOPLE, { ...drawn.current, name: "You" }]) {
      const [left, top] = at(x + 0.5, y + 0.5, 1.12);
      context.fillText(name, left, top);
    }
    return drawn.current.x !== local.current.x || drawn.current.y !== local.current.y;
  });

  useEffect(() => {
    redrawRef.current = redraw;
  }, [redraw]);

  useEffect(() => {
    const pending = timers.current;
    return () => pending.forEach(clearTimeout);
  }, []);

  const later = (run: () => void) => {
    const timer = setTimeout(() => {
      timers.current.delete(timer);
      run();
    }, delay);
    timers.current.add(timer);
  };

  const move = (dx: number, dy: number) => {
    const to = { x: local.current.x + dx, y: local.current.y + dy };
    if (!cheat && Math.abs(dx) + Math.abs(dy) === 1 && !canStep(to)) return;
    local.current = to; // draw first, ask later
    redraw();
    later(() => {
      server.current ??= new RoomServer();
      const reply = server.current.move(to);
      later(() => {
        confirmed.current = { x: reply.x, y: reply.y };
        if (reply.refused) {
          local.current = { ...confirmed.current };
          setNote(`The server refused: ${reply.refused}. It sent you back.`);
        } else {
          setNote("The server agreed with your last step.");
        }
        setRefused(Boolean(reply.refused));
        redraw();
      });
    });
  };

  const onKeyDown = (event: KeyboardEvent) => {
    const direction = KEYS[event.key];
    if (!direction) return;
    event.preventDefault();
    move(...direction);
  };

  return (
    <div className="demo office">
      <canvas
        ref={ref}
        tabIndex={0}
        role="application"
        aria-label="A small office. Move with the arrow keys."
        onKeyDown={onKeyDown}
        {...handlers}
      />
      <p className="demo__status" role="status" data-failed={refused || undefined}>
        {note}
      </p>
      <div className="office__controls">
        <div className="office__pad" role="group" aria-label="Move">
          <button type="button" onClick={() => move(-1, 0)}>
            Left
          </button>
          <button type="button" onClick={() => move(0, -1)}>
            Up
          </button>
          <button type="button" onClick={() => move(0, 1)}>
            Down
          </button>
          <button type="button" onClick={() => move(1, 0)}>
            Right
          </button>
        </div>
        <button
          type="button"
          className="button button--quiet"
          onClick={() => move(local.current.x > 6 ? -3 : 3, 0)}
        >
          Try to teleport
        </button>
        <label className="check">
          <input
            type="checkbox"
            checked={cheat}
            onChange={(event) => setCheat(event.target.checked)}
          />
          Cheat: ignore walls
        </label>
        <label className="office__delay">
          Network delay
          <select value={delay} onChange={(event) => setDelay(Number(event.target.value))}>
            <option value={20}>20 ms each way</option>
            <option value={150}>150 ms each way</option>
            <option value={600}>600 ms each way</option>
          </select>
        </label>
      </div>
    </div>
  );
}
