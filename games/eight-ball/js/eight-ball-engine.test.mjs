import test from "node:test";
import assert from "node:assert/strict";
import {
  createRackState, canPlaceCueBall, placeCueBall, simulateShot,
  applyShotOutcome, ballsRemaining, isSettled, POCKETS
} from "./eight-ball-engine.js";
import { displayPointToTable, getCanvasDimensions } from "./eight-ball-view.js";

test("rack creates one cue ball and fifteen numbered object balls", () => {
  const state = createRackState();
  assert.equal(state.balls.length, 16);
  assert.equal(state.balls.filter(ball => ball.number === 0).length, 1);
  assert.equal(state.balls.filter(ball => ball.number === 8).length, 1);
  assert.deepEqual(state.groups, [null, null]);
  assert.equal(state.breakPending, true);
});

test("cue ball placement rejects rails, pockets and occupied spots", () => {
  const state = createRackState();
  assert.equal(canPlaceCueBall(state, 20, 20), false);
  assert.equal(canPlaceCueBall(state, 695, 250), false);
  assert.equal(canPlaceCueBall(state, 78, 78), false);
  assert.equal(canPlaceCueBall(state, 92, 92), false);
  assert.equal(canPlaceCueBall(state, 245, 250), false);
  assert.equal(canPlaceCueBall(state, 300, 250), true);
  state.ballInHand = true;
  const placed = placeCueBall(state, 300, 250);
  assert.equal(placed.ok, true);
  assert.equal(placed.state.ballInHand, false);
  assert.equal(placed.state.balls.find(ball => ball.number === 0).x, 300);
});

test("shot simulation is deterministic and rejects malformed shots", () => {
  const state = createRackState();
  assert.equal(simulateShot(state, { angle: 0, power: 2 }).ok, false);
  const first = simulateShot(state, { angle: 0, power: 0.8 }, { captureFrames: true });
  const second = simulateShot(state, { angle: 0, power: 0.8 }, { captureFrames: true });
  assert.equal(first.ok, true);
  assert.deepEqual(first.state.balls, second.state.balls);
  assert.ok(first.ticks > 0 && first.ticks <= 600);
  assert.notEqual(first.firstContact, null, "A strong break must contact the rack.");
  assert.equal(isSettled(first.state), true, "The shot must complete only after the balls settle.");
  assert.ok(Array.isArray(first.potted));
  assert.ok(Array.isArray(first.events));
  assert.ok(first.events.some(event => event.type === "ball"), "The break should capture ball-contact audio events.");
});

test("a legal open-table shot assigns solids or stripes to the shooter", () => {
  const state = createRackState();
  state.breakPending = false;
  const next = structuredClone(state);
  next.balls.find(ball => ball.number === 1).potted = true;
  const outcome = applyShotOutcome(state, {
    state: next, firstContact: 1, potted: [{ number: 1, pocket: 0 }],
    cueScratch: false, railAfterContact: false
  }, 0, null);
  assert.equal(outcome.state.groups[0], "solid");
  assert.equal(outcome.state.groups[1], "stripe");
  assert.equal(outcome.state.turn, 0);
});

test("an early 8-ball ends the rack in favour of the opponent", () => {
  const state = createRackState();
  state.breakPending = false;
  state.groups = ["solid", "stripe"];
  const next = structuredClone(state);
  next.balls.find(ball => ball.number === 8).potted = true;
  const outcome = applyShotOutcome(state, {
    state: next, firstContact: 1, potted: [{ number: 8, pocket: 2 }],
    cueScratch: false, railAfterContact: true
  }, 0, 2);
  assert.equal(outcome.state.status, "finished");
  assert.equal(outcome.state.winner, 1);
  assert.equal(outcome.state.reason, "illegal-eight-ball");
});

test("a called-pocket 8-ball wins only after the group is cleared", () => {
  const state = createRackState();
  state.breakPending = false;
  state.groups = ["solid", "stripe"];
  for (const ball of state.balls) {
    if (ball.group === "solid") ball.potted = true;
  }
  const next = structuredClone(state);
  next.balls.find(ball => ball.number === 8).potted = true;
  const outcome = applyShotOutcome(state, {
    state: next, firstContact: 8, potted: [{ number: 8, pocket: 4 }],
    cueScratch: false, railAfterContact: true
  }, 0, 4);
  assert.equal(outcome.state.winner, 0);
  assert.equal(outcome.state.reason, "eight-ball-pocketed");
  assert.equal(ballsRemaining(state, "solid"), 0);
  assert.equal(POCKETS.length, 6);
});


test("an illegal break without a pocketed ball or four object balls reaching rails is a foul", () => {
  const state = createRackState();
  const outcome = applyShotOutcome(state, {
    state: structuredClone(state),
    firstContact: 1,
    potted: [],
    cueScratch: false,
    railAfterContact: false,
    railHits: []
  }, 0, null);
  assert.equal(outcome.foul, true);
  assert.equal(outcome.state.ballInHand, true);
  assert.equal(outcome.state.turn, 1);
  assert.equal(outcome.state.breakPending, false);
});

test("the 8-ball is re-spotted on a legal break instead of deciding the rack", () => {
  const state = createRackState();
  const next = structuredClone(state);
  next.balls.find(ball => ball.number === 8).potted = true;
  const outcome = applyShotOutcome(state, {
    state: next,
    firstContact: 1,
    potted: [{ number: 8, pocket: 2 }],
    cueScratch: false,
    railAfterContact: true,
    railHits: [1, 2, 3, 4]
  }, 0, null);
  const eight = outcome.state.balls.find(ball => ball.number === 8);
  assert.equal(outcome.foul, false);
  assert.equal(eight.potted, false);
  assert.equal(outcome.state.status, "active");
  assert.equal(outcome.state.turn, 1);
});


test("a cushion hit by the cue ball after first contact prevents a no-rail foul", () => {
  const state = createRackState();
  state.breakPending = false;
  state.groups = ["solid", "stripe"];
  const next = structuredClone(state);
  const outcome = applyShotOutcome(state, {
    state: next,
    firstContact: 1,
    potted: [],
    cueScratch: false,
    railAfterContact: true,
    railHits: []
  }, 0, null);
  assert.equal(outcome.foul, false);
  assert.equal(outcome.state.turn, 1);
  assert.equal(outcome.state.ballInHand, false);
});


test("portrait table maps touch coordinates back to the landscape pool engine", () => {
  assert.deepEqual(getCanvasDimensions(true), { width: 500, height: 1000 });
  assert.deepEqual(getCanvasDimensions(false), { width: 1000, height: 500 });
  assert.deepEqual(displayPointToTable(0, 0, true), { x: 0, y: 500 });
  assert.deepEqual(displayPointToTable(500, 1000, true), { x: 1000, y: 0 });
  assert.deepEqual(displayPointToTable(250, 500, true), { x: 500, y: 250 });
  assert.deepEqual(displayPointToTable(300, 180, false), { x: 300, y: 180 });
});
