import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";

const wrangler = await readFile(new URL("../wrangler.toml", import.meta.url), "utf8");
const migration = await readFile(new URL("../migrations/0001_initial.sql", import.meta.url), "utf8");
const index = await readFile(new URL("../src/index.js", import.meta.url), "utf8");
const room = await readFile(new URL("../src/eight-ball-room.js", import.meta.url), "utf8");

test("Eight Ball has isolated Cloudflare resources and SQLite room namespace", () => {
  assert.match(wrangler, /name = "fly-eight-ball-api"/);
  assert.match(wrangler, /database_name = "fly-eight-ball-db"/);
  assert.match(wrangler, /database_id = "053cd22a-3375-40f9-a719-bb2c06eee032"/);
  assert.match(wrangler, /name = "EIGHT_BALL_ROOMS"/);
  assert.match(wrangler, /new_sqlite_classes = \["EightBallRoom"\]/);
  assert.doesNotMatch(wrangler, /fly-ludo-db|fly-chess-arena-db|fly-hokm-db/);
});

test("Eight Ball API exposes auth, room and ticketed WebSocket routes", () => {
  for (const route of [
    "/api/auth/challenge", "/api/auth/verify", "/api/rooms/create",
    "/api/rooms/join", "/api/stats/me", "/api/stats/leaderboard"
  ]) assert.ok(index.includes(route), route);
  assert.match(index, /EIGHT_BALL_ROOMS/);
  assert.match(index, /sessionToken/);
  assert.match(index, /MIN_FIT = 10n \*\* 18n/);
});

test("D1 migration provides isolated challenge, rate-limit, ticket and result tables", () => {
  for (const table of ["wallet_nonces", "api_rate_limits", "websocket_tickets", "pool_player_results"]) {
    assert.match(migration, new RegExp("CREATE TABLE IF NOT EXISTS " + table));
  }
});

test("room accepts only the active player's shot, cue placement or resignation", () => {
  assert.match(room, /action\.type === "shot"/);
  assert.match(room, /action\.type === "place-cue"/);
  assert.match(room, /action\.type === "resign"/);
  assert.match(room, /It is not your turn/);
  assert.match(room, /applyShotOutcome/);
});
