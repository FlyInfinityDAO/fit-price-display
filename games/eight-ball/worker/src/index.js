import { getAddress, isAddress, verifyMessage } from "ethers";
import { getFitBalance, rateLimit } from "./security.js";
import { EightBallRoom } from "./eight-ball-room.js";

const CHAIN_ID = 56;
const MIN_FIT = 10n ** 18n;
const NONCE_TTL = 300;
const SESSION_TTL = 1800;
const json = (data, status = 200, headers = {}) => new Response(JSON.stringify(data), {
  status,
  headers: { "content-type": "application/json; charset=utf-8", "cache-control": "no-store", ...headers }
});
const origins = env => new Set([env.FRONTEND_ORIGIN, ...(env.FRONTEND_ORIGINS || "").split(",")]
  .map(value => (value || "").trim()).filter(Boolean));
function cors(request, env) {
  const origin = request.headers.get("Origin");
  return origin && origins(env).has(origin) ? {
    "access-control-allow-origin": origin,
    "access-control-allow-methods": "GET, POST, OPTIONS",
    "access-control-allow-headers": "Content-Type, Authorization",
    "access-control-max-age": "86400",
    "vary": "Origin"
  } : {};
}
function base64url(bytes) {
  let binary = "";
  for (const byte of bytes) binary += String.fromCharCode(byte);
  return btoa(binary).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/g, "");
}
const encode = value => base64url(new TextEncoder().encode(value));
function decode(value) {
  const normalized = value.replace(/-/g, "+").replace(/_/g, "/");
  return atob(normalized + "=".repeat((4 - normalized.length % 4) % 4));
}
async function signSession(payload, secret) {
  const input = encode(JSON.stringify({ alg: "HS256", typ: "JWT" })) + "." + encode(JSON.stringify(payload));
  const key = await crypto.subtle.importKey("raw", new TextEncoder().encode(secret),
    { name: "HMAC", hash: "SHA-256" }, false, ["sign"]);
  const signature = await crypto.subtle.sign("HMAC", key, new TextEncoder().encode(input));
  return input + "." + base64url(new Uint8Array(signature));
}
async function verifySession(token, secret) {
  try {
    if (!secret || secret.length < 32) return null;
    const parts = (token || "").split(".");
    if (parts.length !== 3) return null;
    const input = parts[0] + "." + parts[1];
    const key = await crypto.subtle.importKey("raw", new TextEncoder().encode(secret),
      { name: "HMAC", hash: "SHA-256" }, false, ["verify"]);
    const signature = Uint8Array.from(decode(parts[2]), char => char.charCodeAt(0));
    if (!await crypto.subtle.verify("HMAC", key, signature, new TextEncoder().encode(input))) return null;
    const payload = JSON.parse(decode(parts[1]));
    if (!payload.exp || payload.exp <= Math.floor(Date.now() / 1000) ||
        payload.chainId !== CHAIN_ID || !isAddress(payload.sub)) return null;
    return payload;
  } catch {
    return null;
  }
}
async function challenge(request, env) {
  const body = await request.json().catch(() => ({}));
  if (typeof body.address !== "string" || !isAddress(body.address)) {
    return json({ ok: false, error: "A valid wallet address is required." }, 400);
  }
  const wallet = getAddress(body.address);
  const nonce = crypto.randomUUID().replace(/-/g, "");
  const now = Math.floor(Date.now() / 1000);
  const expiresAt = now + NONCE_TTL;
  const origin = request.headers.get("Origin") || env.FRONTEND_ORIGIN;
  let domain;
  try { domain = new URL(origin).host; } catch {
    return json({ ok: false, error: "Frontend origin is not configured." }, 503);
  }
  const message = [
    "Fly Infinity Eight Ball wants you to sign in with your BNB Smart Chain wallet:",
    wallet,
    "",
    "Sign in to Fly Infinity Eight Ball. This free signature verifies wallet ownership only and does not authorize a token transfer.",
    "",
    "URI: " + origin,
    "Chain ID: " + CHAIN_ID,
    "Nonce: " + nonce,
    "Issued At: " + new Date(now * 1000).toISOString(),
    "Expiration Time: " + new Date(expiresAt * 1000).toISOString()
  ].join("\n");
  await env.DB.prepare(
    "INSERT INTO wallet_nonces (nonce,wallet_address,message,expires_at,used,created_at) VALUES (?,?,?,?,0,?)"
  ).bind(nonce, wallet.toLowerCase(), message, expiresAt, now).run();
  return json({ ok: true, address: wallet, chainId: CHAIN_ID, nonce, message, expiresAt, domain });
}
async function verify(request, env) {
  const body = await request.json().catch(() => ({}));
  if (typeof body.address !== "string" || !isAddress(body.address) ||
      typeof body.nonce !== "string" || typeof body.signature !== "string") {
    return json({ ok: false, error: "Address, nonce and signature are required." }, 400);
  }
  const wallet = getAddress(body.address);
  const now = Math.floor(Date.now() / 1000);
  const row = await env.DB.prepare(
    "SELECT message,expires_at,used FROM wallet_nonces WHERE nonce=? AND wallet_address=?"
  ).bind(body.nonce, wallet.toLowerCase()).first();
  if (!row || row.used !== 0 || row.expires_at <= now) {
    return json({ ok: false, error: "Challenge is invalid, expired or already used." }, 401);
  }
  let recovered;
  try { recovered = getAddress(verifyMessage(row.message, body.signature)); } catch {
    return json({ ok: false, error: "Wallet signature is invalid." }, 401);
  }
  if (recovered !== wallet) return json({ ok: false, error: "Signature does not match wallet." }, 401);
  if (!env.SESSION_SECRET || env.SESSION_SECRET.length < 32) {
    return json({ ok: false, error: "Eight Ball session signing is not configured." }, 503);
  }
  let balance;
  try { balance = await getFitBalance(env, wallet); } catch {
    return json({ ok: false, error: "BSC RPC is temporarily unavailable. Please retry shortly." }, 503, { "retry-after": "5" });
  }
  const consumed = await env.DB.prepare(
    "UPDATE wallet_nonces SET used=1 WHERE nonce=? AND wallet_address=? AND used=0 AND expires_at>?"
  ).bind(body.nonce, wallet.toLowerCase(), Math.floor(Date.now() / 1000)).run();
  if (consumed.meta?.changes !== 1) return json({ ok: false, error: "Challenge has already been used." }, 409);
  if (balance < MIN_FIT) {
    return json({ ok: false, error: "At least 1 FIT is required to enter Eight Ball.", balanceWei: balance.toString() }, 403);
  }
  const issued = Math.floor(Date.now() / 1000);
  const sessionToken = await signSession({
    sub: wallet, chainId: CHAIN_ID, iat: issued, exp: issued + SESSION_TTL
  }, env.SESSION_SECRET);
  return json({ ok: true, wallet, chainId: CHAIN_ID, fitBalanceWei: balance.toString(),
    sessionToken, expiresAt: issued + SESSION_TTL });
}
async function authorize(request, env) {
  const header = request.headers.get("Authorization") || "";
  const token = header.startsWith("Bearer ") ? header.slice(7) : "";
  const session = await verifySession(token, env.SESSION_SECRET);
  if (!session) return { response: json({ ok: false, error: "Wallet session is invalid or expired. Reconnect your wallet." }, 401) };
  const wallet = getAddress(session.sub);
  let balance;
  try { balance = await getFitBalance(env, wallet); } catch {
    return { response: json({ ok: false, error: "BSC RPC is temporarily unavailable. Please retry shortly." }, 503, { "retry-after": "5" }) };
  }
  if (balance < MIN_FIT) {
    return { response: json({ ok: false, error: "At least 1 FIT is required to enter or continue a game." }, 403) };
  }
  return { wallet, balance };
}
function roomCode() {
  const alphabet = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  const bytes = crypto.getRandomValues(new Uint8Array(6));
  return Array.from(bytes, byte => alphabet[byte % alphabet.length]).join("");
}
const stubFor = (env, code) => env.EIGHT_BALL_ROOMS.get(env.EIGHT_BALL_ROOMS.idFromName(code));
function internal(stub, path, wallet) {
  return stub.fetch("https://eight-ball-room.internal" + path, {
    method: "GET",
    headers: { "x-eight-ball-wallet": wallet }
  });
}
async function getStats(env, wallet) {
  const row = await env.DB.prepare(
    "SELECT wallet_address,COUNT(*) AS games,SUM(CASE WHEN outcome='win' THEN 1 ELSE 0 END) AS wins," +
    "SUM(CASE WHEN outcome='loss' THEN 1 ELSE 0 END) AS losses FROM pool_player_results WHERE wallet_address=? GROUP BY wallet_address"
  ).bind(wallet.toLowerCase()).first();
  const totals = row || { wallet_address: wallet.toLowerCase(), games: 0, wins: 0, losses: 0 };
  const rank = await env.DB.prepare(
    "WITH totals AS (SELECT wallet_address,SUM(CASE WHEN outcome='win' THEN 3 ELSE 0 END) AS points " +
    "FROM pool_player_results GROUP BY wallet_address) SELECT COUNT(*)+1 AS rank FROM totals WHERE points>?"
  ).bind(Number(totals.wins || 0) * 3).first();
  return { ...totals, rank: rank?.rank || 1 };
}
async function pruneExpiredRows(env) {
  const now = Math.floor(Date.now() / 1000);
  await Promise.all([
    env.DB.prepare("DELETE FROM wallet_nonces WHERE expires_at<?").bind(now).run(),
    env.DB.prepare("DELETE FROM websocket_tickets WHERE expires_at<?").bind(now).run(),
    env.DB.prepare("DELETE FROM api_rate_limits WHERE expires_at<?").bind(now).run()
  ]);
}

export default {
  async fetch(request, env) {
    const headers = cors(request, env);
    const origin = request.headers.get("Origin");
    const url = new URL(request.url);
    const path = url.pathname;
    if (request.method === "OPTIONS") {
      return headers["access-control-allow-origin"]
        ? new Response(null, { status: 204, headers })
        : new Response(null, { status: 403 });
    }
    if (origin && !origins(env).has(origin)) return json({ ok: false, error: "Origin not allowed." }, 403);
    const send = response => {
      if (response.status === 101) return response;
      const merged = new Headers(response.headers);
      for (const [key, value] of Object.entries(headers)) merged.set(key, value);
      return new Response(response.body, { status: response.status, headers: merged });
    };
    if (request.method === "GET" && path === "/api/health") {
      let databaseReady = false;
      try {
        const row = await env.DB.prepare("SELECT COUNT(*) AS count FROM sqlite_master WHERE type='table'").first();
        databaseReady = Number(row?.count || 0) >= 4;
      } catch {}
      const sessionConfigured = typeof env.SESSION_SECRET === "string" && env.SESSION_SECRET.length >= 32;
      return send(json({
        ok: databaseReady,
        service: "Fly Infinity Eight Ball API",
        version: "1.0.0",
        database: databaseReady ? "ok" : "unavailable",
        sessionConfigured
      }, databaseReady ? 200 : 503));
    }

    let bucket = null;
    if (request.method === "POST" && path === "/api/auth/challenge") bucket = ["challenge", 20, 600];
    else if (request.method === "POST" && path === "/api/auth/verify") bucket = ["verify", 30, 600];
    else if (path.startsWith("/api/rooms/")) bucket = ["rooms", 120, 60];
    if (bucket) {
      try {
        if (!await rateLimit(request, env, ...bucket)) {
          return send(json({ ok: false, error: "Too many requests. Please wait and try again." }, 429, { "retry-after": "10" }));
        }
      } catch {
        return send(json({ ok: false, error: "Security service is temporarily unavailable." }, 503, { "retry-after": "5" }));
      }
    }

    try {
      if (request.method === "POST" && path === "/api/auth/challenge") {
        await pruneExpiredRows(env);
        return send(await challenge(request, env));
      }
      if (request.method === "POST" && path === "/api/auth/verify") return send(await verify(request, env));

      if (request.method === "POST" && path === "/api/rooms/create") {
        const auth = await authorize(request, env);
        if (auth.response) return send(auth.response);
        for (let attempt = 0; attempt < 5; attempt += 1) {
          const code = roomCode();
          const response = await stubFor(env, code).fetch("https://eight-ball-room.internal/create?code=" + code, {
            method: "POST", headers: { "x-eight-ball-wallet": auth.wallet.toLowerCase() }
          });
          if (response.status === 409) continue;
          const data = await response.json();
          return send(json({ ...data, roomCode: code }, response.status));
        }
        return send(json({ ok: false, error: "Could not allocate a room. Please retry." }, 503));
      }

      if (request.method === "POST" && path === "/api/rooms/join") {
        const auth = await authorize(request, env);
        if (auth.response) return send(auth.response);
        const body = await request.json().catch(() => ({}));
        const code = String(body.roomCode || "").toUpperCase();
        if (!/^[A-HJ-NP-Z2-9]{6}$/.test(code)) return send(json({ ok: false, error: "Enter a valid six-character room code." }, 400));
        const response = await stubFor(env, code).fetch("https://eight-ball-room.internal/join", {
          method: "POST", headers: { "x-eight-ball-wallet": auth.wallet.toLowerCase() }
        });
        return send(response);
      }

      if (request.method === "GET" && path === "/api/auth/session") {
        const auth = await authorize(request, env);
        return send(auth.response || json({ ok: true, wallet: auth.wallet, fitBalanceWei: auth.balance.toString() }));
      }

      if (request.method === "GET" && path === "/api/stats/me") {
        const auth = await authorize(request, env);
        return send(auth.response || json({ ok: true, stats: await getStats(env, auth.wallet) }));
      }

      if (request.method === "GET" && path === "/api/stats/leaderboard") {
        const auth = await authorize(request, env);
        if (auth.response) return send(auth.response);
        const rows = await env.DB.prepare(
          "SELECT wallet_address,COUNT(*) AS games,SUM(CASE WHEN outcome='win' THEN 1 ELSE 0 END) AS wins," +
          "SUM(CASE WHEN outcome='loss' THEN 1 ELSE 0 END) AS losses " +
          "FROM pool_player_results GROUP BY wallet_address ORDER BY wins DESC,games DESC LIMIT 20"
        ).all();
        return send(json({ ok: true, leaderboard: rows.results || [] }));
      }

      const match = path.match(/^\/api\/rooms\/([A-HJ-NP-Z2-9]{6})(?:\/(ticket|ws))?$/);
      if (match && request.method === "GET" && !match[2]) {
        const auth = await authorize(request, env);
        if (auth.response) return send(auth.response);
        return send(await internal(stubFor(env, match[1]), "/snapshot", auth.wallet.toLowerCase()));
      }

      if (match && request.method === "POST" && match[2] === "ticket") {
        const auth = await authorize(request, env);
        if (auth.response) return send(auth.response);
        const code = match[1];
        const member = await internal(stubFor(env, code), "/check-player", auth.wallet.toLowerCase());
        const memberData = await member.json();
        if (!member.ok || memberData.ok !== true) return send(json(memberData, member.status));
        const ticket = crypto.randomUUID().replace(/-/g, "");
        const now = Math.floor(Date.now() / 1000);
        await env.DB.prepare(
          "INSERT INTO websocket_tickets (ticket,room_code,wallet_address,expires_at,used,created_at) VALUES (?,?,?,?,0,?)"
        ).bind(ticket, code, auth.wallet.toLowerCase(), now + 30, now).run();
        const socketUrl = new URL("/api/rooms/" + code + "/ws?ticket=" + ticket, request.url);
        socketUrl.protocol = socketUrl.protocol === "https:" ? "wss:" : "ws:";
        return send(json({ ok: true, socketUrl: socketUrl.toString(), expiresAt: now + 30 }));
      }

      if (match && request.method === "GET" && match[2] === "ws" &&
          request.headers.get("Upgrade")?.toLowerCase() === "websocket") {
        if (!headers["access-control-allow-origin"]) return send(json({ ok: false, error: "Origin not allowed." }, 403));
        const code = match[1];
        const ticket = url.searchParams.get("ticket") || "";
        if (!/^[a-f0-9]{32}$/.test(ticket)) return send(json({ ok: false, error: "WebSocket ticket is invalid." }, 401));
        const now = Math.floor(Date.now() / 1000);
        const row = await env.DB.prepare(
          "SELECT wallet_address,expires_at,used FROM websocket_tickets WHERE ticket=? AND room_code=?"
        ).bind(ticket, code).first();
        if (!row || row.used !== 0 || row.expires_at <= now) return send(json({ ok: false, error: "WebSocket ticket expired." }, 401));
        let balance;
        try { balance = await getFitBalance(env, getAddress(row.wallet_address)); } catch {
          return send(json({ ok: false, error: "BSC RPC is temporarily unavailable." }, 503));
        }
        if (balance < MIN_FIT) return send(json({ ok: false, error: "At least 1 FIT is required." }, 403));
        const consumed = await env.DB.prepare(
          "UPDATE websocket_tickets SET used=1 WHERE ticket=? AND room_code=? AND used=0 AND expires_at>?"
        ).bind(ticket, code, Math.floor(Date.now() / 1000)).run();
        if (consumed.meta?.changes !== 1) return send(json({ ok: false, error: "WebSocket ticket already used." }, 409));
        return stubFor(env, code).fetch("https://eight-ball-room.internal/ws", {
          headers: { "x-eight-ball-wallet": row.wallet_address.toLowerCase(), "Upgrade": "websocket" }
        });
      }
      return send(json({ ok: false, error: "Not found." }, 404));
    } catch (error) {
      console.error("Eight Ball API error", error);
      return send(json({ ok: false, error: "The Eight Ball service is temporarily unavailable. Please retry." }, 503));
    }
  }
};
export { EightBallRoom };
