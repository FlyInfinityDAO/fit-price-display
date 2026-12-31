import test from "node:test";
import assert from "node:assert/strict";
import { traceAimPaths } from "./eight-ball-aim.js";

function stateWith(balls) {
  return { status: "active", ballInHand: false, balls };
}

function ball(number, x, y, potted = false) {
  return { number, x, y, potted };
}

test("the guide reaches the first object-ball contact and previews its outgoing path", () => {
  const state = stateWith([
    ball(0, 200, 250),
    ball(1, 400, 250)
  ]);
  const guide = traceAimPaths(state, 0);

  assert.equal(guide.firstContact?.ballNumber, 1);
  assert.ok(guide.primary.length > 0);
  assert.ok(Math.abs(guide.primary.at(-1).to.x - 376) < 0.1);
  assert.ok(guide.objectBall.length > 0);
  assert.ok(guide.objectBall[0].from.x > 400);
  assert.equal(guide.cueBall.length, 0, "A near head-on hit should not show a false cue deflection.");
});

test("a glancing object-ball hit previews both the target and cue-ball directions", () => {
  const state = stateWith([
    ball(0, 200, 250),
    ball(1, 400, 260)
  ]);
  const guide = traceAimPaths(state, 0);

  assert.equal(guide.firstContact?.ballNumber, 1);
  assert.ok(guide.objectBall.length > 0);
  assert.ok(guide.cueBall.length > 0);
  assert.ok(guide.cueBall[0].from.y < 250, "The cue ball should deflect away from the contact normal.");
});

test("the guide continues after a cushion reflection", () => {
  const state = stateWith([ball(0, 500, 200)]);
  const guide = traceAimPaths(state, -Math.PI / 2);

  assert.ok(guide.primary.length >= 2);
  assert.ok(Math.abs(guide.primary[0].to.y - 90) < 0.1);
  assert.ok(guide.primary[1].to.y > guide.primary[1].from.y);
  assert.equal(guide.firstContact, null);
});

test("a ball contact after a cushion bounce uses the reflected direction", () => {
  const state = stateWith([
    ball(0, 500, 200),
    ball(1, 500, 300)
  ]);
  const guide = traceAimPaths(state, -Math.PI / 2);

  assert.equal(guide.firstContact?.ballNumber, 1);
  assert.ok(guide.primary.length >= 2);
  assert.ok(guide.objectBall.length > 0);
  assert.ok(guide.objectBall[0].to.y > guide.objectBall[0].from.y);
});

test("a potted or missing cue ball produces no aim path", () => {
  assert.deepEqual(traceAimPaths(stateWith([ball(0, 200, 250, true)]), 0), {
    primary: [], objectBall: [], cueBall: [], firstContact: null
  });
  assert.deepEqual(traceAimPaths(stateWith([ball(1, 400, 250)]), 0), {
    primary: [], objectBall: [], cueBall: [], firstContact: null
  });
});
