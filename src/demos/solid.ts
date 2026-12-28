/**
 * A very small 3D renderer for flat-shaded solids on a 2D canvas: turn, tilt,
 * drop the faces that point away, shade the rest, draw far to near.
 * x goes right, y comes towards the viewer, z goes up.
 */
export type Vec = readonly [x: number, y: number, z: number];
export type Rgb = readonly [r: number, g: number, b: number];
export type Camera = { yaw: number; pitch: number; scale: number; x: number; y: number };

type Face = { points: Vec[]; normal: Vec };
export type Solid = { faces: Face[]; color: Rgb; centre: Vec; alpha?: number };

const LIGHT: Vec = [-0.5, 0.55, 0.67];

export const mix = (a: Rgb, b: Rgb, t: number): Rgb => [
  a[0] + (b[0] - a[0]) * t,
  a[1] + (b[1] - a[1]) * t,
  a[2] + (b[2] - a[2]) * t,
];

export const css = (color: Rgb, alpha = 1) => `rgb(${color.map(Math.round).join(" ")} / ${alpha})`;

export function box(x: number, y: number, z: number, w: number, d: number, h: number, color: Rgb) {
  const [a, b, c, e, f, g] = [x, x + w, y, y + d, z, z + h];
  const solid: Solid = {
    color,
    centre: [x + w / 2, y + d / 2, z + h / 2],
    faces: [
      {
        normal: [0, 0, 1],
        points: [
          [a, c, g],
          [b, c, g],
          [b, e, g],
          [a, e, g],
        ],
      },
      {
        normal: [0, 1, 0],
        points: [
          [a, e, f],
          [b, e, f],
          [b, e, g],
          [a, e, g],
        ],
      },
      {
        normal: [0, -1, 0],
        points: [
          [a, c, f],
          [b, c, f],
          [b, c, g],
          [a, c, g],
        ],
      },
      {
        normal: [-1, 0, 0],
        points: [
          [a, c, f],
          [a, e, f],
          [a, e, g],
          [a, c, g],
        ],
      },
      {
        normal: [1, 0, 0],
        points: [
          [b, c, f],
          [b, e, f],
          [b, e, g],
          [b, c, g],
        ],
      },
    ],
  };
  return solid;
}

/** An upright tube that can narrow towards the top. */
export function tube(r0: number, r1: number, z0: number, z1: number, color: Rgb, sides = 16) {
  const ring = (r: number, z: number) =>
    Array.from({ length: sides }, (_, i): Vec => {
      const angle = (i / sides) * Math.PI * 2;
      return [Math.cos(angle) * r, Math.sin(angle) * r, z];
    });
  const [bottom, top] = [ring(r0, z0), ring(r1, z1)];
  const faces: Face[] = bottom.map((point, i) => {
    const next = (i + 1) % sides;
    const angle = ((i + 0.5) / sides) * Math.PI * 2;
    return {
      normal: [Math.cos(angle), Math.sin(angle), 0],
      points: [point, bottom[next], top[next], top[i]],
    };
  });
  faces.push({ normal: [0, 0, 1], points: top });
  return { color, centre: [0, 0, (z0 + z1) / 2], faces } as Solid;
}

const turn = ([x, y, z]: Vec, yaw: number): Vec => [
  x * Math.cos(yaw) - y * Math.sin(yaw),
  x * Math.sin(yaw) + y * Math.cos(yaw),
  z,
];

export function project(point: Vec, camera: Camera): [x: number, y: number] {
  const [x, y, z] = turn(point, camera.yaw);
  return [
    camera.x + x * camera.scale,
    camera.y + (y * Math.sin(camera.pitch) - z * Math.cos(camera.pitch)) * camera.scale,
  ];
}

const depth = (point: Vec, { yaw, pitch }: Camera) => {
  const [, y, z] = turn(point, yaw);
  return y * Math.cos(pitch) + z * Math.sin(pitch);
};

export function fillPath(context: CanvasRenderingContext2D, points: [number, number][]) {
  context.beginPath();
  points.forEach(([x, y], i) => (i ? context.lineTo(x, y) : context.moveTo(x, y)));
  context.closePath();
  context.fill();
}

export function drawSolids(context: CanvasRenderingContext2D, solids: Solid[], camera: Camera) {
  const sorted = [...solids].sort((a, b) => depth(a.centre, camera) - depth(b.centre, camera));
  for (const { faces, color, alpha } of sorted) {
    for (const { points, normal } of faces) {
      const [nx, ny, nz] = turn(normal, camera.yaw);
      if (ny * Math.cos(camera.pitch) + nz * Math.sin(camera.pitch) <= 0) continue;
      const lit = Math.max(0, nx * LIGHT[0] + ny * LIGHT[1] + nz * LIGHT[2]);
      const shade = 0.66 + 0.36 * lit;
      const shaded = color.map((channel) => Math.min(255, channel * shade)) as unknown as Rgb;
      context.fillStyle = context.strokeStyle = css(shaded, alpha);
      context.lineWidth = 0.75;
      fillPath(
        context,
        points.map((point) => project(point, camera)),
      );
      if (alpha === undefined) context.stroke(); // hides the hairline between faces
    }
  }
}
