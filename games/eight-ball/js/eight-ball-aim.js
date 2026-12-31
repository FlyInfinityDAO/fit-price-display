import {
  BALL_RADIUS, POCKET_RADIUS, POCKETS, TABLE
} from "./eight-ball-engine.js";

const BALL_RESTITUTION = 0.965;
const RAY_EPSILON = 0.0001;
const MAX_GUIDE_DISTANCE = TABLE.width + TABLE.height;

function unitVector(vector) {
  const length = Math.hypot(vector.x, vector.y);
  if (!Number.isFinite(length) || length < RAY_EPSILON) return null;
  return { x: vector.x / length, y: vector.y / length };
}

function rayCircleDistance(origin, direction, center, radius) {
  const ox = center.x - origin.x;
  const oy = center.y - origin.y;
  const c = ox * ox + oy * oy - radius * radius;
  if (c <= 0) return 0;

  const projection = ox * direction.x + oy * direction.y;
  if (projection <= 0) return null;
  const discriminant = projection * projection - c;
  if (discriminant < 0) return null;
  const distance = projection - Math.sqrt(discriminant);
  return distance >= 0 ? distance : null;
}

function nextRayEvent(origin, direction, balls, ignoredNumbers) {
  let nearest = null;
  const consider = event => {
    if (event.distance === null || !Number.isFinite(event.distance) ||
        event.distance < 0) return;
    if (!nearest || event.distance < nearest.distance) nearest = event;
  };

  const minX = TABLE.minX + BALL_RADIUS;
  const maxX = TABLE.maxX - BALL_RADIUS;
  const minY = TABLE.minY + BALL_RADIUS;
  const maxY = TABLE.maxY - BALL_RADIUS;
  const xDistance = direction.x > RAY_EPSILON
    ? (maxX - origin.x) / direction.x
    : direction.x < -RAY_EPSILON
      ? (minX - origin.x) / direction.x
      : Infinity;
  const yDistance = direction.y > RAY_EPSILON
    ? (maxY - origin.y) / direction.y
    : direction.y < -RAY_EPSILON
      ? (minY - origin.y) / direction.y
      : Infinity;
  const railDistance = Math.min(
    xDistance >= 0 ? xDistance : Infinity,
    yDistance >= 0 ? yDistance : Infinity
  );
  if (Number.isFinite(railDistance)) {
    const axes = [];
    if (Math.abs(xDistance - railDistance) < 0.01) axes.push("x");
    if (Math.abs(yDistance - railDistance) < 0.01) axes.push("y");
    consider({ type: "rail", distance: railDistance, axes });
  }

  const pocketRadius = POCKET_RADIUS + BALL_RADIUS * 0.9;
  for (const pocket of POCKETS) {
    const distance = rayCircleDistance(origin, direction, pocket, pocketRadius);
    consider({ type: "pocket", distance, pocket });
  }

  for (const ball of balls) {
    if (ball.potted || ignoredNumbers.has(ball.number)) continue;
    const distance = rayCircleDistance(
      origin, direction, ball, BALL_RADIUS * 2
    );
    consider({ type: "ball", distance, ball });
  }

  return nearest;
}

function tracePath({
  start, direction, balls, ignoredNumbers, maxSegments = 4,
  displayStart = null
}) {
  const segments = [];
  let origin = { x: start.x, y: start.y };
  let vector = unitVector(direction);
  let event = null;

  if (!vector) return { segments, event: null, direction: null };
  for (let index = 0; index < maxSegments; index += 1) {
    event = nextRayEvent(origin, vector, balls, ignoredNumbers);
    const distance = event ? event.distance : MAX_GUIDE_DISTANCE;
    const end = {
      x: origin.x + vector.x * distance,
      y: origin.y + vector.y * distance
    };
    const from = index === 0 && displayStart
      ? displayStart
      : { x: origin.x, y: origin.y };
    if (Math.hypot(end.x - from.x, end.y - from.y) > RAY_EPSILON) {
      segments.push({ from, to: end, type: event?.type || "limit" });
    }

    if (!event || event.type !== "rail") break;
    if (event.axes.includes("x")) vector.x *= -1;
    if (event.axes.includes("y")) vector.y *= -1;
    origin = {
      x: end.x + vector.x * 0.05,
      y: end.y + vector.y * 0.05
    };
  }

  return { segments, event, direction: vector };
}

/**
 * Builds a visual-only aim preview using the table's ball, cushion and pocket geometry.
 * It does not mutate game state or alter the authoritative shot simulation.
 */
export function traceAimPaths(state, angle, options = {}) {
  const balls = Array.isArray(state?.balls) ? state.balls : [];
  const cue = balls.find(ball => ball.number === 0 && !ball.potted);
  const empty = { primary: [], objectBall: [], cueBall: [], firstContact: null };
  if (!cue || !Number.isFinite(Number(angle))) return empty;

  const direction = { x: Math.cos(Number(angle)), y: Math.sin(Number(angle)) };
  const primaryTrace = tracePath({
    start: cue,
    direction,
    balls,
    ignoredNumbers: new Set([0]),
    maxSegments: options.maxPrimarySegments ?? 5,
    displayStart: {
      x: cue.x + direction.x * (BALL_RADIUS + 6),
      y: cue.y + direction.y * (BALL_RADIUS + 6)
    }
  });

  const hit = primaryTrace.event;
  if (!hit || hit.type !== "ball") {
    return { ...empty, primary: primaryTrace.segments };
  }

  const impact = primaryTrace.segments[primaryTrace.segments.length - 1]?.to;
  if (!impact) return { ...empty, primary: primaryTrace.segments };

  const normal = unitVector({
    x: hit.ball.x - impact.x,
    y: hit.ball.y - impact.y
  });
  if (!normal) return { ...empty, primary: primaryTrace.segments };

  const impactDirection = primaryTrace.direction || direction;
  const approachSpeed = impactDirection.x * normal.x + impactDirection.y * normal.y;
  if (approachSpeed <= RAY_EPSILON) {
    return { ...empty, primary: primaryTrace.segments };
  }

  const transferredSpeed = ((1 + BALL_RESTITUTION) / 2) * approachSpeed;
  const sharedIgnored = new Set([0, hit.ball.number]);
  const objectDirection = normal;
  const objectTrace = tracePath({
    start: hit.ball,
    direction: objectDirection,
    balls,
    ignoredNumbers: sharedIgnored,
    maxSegments: options.maxObjectSegments ?? 4,
    displayStart: {
      x: hit.ball.x + objectDirection.x * (BALL_RADIUS + 5),
      y: hit.ball.y + objectDirection.y * (BALL_RADIUS + 5)
    }
  });

  const cueVelocity = {
    x: impactDirection.x - normal.x * transferredSpeed,
    y: impactDirection.y - normal.y * transferredSpeed
  };
  const cueSpeed = Math.hypot(cueVelocity.x, cueVelocity.y);
  let cueAfter = [];
  if (cueSpeed > (options.minimumCueDeflection ?? 0.075)) {
    const cueDirection = {
      x: cueVelocity.x / cueSpeed,
      y: cueVelocity.y / cueSpeed
    };
    const cueTrace = tracePath({
      start: impact,
      direction: cueDirection,
      balls,
      ignoredNumbers: sharedIgnored,
      maxSegments: options.maxCueSegments ?? 3,
      displayStart: {
        x: impact.x + cueDirection.x * (BALL_RADIUS + 5),
        y: impact.y + cueDirection.y * (BALL_RADIUS + 5)
      }
    });
    cueAfter = cueTrace.segments;
  }

  return {
    primary: primaryTrace.segments,
    objectBall: objectTrace.segments,
    cueBall: cueAfter,
    firstContact: {
      ballNumber: hit.ball.number,
      point: impact,
      center: { x: hit.ball.x, y: hit.ball.y }
    }
  };
}
