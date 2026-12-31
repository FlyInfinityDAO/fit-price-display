import { Contract, JsonRpcProvider, Wallet, ZeroAddress, isAddress, isHexString } from "ethers";
import { createHash, timingSafeEqual } from "node:crypto";

const CHAIN_ID = 97;
const NETWORK100_ABI = [
  "function Fly_Infinity_Games_Contract() view returns (address)"
];
const GAME_ABI = [
  "function Result_Signer() view returns (address)",
  "function Leagues(uint256 leagueId) view returns (uint64 utcDay,uint64 candidateCount,uint64 startedAt,uint64 finalizedAt,uint8 gameId,uint8 capacity,uint8 playersPerMatch,uint8 selectedCount,uint8 status,uint256 prizePool,uint256 resultNonce,bytes32 candidateSetHash,bytes32 rosterHash,bytes32 randomSeed,bytes32 rulesHash,bytes32 resultHash,address recipientOne,address recipientTwo)",
  "function Get_League_Players(uint256 leagueId) view returns (address[] players)",
  "function Submit_League_Result(uint256 leagueId,address recipientOne,address recipientTwo,bytes32 resultHash,uint256 nonce,bytes signature)"
];
const RESULT_TYPES = {
  LeagueResult: [
    { name: "leagueId", type: "uint256" },
    { name: "gameId", type: "uint8" },
    { name: "rosterHash", type: "bytes32" },
    { name: "rulesHash", type: "bytes32" },
    { name: "recipientOne", type: "address" },
    { name: "recipientTwo", type: "address" },
    { name: "resultHash", type: "bytes32" },
    { name: "nonce", type: "uint256" }
  ]
};

function json(data, status = 200, headers = {}) {
  return new Response(JSON.stringify(data), {
    status,
    headers: {
      "content-type": "application/json; charset=utf-8",
      "cache-control": "no-store",
      "x-content-type-options": "nosniff",
      ...headers
    }
  });
}

function allowedOrigins(env) {
  return new Set(String(env.FRONTEND_ORIGINS || "")
    .split(",").map((origin) => origin.trim()).filter(Boolean));
}

function corsHeaders(request, env) {
  const origin = request.headers.get("Origin");
  if (!origin || !allowedOrigins(env).has(origin)) return {};
  return {
    "access-control-allow-origin": origin,
    "access-control-allow-methods": "GET, POST, OPTIONS",
    "access-control-allow-headers": "authorization, content-type",
    "access-control-max-age": "86400",
    "vary": "Origin"
  };
}

function constantTimeSecretMatch(provided, expected) {
  if (typeof provided !== "string" || typeof expected !== "string") return false;
  const left = createHash("sha256").update(provided).digest();
  const right = createHash("sha256").update(expected).digest();
  return timingSafeEqual(left, right);
}

function authorized(request, env) {
  const header = request.headers.get("Authorization") || "";
  const provided = header.startsWith("Bearer ") ? header.slice(7) : "";
  const expected = env.LEAGUE_ENGINE_TOKEN || "";
  if (provided.length < 32 || expected.length < 32) return false;
  return constantTimeSecretMatch(provided, expected);
}

function getProvider(env) {
  const chainId = Number(env.CHAIN_ID || CHAIN_ID);
  if (chainId !== CHAIN_ID) throw new Error("Daily Leagues Worker is configured for the wrong chain.");
  if (!env.BSC_RPC_URL || !env.NETWORK100_ADDRESS || !isAddress(env.NETWORK100_ADDRESS)) {
    throw new Error("The BNB testnet RPC or Network100 address is not configured.");
  }
  return new JsonRpcProvider(env.BSC_RPC_URL, { name: "bnb-testnet", chainId: CHAIN_ID });
}

async function resolveContracts(env, provider) {
  const network100 = new Contract(env.NETWORK100_ADDRESS, NETWORK100_ABI, provider);
  const gameAddress = await network100.Fly_Infinity_Games_Contract();
  if (!gameAddress || gameAddress === ZeroAddress) {
    return { gameAddress: ZeroAddress, game: null };
  }
  const code = await provider.getCode(gameAddress);
  if (!code || code === "0x") throw new Error("Network100 points to an address without deployed Game bytecode.");
  return {
    gameAddress,
    game: new Contract(gameAddress, GAME_ABI, provider)
  };
}

async function health(env) {
  const provider = getProvider(env);
  const network = await provider.getNetwork();
  if (Number(network.chainId) !== CHAIN_ID) throw new Error("RPC chain ID mismatch.");
  const networkCode = await provider.getCode(env.NETWORK100_ADDRESS);
  const configured = !!env.GAME_RESULT_SIGNER_PRIVATE_KEY;
  let configuredSignerAddress = null;
  let signerMatches = false;
  let onchainSigner = null;
  let gameAddress = ZeroAddress;
  let game = null;
  if (configured) {
    const wallet = new Wallet(env.GAME_RESULT_SIGNER_PRIVATE_KEY);
    configuredSignerAddress = wallet.address;
  }
  if (networkCode && networkCode !== "0x") {
    const resolved = await resolveContracts(env, provider);
    gameAddress = resolved.gameAddress;
    game = resolved.game;
  }
  if (game) {
    onchainSigner = await game.Result_Signer();
    signerMatches = !!configuredSignerAddress &&
      configuredSignerAddress.toLowerCase() === onchainSigner.toLowerCase();
  }
  let databaseReady = false;
  try {
    await env.DB.prepare("SELECT 1 AS ok").first();
    databaseReady = true;
  } catch {
    databaseReady = false;
  }
  return {
    ok: true,
    service: "Fly Infinity Daily Leagues API",
    version: "0.1.0",
    chainId: CHAIN_ID,
    network100Address: env.NETWORK100_ADDRESS,
    network100Deployed: !!networkCode && networkCode !== "0x",
    gameContractAddress: gameAddress,
    gameContractLinked: !!game,
    onchainResultSigner: onchainSigner,
    configuredSignerAddress,
    signerMatches,
    signingReady: !!game && signerMatches && databaseReady && !!env.LEAGUE_ENGINE_TOKEN,
    databaseReady,
    engineAuthConfigured: !!env.LEAGUE_ENGINE_TOKEN
  };
}

function normalizedResultPayload(body) {
  if (!body || typeof body !== "object") throw new Error("A JSON result payload is required.");
  const leagueId = String(body.leagueId ?? "");
  if (!/^[1-9][0-9]{0,77}$/.test(leagueId)) throw new Error("Invalid leagueId.");
  if (!isAddress(body.recipientOne) || !isAddress(body.recipientTwo)) {
    throw new Error("Both recipient addresses must be valid EVM addresses.");
  }
  const recipientOne = body.recipientOne;
  const recipientTwo = body.recipientTwo;
  if (recipientOne.toLowerCase() === ZeroAddress.toLowerCase() ||
      recipientTwo.toLowerCase() === ZeroAddress.toLowerCase()) {
    throw new Error("Prize recipient addresses cannot be the zero address.");
  }
  if (recipientOne.toLowerCase() === recipientTwo.toLowerCase()) {
    throw new Error("The two prize recipients must be different wallets.");
  }
  if (!isHexString(body.resultHash, 32) || /^0x0{64}$/i.test(body.resultHash)) {
    throw new Error("resultHash must be a non-zero bytes32 replay commitment.");
  }
  return {
    leagueId,
    recipientOne,
    recipientTwo,
    resultHash: body.resultHash.toLowerCase()
  };
}

function recordMatches(record, values) {
  return record &&
    String(record.league_id) === values.leagueId &&
    Number(record.game_id) === values.gameId &&
    String(record.roster_hash).toLowerCase() === values.rosterHash.toLowerCase() &&
    String(record.rules_hash).toLowerCase() === values.rulesHash.toLowerCase() &&
    String(record.recipient_one).toLowerCase() === values.recipientOne.toLowerCase() &&
    String(record.recipient_two).toLowerCase() === values.recipientTwo.toLowerCase() &&
    String(record.result_hash).toLowerCase() === values.resultHash.toLowerCase() &&
    String(record.nonce) === values.nonce;

}

async function signLeagueResult(request, env) {
  if (!authorized(request, env)) return json({ ok: false, error: "Internal league-engine authorization failed." }, 401);
  if (!env.GAME_RESULT_SIGNER_PRIVATE_KEY) {
    return json({ ok: false, error: "Cloudflare result signer secret is not configured." }, 503);
  }
  let body;
  try { body = await request.json(); }
  catch { return json({ ok: false, error: "Request body must be valid JSON." }, 400); }

  let submitted;
  try { submitted = normalizedResultPayload(body); }
  catch (error) { return json({ ok: false, error: error.message }, 400); }

  try {
    const provider = getProvider(env);
    const network = await provider.getNetwork();
    if (Number(network.chainId) !== CHAIN_ID) return json({ ok: false, error: "Configured RPC is not BNB Smart Chain Testnet." }, 503);
    const { gameAddress, game } = await resolveContracts(env, provider);
    if (!game) return json({ ok: false, error: "Fly Infinity Game is not linked to Network100 yet." }, 503);

    const signer = new Wallet(env.GAME_RESULT_SIGNER_PRIVATE_KEY);
    const onchainSigner = await game.Result_Signer();
    if (signer.address.toLowerCase() !== onchainSigner.toLowerCase()) {
      return json({
        ok: false,
        error: "The Cloudflare signing wallet does not match Result_Signer on the Game contract.",
        configuredSignerAddress: signer.address,
        onchainSignerAddress: onchainSigner
      }, 409);
    }

    const league = await game.Leagues(submitted.leagueId);
    if (Number(league.status) !== 2) {
      return json({ ok: false, error: "League is not InProgress; result signing is refused." }, 409);
    }
    const players = await game.Get_League_Players(submitted.leagueId);
    const playerSet = new Set(players.map((wallet) => wallet.toLowerCase()));
    if (!playerSet.has(submitted.recipientOne.toLowerCase()) ||
        !playerSet.has(submitted.recipientTwo.toLowerCase())) {
      return json({ ok: false, error: "Both prize recipients must belong to the selected on-chain roster." }, 403);
    }

    const values = {
      ...submitted,
      gameId: Number(league.gameId),
      rosterHash: league.rosterHash,
      rulesHash: league.rulesHash,
      nonce: league.resultNonce.toString()
    };
    const existing = await env.DB.prepare(
      "SELECT league_id,game_id,roster_hash,rules_hash,recipient_one,recipient_two,result_hash,nonce,signer_address,signature,created_at FROM league_result_signatures WHERE league_id = ?1"
    ).bind(values.leagueId).first();
    if (existing) {
      if (String(existing.signer_address).toLowerCase() !== signer.address.toLowerCase()) {
        return json({ ok: false, error: "A result is already locked by a different signer. Rotate the Cloudflare secret and the on-chain signer before retrying." }, 409);
      }
      if (!recordMatches(existing, values)) {
        return json({ ok: false, error: "A different result is already locked for this league ID." }, 409);
      }
      return json({
        ok: true, replayed: true, leagueId: values.leagueId, gameId: values.gameId,
        resultHash: values.resultHash, recipientOne: values.recipientOne,
        recipientTwo: values.recipientTwo, signer: existing.signer_address,
        signature: existing.signature, createdAt: existing.created_at
      });
    }

    const domain = {
      name: "Fly Infinity Game",
      version: "1",
      chainId: CHAIN_ID,
      verifyingContract: gameAddress
    };
    const typedValue = {
      leagueId: BigInt(values.leagueId),
      gameId: values.gameId,
      rosterHash: values.rosterHash,
      rulesHash: values.rulesHash,
      recipientOne: values.recipientOne,
      recipientTwo: values.recipientTwo,
      resultHash: values.resultHash,
      nonce: BigInt(values.nonce)
    };
    const signature = await signer.signTypedData(domain, RESULT_TYPES, typedValue);
    const createdAt = Math.floor(Date.now() / 1000);

    await env.DB.prepare(
      "INSERT OR IGNORE INTO league_result_signatures (league_id,game_id,roster_hash,rules_hash,recipient_one,recipient_two,result_hash,nonce,signer_address,signature,created_at) VALUES (?1,?2,?3,?4,?5,?6,?7,?8,?9,?10,?11)"
    ).bind(
      values.leagueId, values.gameId, values.rosterHash, values.rulesHash,
      values.recipientOne.toLowerCase(), values.recipientTwo.toLowerCase(),
      values.resultHash, values.nonce, signer.address, signature, createdAt
    ).run();

    const saved = await env.DB.prepare(
      "SELECT league_id,game_id,roster_hash,rules_hash,recipient_one,recipient_two,result_hash,nonce,signer_address,signature,created_at FROM league_result_signatures WHERE league_id = ?1"
    ).bind(values.leagueId).first();
    if (!recordMatches(saved, values)) {
      return json({ ok: false, error: "A conflicting result was already locked for this league." }, 409);
    }
    return json({
      ok: true, replayed: false, leagueId: values.leagueId, gameId: values.gameId,
      resultHash: values.resultHash, recipientOne: values.recipientOne,
      recipientTwo: values.recipientTwo, signer: saved.signer_address,
      signature: saved.signature, createdAt: saved.created_at
    });
  } catch (error) {
    console.error(JSON.stringify({
      message: "daily league result signing failed",
      error: error instanceof Error ? error.message : String(error)
    }));
    return json({ ok: false, error: "Could not validate or sign this league result." }, 503);
  }
}

async function submitLeagueResult(request, env) {
  if (!authorized(request, env)) return json({ ok: false, error: "Internal league-engine authorization failed." }, 401);
  if (!env.GAME_RESULT_SIGNER_PRIVATE_KEY) {
    return json({ ok: false, error: "Cloudflare result signer secret is not configured." }, 503);
  }
  let body;
  try { body = await request.json(); }
  catch { return json({ ok: false, error: "Request body must be valid JSON." }, 400); }
  const leagueId = String(body?.leagueId ?? "");
  if (!/^[1-9][0-9]{0,77}$/.test(leagueId)) {
    return json({ ok: false, error: "Invalid leagueId." }, 400);
  }

  try {
    const provider = getProvider(env);
    const { gameAddress, game } = await resolveContracts(env, provider);
    if (!game) return json({ ok: false, error: "Fly Infinity Game is not linked to Network100 yet." }, 503);
    const relayer = new Wallet(env.GAME_RESULT_SIGNER_PRIVATE_KEY, provider);
    const onchainSigner = await game.Result_Signer();
    if (relayer.address.toLowerCase() !== onchainSigner.toLowerCase()) {
      return json({ ok: false, error: "Cloudflare signer does not match the on-chain Result_Signer." }, 409);
    }

    const record = await env.DB.prepare(
      "SELECT league_id,game_id,roster_hash,rules_hash,recipient_one,recipient_two,result_hash,nonce,signer_address,signature,created_at FROM league_result_signatures WHERE league_id = ?1"
    ).bind(leagueId).first();
    if (!record) return json({ ok: false, error: "No validated signed result is locked for this league." }, 404);

    if (String(record.signer_address).toLowerCase() !== relayer.address.toLowerCase()) {
      return json({ ok: false, error: "The stored result signature was created by a different signer." }, 409);
    }
    const league = await game.Leagues(leagueId);
    if (Number(league.status) === 3 &&
        String(league.resultHash).toLowerCase() === String(record.result_hash).toLowerCase() &&
        String(league.recipientOne).toLowerCase() === String(record.recipient_one).toLowerCase() &&
        String(league.recipientTwo).toLowerCase() === String(record.recipient_two).toLowerCase()) {
      return json({
        ok: true, alreadyFinalized: true, leagueId,
        gameId: Number(league.gameId), resultHash: league.resultHash,
        recipientOne: league.recipientOne, recipientTwo: league.recipientTwo
      });
    }
    if (Number(league.status) !== 2) {
      return json({ ok: false, error: "League is not InProgress; result submission is refused." }, 409);
    }
    if (String(league.resultNonce) !== String(record.nonce) ||
        Number(league.gameId) !== Number(record.game_id) ||
        String(league.rosterHash).toLowerCase() !== String(record.roster_hash).toLowerCase() ||
        String(league.rulesHash).toLowerCase() !== String(record.rules_hash).toLowerCase()) {
      return json({ ok: false, error: "The signed result no longer matches the current league state." }, 409);
    }

    const tx = await game.connect(relayer).Submit_League_Result(
      leagueId,
      record.recipient_one,
      record.recipient_two,
      record.result_hash,
      record.nonce,
      record.signature
    );
    const receipt = await tx.wait(1);
    const settled = await game.Leagues(leagueId);
    if (Number(settled.status) !== 3) {
      return json({ ok: false, error: "The transaction was mined but the league did not reach Finalized status.", txHash: receipt.hash }, 502);
    }
    return json({
      ok: true, alreadyFinalized: false, leagueId,
      gameId: Number(settled.gameId), resultHash: settled.resultHash,
      recipientOne: settled.recipientOne, recipientTwo: settled.recipientTwo,
      txHash: receipt.hash, blockNumber: receipt.blockNumber,
      signer: relayer.address
    });
  } catch (error) {
    console.error(JSON.stringify({
      message: "daily league on-chain settlement failed",
      error: error instanceof Error ? error.message : String(error)
    }));
    return json({ ok: false, error: "Could not submit or confirm the signed league result on-chain." }, 503);
  }
}

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    const cors = corsHeaders(request, env);
    if (request.method === "OPTIONS") {
      if (!cors["access-control-allow-origin"]) return new Response(null, { status: 403 });
      return new Response(null, { status: 204, headers: cors });
    }
    const origin = request.headers.get("Origin");
    if (origin && !allowedOrigins(env).has(origin)) return json({ ok: false, error: "Origin not allowed." }, 403);
    if (request.method === "GET" && url.pathname === "/api/health") {
      try { return json(await health(env), 200, cors); }
      catch (error) {
        console.error(JSON.stringify({ message: "daily league health failed", error: error instanceof Error ? error.message : String(error) }));
        return json({ ok: false, service: "Fly Infinity Daily Leagues API", error: "Service configuration is incomplete." }, 503, cors);
      }
    }
    if (request.method === "POST" && url.pathname === "/api/results/sign") {
      const response = await signLeagueResult(request, env);
      const headers = new Headers(response.headers);
      for (const [key, value] of Object.entries(cors)) headers.set(key, value);
      return new Response(response.body, { status: response.status, headers });
    }
    if (request.method === "POST" && url.pathname === "/api/results/submit") {
      const response = await submitLeagueResult(request, env);
      const headers = new Headers(response.headers);
      for (const [key, value] of Object.entries(cors)) headers.set(key, value);
      return new Response(response.body, { status: response.status, headers });
    }
    return json({ ok: false, error: "Not found." }, 404, cors);
  }
};

export { normalizedResultPayload, recordMatches, constantTimeSecretMatch, authorized };
