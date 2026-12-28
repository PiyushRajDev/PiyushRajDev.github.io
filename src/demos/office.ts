export type Kind = "wall" | "desk" | "plant";
export type Tile = { x: number; y: number };
export type Element = Tile & { type: Kind };
export type Reply = Tile & { refused?: string };

export const WIDTH = 13;
export const HEIGHT = 8;
export const START: Tile = { x: 6, y: 4 };

const wall = (x: number, y: number): Element => ({ x, y, type: "wall" });
const range = (from: number, to: number) =>
  Array.from({ length: to - from + 1 }, (_, i) => from + i);

export const ELEMENTS: readonly Element[] = [
  ...range(0, WIDTH - 1).map((x) => wall(x, 0)),
  ...range(1, HEIGHT - 1).flatMap((y) => [wall(0, y), wall(WIDTH - 1, y)]),
  ...range(1, WIDTH - 2)
    .filter((x) => x !== 6)
    .map((x) => wall(x, HEIGHT - 1)),
  ...range(1, 3).map((y) => wall(8, y)),
  { x: 3, y: 2, type: "desk" },
  { x: 4, y: 2, type: "desk" },
  { x: 3, y: 5, type: "desk" },
  { x: 4, y: 5, type: "desk" },
  { x: 10, y: 5, type: "desk" },
  { x: 1, y: 1, type: "plant" },
  { x: 11, y: 1, type: "plant" },
];

/** Plants can be walked through. Walls and desks can't. */
export const elementAt = ({ x, y }: Tile) =>
  ELEMENTS.find((element) => element.type !== "plant" && element.x === x && element.y === y);

const isInside = ({ x, y }: Tile) => x >= 0 && x < WIDTH && y >= 0 && y < HEIGHT;

/**
 * The move check from metaspace/apps/backend/src/ws/wsHandler.ts. The browser
 * has already drawn the step, so a refusal answers with the real position.
 */
export class RoomServer {
  position: Tile = { ...START };

  move(to: Tile): Reply {
    const { position } = this;
    const steps = Math.abs(to.x - position.x) + Math.abs(to.y - position.y);
    if (steps > 1) return { ...position, refused: `that is ${steps} tiles in one step` };
    if (!isInside(to)) return { ...position, refused: "that is outside the map" };
    const obstacle = elementAt(to);
    if (obstacle) return { ...position, refused: `there is a ${obstacle.type} there` };
    this.position = { x: to.x, y: to.y };
    return { ...this.position };
  }
}

export const canStep = (to: Tile) => isInside(to) && !elementAt(to);
