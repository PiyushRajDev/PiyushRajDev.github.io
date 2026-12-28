import assert from "node:assert/strict";
import { test } from "node:test";
import { Playout } from "./playout.ts";

const botFrom = (first: number) => (seq: number) => seq >= first;

test("plays frames in order, even when they arrive out of order", () => {
  const playout = new Playout<string>(botFrom(0));
  playout.push(1, "b");
  playout.push(0, "a");
  assert.deepEqual(playout.step(), { kind: "play", seq: 0, frame: "a" });
  assert.deepEqual(playout.step(), { kind: "play", seq: 1, frame: "b" });
});

test("holds its place while the bot is cut off, then resumes on the same frame", () => {
  const playout = new Playout<string>(botFrom(0));
  playout.push(0, "a");
  playout.step();
  assert.equal(playout.step().kind, "silence");
  assert.equal(playout.step().kind, "silence");
  playout.push(1, "b");
  assert.deepEqual(playout.step(), { kind: "play", seq: 1, frame: "b" });
});

test("does not stall the caller's turn when the server is gone", () => {
  const playout = new Playout<string>(botFrom(2));
  assert.equal(playout.step().kind, "unheard");
  assert.equal(playout.step().kind, "unheard");
  assert.deepEqual(playout.step(), { kind: "silence", seq: 2 });
});

test("ignores frames that arrive after their slot has passed", () => {
  const playout = new Playout<string>(botFrom(5));
  playout.step();
  playout.push(0, "late");
  assert.equal(playout.buffered, 0);
});
