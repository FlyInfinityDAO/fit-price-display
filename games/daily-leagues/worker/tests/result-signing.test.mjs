import test from "node:test";
import assert from "node:assert/strict";
import {
  normalizedResultPayload,
  recordMatches,
  constantTimeSecretMatch,
  authorized
} from "../src/index.js";

const walletOne = "0x1111111111111111111111111111111111111111";
const walletTwo = "0x2222222222222222222222222222222222222222";
const resultHash = "0x" + "ab".repeat(32);

test("result payload accepts only league ID, two distinct addresses and nonzero bytes32 hash", () => {
  const values = normalizedResultPayload({
    leagueId: "123",
    recipientOne: walletOne,
    recipientTwo: walletTwo,
    resultHash
  });
  assert.equal(values.leagueId, "123");
  assert.equal(values.recipientOne, walletOne);
  assert.equal(values.recipientTwo, walletTwo);
  assert.equal(values.resultHash, resultHash);
});

test("result payload rejects invalid IDs, addresses, duplicate recipients and zero replay hashes", () => {
  assert.throws(() => normalizedResultPayload({ leagueId: "0", recipientOne: walletOne, recipientTwo: walletTwo, resultHash }));
  assert.throws(() => normalizedResultPayload({ leagueId: "1", recipientOne: "bad", recipientTwo: walletTwo, resultHash }));
  assert.throws(() => normalizedResultPayload({ leagueId: "1", recipientOne: walletOne, recipientTwo: walletOne, resultHash }));
  assert.throws(() => normalizedResultPayload({ leagueId: "1", recipientOne: "0x0000000000000000000000000000000000000000", recipientTwo: walletTwo, resultHash }));
  assert.throws(() => normalizedResultPayload({ leagueId: "1", recipientOne: walletOne, recipientTwo: walletTwo, resultHash: "0x" + "00".repeat(32) }));
});

test("a D1 result row locks all signed fields, not just the league ID", () => {
  const values = {
    leagueId: "123", gameId: 1, rosterHash: "0x" + "11".repeat(32),
    rulesHash: "0x" + "22".repeat(32), recipientOne: walletOne,
    recipientTwo: walletTwo, resultHash, nonce: "1"
  };
  const row = {
    league_id: "123", game_id: 1, roster_hash: values.rosterHash,
    rules_hash: values.rulesHash, recipient_one: walletOne.toLowerCase(),
    recipient_two: walletTwo.toLowerCase(), result_hash: resultHash,
    nonce: "1"
  };
  assert.equal(recordMatches(row, values), true);
  assert.equal(recordMatches({ ...row, result_hash: "0x" + "ff".repeat(32) }, values), false);
  assert.equal(recordMatches({ ...row, recipient_one: walletTwo.toLowerCase() }, values), false);
});

test("empty or short internal tokens never authorize a request", () => {
  const request = new Request("https://worker.test/api/results/sign", { headers: { authorization: "Bearer " } });
  assert.equal(authorized(request, {}), false);
  assert.equal(authorized(request, { LEAGUE_ENGINE_TOKEN: "a".repeat(32) }), false);
  const secret = "b".repeat(64);
  const validRequest = new Request("https://worker.test/api/results/sign", { headers: { authorization: "Bearer " + secret } });
  assert.equal(authorized(validRequest, { LEAGUE_ENGINE_TOKEN: secret }), true);
  assert.equal(constantTimeSecretMatch("a".repeat(32), "b".repeat(32)), false);
});
