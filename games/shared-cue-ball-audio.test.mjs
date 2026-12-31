import test from "node:test";
import assert from "node:assert/strict";
import { mapCueBallEvents } from "./shared-cue-ball-audio.js";

test("physics events are grouped into the animation frames that contain them", () => {
  const frames = mapCueBallEvents([
    { step: 0, type: "ball", strength: 0.35 },
    { step: 2, type: "ball", strength: 0.82 },
    { step: 3, type: "rail", strength: 0.4 },
    { step: 4, type: "pocket", strength: 0.6 },
    { step: 40, type: "unknown", strength: 1 }
  ], 4);

  assert.equal(frames.length, 4);
  assert.deepEqual(frames[0], { ball: 0, rail: 0, pocket: 0 });
  assert.deepEqual(frames[1], { ball: 0.82, rail: 0.4, pocket: 0 });
  assert.deepEqual(frames[2], { ball: 0, rail: 0, pocket: 0.6 });
  assert.deepEqual(frames[3], { ball: 0, rail: 0, pocket: 0 });
});

test("event mapping handles empty and invalid frame counts", () => {
  assert.deepEqual(mapCueBallEvents([], 0), []);
  assert.deepEqual(mapCueBallEvents(null, 3), [
    { ball: 0, rail: 0, pocket: 0 },
    { ball: 0, rail: 0, pocket: 0 },
    { ball: 0, rail: 0, pocket: 0 }
  ]);
});
