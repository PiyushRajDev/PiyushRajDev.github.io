import assert from "node:assert/strict";
import { test } from "node:test";
import { RoomServer, START } from "./office.ts";
import { repositoryWith, scoreRepository, type Trait } from "./score.ts";
import { Backend, distance, search } from "./shop.ts";
import { groupListeners } from "./vak.ts";

test("Vāk: listeners who share a language and voice share one group", () => {
  const groups = groupListeners([
    { id: "a", language: "ta-IN", voice: "v1" },
    { id: "b", language: "kn-IN", voice: "v1" },
    { id: "c", language: "ta-IN", voice: "v1" },
    { id: "d", language: "ta-IN", voice: "v2" },
  ]);
  assert.deepEqual(
    groups.map((group) => group.participantIds),
    [["a", "c"], ["b"], ["d"]],
  );
});

test("StyleSense: search forgives typos but not everything", () => {
  assert.equal(distance("saere", "saree"), 1);
  assert.equal(search("sneekers")[0].id, "sneakers");
  assert.equal(search("saere")[0].id, "saree");
  assert.deepEqual(search("microwave"), []);
});

test("StyleSense: reads wait behind a blocking read only on a shared connection", async () => {
  const time = async (shared: boolean) => {
    const backend = new Backend(shared, () => undefined, 120);
    await new Promise((resolve) => setTimeout(resolve, 10));
    const { ms } = await backend.readTrending();
    backend.stop();
    return ms;
  };
  assert.ok((await time(false)) < 20);
  assert.ok((await time(true)) > 80);
});

test("StyleSense: an event reaches the trending list with its weight", async () => {
  let updated: () => void;
  const done = new Promise<void>((resolve) => (updated = resolve));
  const backend = new Backend(false, () => updated());
  await backend.publish({ type: "add_to_cart", productId: "saree" });
  await done;
  assert.deepEqual((await backend.readTrending()).rows, [{ id: "saree", score: 5 }]);
  backend.stop();
});

test("SkillLighthouse: the same repository always gets the same score", () => {
  const good = new Set<Trait>(["tests", "ci", "functions", "cycles", "commits", "docker"]);
  assert.deepEqual(scoreRepository(repositoryWith(good)), scoreRepository(repositoryWith(good)));
  assert.ok(
    scoreRepository(repositoryWith(new Set([...good, "fork"]))).total <
      scoreRepository(repositoryWith(good)).total,
  );
});

test("Metaspace: the server refuses walls and teleports, and answers with the real position", () => {
  const server = new RoomServer();
  assert.match(server.move({ x: START.x + 3, y: START.y }).refused!, /3 tiles/);
  assert.deepEqual(server.position, START);
  server.move({ x: 7, y: 4 });
  server.move({ x: 7, y: 3 });
  const reply = server.move({ x: 8, y: 3 });
  assert.match(reply.refused!, /wall/);
  assert.deepEqual([reply.x, reply.y], [7, 3]);
});
