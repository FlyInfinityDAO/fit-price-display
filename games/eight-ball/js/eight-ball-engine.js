export const TABLE = Object.freeze({ width: 1000, height: 500, minX: 78, maxX: 922, minY: 78, maxY: 422 });
export const BALL_RADIUS = 12;
export const POCKET_RADIUS = 25;
export const POCKETS = Object.freeze([
  { id: 0, name: "top-left", x: 78, y: 78 },
  { id: 1, name: "top-middle", x: 500, y: 78 },
  { id: 2, name: "top-right", x: 922, y: 78 },
  { id: 3, name: "bottom-left", x: 78, y: 422 },
  { id: 4, name: "bottom-middle", x: 500, y: 422 },
  { id: 5, name: "bottom-right", x: 922, y: 422 }
]);

const COLORS = Object.freeze({
  1: "#f4d21f", 2: "#2671d8", 3: "#d92732", 4: "#6d3dbb",
  5: "#ed7b22", 6: "#27854d", 7: "#7d2838", 8: "#171717",
  9: "#f4d21f", 10: "#2671d8", 11: "#d92732", 12: "#6d3dbb",
  13: "#ed7b22", 14: "#27854d", 15: "#7d2838"
});
const MAX_STEPS = 600;
const STEP = 1 / 60;
const FRICTION = 0.986;
const RAIL_RESTITUTION = 0.82;
const BALL_RESTITUTION = 0.965;
const STOP_SPEED = 1.5;
const MAX_POWER_SPEED = 700;

export function ballColor(number) {
  return COLORS[number] || "#f4f4f4";
}

function makeBall(number, x, y) {
  return {
    id: number === 0 ? "cue" : String(number),
    number,
    x,
    y,
    vx: 0,
    vy: 0,
    potted: false,
    group: number === 0 ? "cue" : number === 8 ? "eight" : number <= 7 ? "solid" : "stripe"
  };
}

export function createRackState() {
  const balls = [makeBall(0, 245, 250)];
  const rackNumbers = [1, 9, 2, 3, 8, 10, 11, 4, 12, 5, 6, 13, 7, 14, 15];
  let cursor = 0;
  const startX = 695;
  for (let row = 0; row < 5; row += 1) {
    for (let col = 0; col <= row; col += 1) {
      const number = rackNumbers[cursor++];
      balls.push(makeBall(
        number,
        startX + row * BALL_RADIUS * 1.83,
        250 + (col - row / 2) * BALL_RADIUS * 2.08
      ));
    }
  }
  return {
    version: 1,
    status: "active",
    turn: 0,
    players: [null, null],
    groups: [null, null],
    balls,
    breakPending: true,
    ballInHand: false,
    winner: null,
    reason: "",
    moveNumber: 0,
    lastShot: null,
    createdAt: Date.now()
  };
}

export function cloneState(state) {
  return {
    ...state,
    players: [...(state.players || [null, null])],
    groups: [...(state.groups || [null, null])],
    balls: (state.balls || []).map(ball => ({ ...ball })),
    lastShot: state.lastShot ? { ...state.lastShot, potted: [...(state.lastShot.potted || [])] } : null
  };
}

export function canPlaceCueBall(state, x, y) {
  if (!Number.isFinite(x) || !Number.isFinite(y)) return false;
  if (x < TABLE.minX + BALL_RADIUS || x > TABLE.maxX - BALL_RADIUS ||
      y < TABLE.minY + BALL_RADIUS || y > TABLE.maxY - BALL_RADIUS) return false;
  const clearance = BALL_RADIUS * 2.04;
  const ballClear = state.balls.every(ball => ball.potted ||
    Math.hypot(ball.x - x, ball.y - y) >= clearance);
  const pocketClear = POCKETS.every(pocket =>
    Math.hypot(pocket.x - x, pocket.y - y) >= POCKET_RADIUS + BALL_RADIUS
  );
  return ballClear && pocketClear;
}

export function placeCueBall(state, x, y) {
  if (!state.ballInHand || !canPlaceCueBall(state, x, y)) return { ok: false, state };
  const next = cloneState(state);
  const cue = next.balls.find(ball => ball.number === 0);
  if (!cue) return { ok: false, state };
  cue.x = x;
  cue.y = y;
  cue.vx = 0;
  cue.vy = 0;
  cue.potted = false;
  next.ballInHand = false;
  return { ok: true, state: next };
}

function nearestPocket(x, y) {
  let selected = null;
  let best = Infinity;
  for (const pocket of POCKETS) {
    const distance = Math.hypot(x - pocket.x, y - pocket.y);
    if (distance < best) {
      selected = pocket;
      best = distance;
    }
  }
  return best <= POCKET_RADIUS + BALL_RADIUS * 0.9 ? selected : null;
}

function stopBall(ball) {
  ball.vx = 0;
  ball.vy = 0;
}

function collide(a, b, onImpact = null) {
  const dx = b.x - a.x;
  const dy = b.y - a.y;
  const minDistance = BALL_RADIUS * 2;
  const distanceSquared = dx * dx + dy * dy;
  if (distanceSquared <= 0 || distanceSquared >= minDistance * minDistance) return false;
  const distance = Math.sqrt(distanceSquared);
  const nx = dx / distance;
  const ny = dy / distance;
  const overlap = minDistance - distance;
  a.x -= nx * overlap * 0.5;
  a.y -= ny * overlap * 0.5;
  b.x += nx * overlap * 0.5;
  b.y += ny * overlap * 0.5;
  const relative = (b.vx - a.vx) * nx + (b.vy - a.vy) * ny;
  if (relative < 0) {
    if (typeof onImpact === "function") onImpact(-relative);
    const impulse = -(1 + BALL_RESTITUTION) * relative * 0.5;
    a.vx -= impulse * nx;
    a.vy -= impulse * ny;
    b.vx += impulse * nx;
    b.vy += impulse * ny;
  }
  return true;
}

function snapshotBalls(balls) {
  return balls.map(ball => ({
    number: ball.number, x: ball.x, y: ball.y,
    vx: ball.vx, vy: ball.vy, potted: ball.potted
  }));
}

/**
 * Predicts a shot with a fixed-step, deterministic 2-D simulation.
 * The Worker calls this without frame capture; the browser can capture frames for animation.
 */
export function simulateShot(sourceState, action, options = {}) {
  const state = cloneState(sourceState);
  const cue = state.balls.find(ball => ball.number === 0);
  const angle = Number(action?.angle);
  const power = Number(action?.power);
  if (!cue || cue.potted || state.ballInHand ||
      !Number.isFinite(angle) || !Number.isFinite(power) ||
      power < 0.08 || power > 1) {
    return { ok: false, error: "The cue ball or shot parameters are invalid.", state };
  }

  cue.vx = Math.cos(angle) * MAX_POWER_SPEED * power;
  cue.vy = Math.sin(angle) * MAX_POWER_SPEED * power;

  let firstContact = null;
  let railAfterContact = false;
  const railHits = new Set();
  let cueScratch = false;
  let ticks = 0;
  const potted = [];
  const frames = options.captureFrames ? [snapshotBalls(state.balls)] : null;
  const events = options.captureFrames ? [] : null;

  for (let step = 0; step < MAX_STEPS; step += 1) {
    let moving = false;
    ticks = step + 1;

    for (const ball of state.balls) {
      if (ball.potted) continue;
      ball.x += ball.vx * STEP;
      ball.y += ball.vy * STEP;

      const pocket = nearestPocket(ball.x, ball.y);
      if (pocket) {
        if (events) events.push({ step, type: "pocket", strength: Math.min(1, Math.hypot(ball.vx, ball.vy) / MAX_POWER_SPEED) });
        ball.potted = true;
        stopBall(ball);
        if (ball.number === 0) cueScratch = true;
        else potted.push({ number: ball.number, pocket: pocket.id });
        continue;
      }

      let railHit = false;
      const railSpeed = Math.hypot(ball.vx, ball.vy);
      if (ball.x < TABLE.minX + BALL_RADIUS) {
        ball.x = TABLE.minX + BALL_RADIUS;
        ball.vx = Math.abs(ball.vx) * RAIL_RESTITUTION;
        railHit = true;
      } else if (ball.x > TABLE.maxX - BALL_RADIUS) {
        ball.x = TABLE.maxX - BALL_RADIUS;
        ball.vx = -Math.abs(ball.vx) * RAIL_RESTITUTION;
        railHit = true;
      }
      if (ball.y < TABLE.minY + BALL_RADIUS) {
        ball.y = TABLE.minY + BALL_RADIUS;
        ball.vy = Math.abs(ball.vy) * RAIL_RESTITUTION;
        railHit = true;
      } else if (ball.y > TABLE.maxY - BALL_RADIUS) {
        ball.y = TABLE.maxY - BALL_RADIUS;
        ball.vy = -Math.abs(ball.vy) * RAIL_RESTITUTION;
        railHit = true;
      }
      if (railHit && events) events.push({ step, type: "rail", strength: Math.min(1, railSpeed / MAX_POWER_SPEED) });
      if (railHit && firstContact !== null) {
        railAfterContact = true;
        if (ball.number !== 0) railHits.add(ball.number);
      }

      ball.vx *= FRICTION;
      ball.vy *= FRICTION;
      if (Math.hypot(ball.vx, ball.vy) < STOP_SPEED) stopBall(ball);
      if (ball.vx !== 0 || ball.vy !== 0) moving = true;
    }

    for (let i = 0; i < state.balls.length; i += 1) {
      const a = state.balls[i];
      if (a.potted) continue;
      for (let j = i + 1; j < state.balls.length; j += 1) {
        const b = state.balls[j];
        if (b.potted) continue;
        if (collide(a, b, impact => {
          if (events) events.push({ step, type: "ball", strength: Math.min(1, impact / MAX_POWER_SPEED) });
        })) {
          if (firstContact === null && (a.number === 0 || b.number === 0)) {
            firstContact = a.number === 0 ? b.number : a.number;
          }
          if (firstContact !== null && (a.number !== 0 || b.number !== 0)) {
            if (a.number !== 0 && b.number !== 0) railAfterContact = railAfterContact || false;
          }
          moving = true;
        }
      }
    }

    if (frames && (step % 4 === 3 || !moving)) frames.push(snapshotBalls(state.balls));
    if (!moving) break;
  }

  // A scratched cue ball is returned to the kitchen for a ball-in-hand placement.
  if (cueScratch) {
    cue.potted = false;
    cue.x = 245;
    cue.y = 250;
    stopBall(cue);
  }
  for (const ball of state.balls) {
    if (ball.potted) stopBall(ball);
    else if (Math.hypot(ball.vx, ball.vy) < STOP_SPEED) stopBall(ball);
  }

  return {
    ok: true,
    state,
    firstContact,
    railAfterContact,
    cueScratch,
    potted,
    railHits: [...railHits],
    ticks,
    frames,
    events: events || []
  };
}

function groupRemaining(state, group) {
  if (!group) return 7;
  return state.balls.filter(ball => ball.number > 0 && ball.number !== 8 &&
    ball.group === group && !ball.potted).length;
}

/**
 * Applies standard 8-ball turn, group, foul and 8-ball decisions to an authoritative shot.
 * The 8-ball uses a called-pocket house rule: the player must select the pocket before shooting.
 */
export function applyShotOutcome(sourceState, shot, shooterIndex, calledPocket = null) {
  const state = cloneState(shot.state);
  const opponentIndex = shooterIndex === 0 ? 1 : 0;
  const shooterGroupBefore = state.groups[shooterIndex];
  const pottedNumbers = (shot.potted || []).map(item => item.number);
  const eight = (shot.potted || []).find(item => item.number === 8);
  const ownBallsBefore = shooterGroupBefore ? groupRemaining(sourceState, shooterGroupBefore) : null;

  const wrongFirstContact = !sourceState.breakPending && (
    shot.firstContact === null ||
    (!shooterGroupBefore && shot.firstContact === 8) ||
    (shooterGroupBefore && shot.firstContact !== 8 &&
      state.balls.find(ball => ball.number === shot.firstContact)?.group !== shooterGroupBefore) ||
    (shot.firstContact === 8 && ownBallsBefore > 0)
  );
  const noRailOrPocket = shot.firstContact !== null &&
    pottedNumbers.length === 0 && !shot.railAfterContact;
  const foul = !!shot.cueScratch || wrongFirstContact || (noRailOrPocket && !sourceState.breakPending);

  if (sourceState.breakPending) {
    if (eight) {
      const respotted = state.balls.find(ball => ball.number === 8);
      if (respotted) {
        respotted.potted = false;
        respotted.x = 500 + BALL_RADIUS * 1.83 * 2;
        respotted.y = 250;
        stopBall(respotted);
      }
    }
    const nonEightPots = (shot.potted || []).filter(item => item.number !== 8);
    const breakFoul = !!shot.cueScratch || shot.firstContact === null ||
      (pottedNumbers.length === 0 && (shot.railHits || []).length < 4);
    state.breakPending = false;
    state.ballInHand = breakFoul;
    if (breakFoul) {
      const cueBall = state.balls.find(ball => ball.number === 0);
      if (cueBall) {
        cueBall.potted = true;
        stopBall(cueBall);
      }
    }
    state.turn = breakFoul ? opponentIndex :
      (nonEightPots.length > 0 ? shooterIndex : opponentIndex);
    state.lastShot = {
      potted: nonEightPots.map(item => item.number),
      firstContact: shot.firstContact,
      foul: breakFoul
    };
    return {
      state,
      foul: breakFoul,
      continueTurn: !breakFoul && nonEightPots.length > 0,
      message: breakFoul ? "Illegal break. Your opponent has ball in hand." :
        eight ? "The 8-ball is re-spotted after the break." :
        nonEightPots.length ? "A ball was pocketed on the break. Continue." : "Break complete."
    };
  }

  if (eight) {
    const pocketMatches = Number.isInteger(calledPocket) && eight.pocket === calledPocket;
    const legalEight = !foul && !!shooterGroupBefore && ownBallsBefore === 0 && pocketMatches;
    state.status = "finished";
    state.winner = legalEight ? shooterIndex : opponentIndex;
    state.reason = legalEight ? "eight-ball-pocketed" : "illegal-eight-ball";
    state.ballInHand = false;
    state.breakPending = false;
    state.turn = legalEight ? shooterIndex : opponentIndex;
    return {
      state,
      foul: !legalEight,
      continueTurn: false,
      message: legalEight ? "Eight ball pocketed in the called pocket." :
        "The 8-ball was pocketed before a legal finish."
    };
  }

  if (!foul && !state.groups[shooterIndex]) {
    const firstGroupBall = (shot.potted || []).find(item => item.number !== 8);
    if (firstGroupBall) {
      const ball = state.balls.find(item => item.number === firstGroupBall.number);
      if (ball) {
        const group = ball.group;
        state.groups[shooterIndex] = group;
        state.groups[opponentIndex] = group === "solid" ? "stripe" : "solid";
      }
    }
  }

  const shooterGroup = state.groups[shooterIndex];
  const ownPotted = (shot.potted || []).some(item => {
    const ball = state.balls.find(candidate => candidate.number === item.number);
    return ball && shooterGroup && ball.group === shooterGroup;
  });

  if (foul) {
    state.turn = opponentIndex;
    state.ballInHand = true;
    const cueBall = state.balls.find(ball => ball.number === 0);
    if (cueBall) {
      cueBall.potted = true;
      stopBall(cueBall);
    }
  } else {
    state.turn = ownPotted ? shooterIndex : opponentIndex;
    state.ballInHand = false;
  }
  state.lastShot = {
    potted: pottedNumbers,
    firstContact: shot.firstContact,
    foul,
    calledPocket: Number.isInteger(calledPocket) ? calledPocket : null
  };

  return {
    state,
    foul,
    continueTurn: !foul && ownPotted,
    message: foul ? "Foul. Your opponent has ball in hand." :
      ownPotted ? "You pocketed one of your balls. Shoot again." : "Turn passed to your opponent."
  };
}

export function ballsRemaining(state, group) {
  return groupRemaining(state, group);
}

export function isSettled(state) {
  return state.balls.every(ball => ball.potted || Math.hypot(ball.vx, ball.vy) < STOP_SPEED);
}
