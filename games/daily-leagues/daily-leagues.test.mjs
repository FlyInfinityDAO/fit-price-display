import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import {
  CHAIN_ID, NETWORK100_ADDRESS, NETWORK100_FOUNDER, GAME_CONFIGS, gameForDate, gameById,
  shortenAddress
} from "./config.mjs";

test("daily league configuration matches the seven-day Game contract schedule", () => {
  assert.equal(CHAIN_ID, 97);
  assert.match(NETWORK100_ADDRESS, /^0x[0-9a-f]{40}$/i);
  assert.match(NETWORK100_FOUNDER, /^0x[0-9a-f]{40}$/i);
  assert.equal(GAME_CONFIGS.length, 7);
  assert.deepEqual(GAME_CONFIGS.map((game) => game.id), [1,2,3,4,5,6,7]);
  assert.deepEqual(GAME_CONFIGS.map((game) => game.weekday), [1,2,3,4,5,6,7]);
});

test("UTC weekday selection matches Monday Chess through Sunday Snooker", () => {
  const cases = [
    ["2027-01-04T12:00:00Z", 1],
    ["2027-01-05T12:00:00Z", 2],
    ["2027-01-06T12:00:00Z", 3],
    ["2027-01-07T12:00:00Z", 4],
    ["2027-01-08T12:00:00Z", 5],
    ["2027-01-09T12:00:00Z", 6],
    ["2027-01-10T12:00:00Z", 7]
  ];
  for (const [iso, expected] of cases) {
    assert.equal(gameForDate(new Date(iso)).id, expected, iso);
  }
});

test("Hokm is the only 32-player, four-player-per-match league and uses team payout", () => {
  const hokm = gameById(3);
  assert.equal(hokm.capacity, 32);
  assert.equal(hokm.playersPerMatch, 4);
  assert.equal(hokm.payout, "50/50");
  assert.match(hokm.format, /winning team/i);
  for (const game of GAME_CONFIGS.filter((item) => item.id !== 3)) {
    assert.equal(game.capacity, 16, game.name);
    assert.equal(game.playersPerMatch, game.id === 4 ? 4 : 2, game.name);
    assert.equal(game.payout, "70/30", game.name);
  }
});

test("Ludo advances through four opening tables and game links stay unique", () => {
  const ludo = gameById(4);
  assert.match(ludo.format, /four opening tables/i);
  assert.equal(new Set(GAME_CONFIGS.map((game) => game.slug)).size, 7);
});


test("requested Persian Daily Leagues copy is present on the hub and portal", async () => {
  const hub = await readFile(new URL("./hub-card.js", import.meta.url), "utf8");
  const portal = await readFile(new URL("./daily-leagues.js", import.meta.url), "utf8");
  const exactCopy = "هر روز دو برنده قطعی با پاداش تتر تا سقف 300$";
  assert.ok(hub.includes("لیگ‌های روزانه"));
  assert.ok(hub.includes(exactCopy));
  assert.ok(portal.includes(exactCopy));
});

test("address shortening rejects malformed wallet values", () => {
  assert.equal(shortenAddress("not-an-address"), "—");
  assert.equal(shortenAddress("0x1234567890123456789012345678901234567890"), "0x1234…7890");
});

test("browser ABI exposes the public player actions but not client-side result submission", async () => {
  const abi = await readFile(new URL("./contract-abi.js", import.meta.url), "utf8");
  for (const fn of [
    "Register_For_Today", "Start_League", "Finalize_League_Selection",
    "Sync_Funding", "Claim_Prize", "Set_Result_Signer", "Set_Game_Contract",
    "Get_Today_UTC_Info", "Get_Game_Config", "Get_Daily_Candidates",
    "Get_League_Players", "Get_Prize_Accounting", "Player_Account", "Claimable_Prize"
  ]) assert.ok(abi.includes(fn), "missing " + fn);
  assert.ok(abi.includes("tuple(address wallet,uint64 ownerId)[] page"), "candidate page ABI must use Ethers tuple syntax");
  assert.ok(!abi.includes("returns ((address wallet,uint64 ownerId)[] page)"), "invalid tuple ABI syntax must not return");
  assert.ok(!abi.includes("function Submit_League_Result"), "result settlement must remain server-signed");
});
