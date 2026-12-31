import {
  createRackState, simulateShot, applyShotOutcome, placeCueBall
} from "../../js/eight-ball-engine.js";

const json = (data, status = 200) => new Response(JSON.stringify(data), {
  status,
  headers: { "content-type": "application/json; charset=utf-8", "cache-control": "no-store" }
});

export class EightBallRoom {
  constructor(ctx, env) {
    this.ctx = ctx;
    this.env = env;
    this.mutationQueue = Promise.resolve();
  }

  runExclusive(task) {
    const run = this.mutationQueue.then(task, task);
    this.mutationQueue = run.catch(() => {});
    return run;
  }

  async read() {
    const game = await this.ctx.storage.get("game");
    if (game && Date.now() - game.createdAt > 6 * 60 * 60 * 1000) {
      await this.ctx.storage.delete("game");
      return null;
    }
    return game || null;
  }

  async save(game) {
    if (game.status === "finished" && !game.statsRecorded && this.env.DB) {
      const now = Math.floor(Date.now() / 1000);
      const winner = game.state?.winner;
      const statements = game.players.filter(Boolean).map((wallet, index) =>
        this.env.DB.prepare(
          "INSERT OR IGNORE INTO pool_player_results (room_code, wallet_address, outcome, created_at) VALUES (?, ?, ?, ?)"
        ).bind(game.code, wallet.toLowerCase(), winner === index ? "win" : "loss", now)
      );
      if (statements.length) await this.env.DB.batch(statements);
      game.statsRecorded = true;
    }
    await this.ctx.storage.put("game", game);
  }

  snapshot(game) {
    return {
      roomCode: game.code,
      players: game.players,
      hostWallet: game.hostWallet,
      status: game.status,
      state: game.state,
      serverTime: Date.now()
    };
  }

  broadcast(game, type = "state", message = "") {
    const payload = JSON.stringify({ type, game: this.snapshot(game), message });
    for (const socket of this.ctx.getWebSockets()) {
      try { socket.send(payload); } catch {}
    }
  }

  fetch(request) {
    return this.runExclusive(() => this.handleFetch(request));
  }

  async handleFetch(request) {
    const url = new URL(request.url);
    const wallet = (request.headers.get("x-eight-ball-wallet") || "").toLowerCase();

    if (request.method === "POST" && url.pathname === "/create") {
      if (await this.read()) return json({ ok: false, error: "Room code collision." }, 409);
      if (!wallet) return json({ ok: false, error: "Wallet missing." }, 400);
      const game = {
        code: url.searchParams.get("code") || "",
        players: [wallet, null],
        hostWallet: wallet,
        status: "waiting",
        state: null,
        createdAt: Date.now(),
        statsRecorded: false
      };
      await this.save(game);
      return json({ ok: true, room: this.snapshot(game) });
    }

    if (request.method === "POST" && url.pathname === "/join") {
      const game = await this.read();
      if (!game) return json({ ok: false, error: "Room not found." }, 404);
      if (!wallet) return json({ ok: false, error: "Wallet missing." }, 400);
      if (game.players.includes(wallet)) return json({ ok: true, room: this.snapshot(game) });
      if (game.status !== "waiting" || game.players[1]) {
        return json({ ok: false, error: "Room is full or already started." }, 409);
      }
      if (wallet === game.players[0]) return json({ ok: false, error: "The host cannot join twice." }, 409);
      game.players[1] = wallet;
      game.status = "active";
      game.state = createRackState();
      game.state.players = [...game.players];
      await this.save(game);
      this.broadcast(game, "started", "Both players joined. Break shot is ready.");
      return json({ ok: true, room: this.snapshot(game) });
    }

    if (request.method === "GET" && url.pathname === "/check-player") {
      const game = await this.read();
      if (!game) return json({ ok: false, error: "Room not found." }, 404);
      return game.players.includes(wallet)
        ? json({ ok: true })
        : json({ ok: false, error: "Wallet is not a player in this room." }, 403);
    }

    if (request.method === "GET" && url.pathname === "/snapshot") {
      const game = await this.read();
      if (!game) return json({ ok: false, error: "Room not found." }, 404);
      if (!game.players.includes(wallet)) return json({ ok: false, error: "Wallet is not a player in this room." }, 403);
      return json({ ok: true, room: this.snapshot(game) });
    }

    if (request.method === "GET" && url.pathname === "/ws") {
      const game = await this.read();
      if (!game) return json({ ok: false, error: "Room not found." }, 404);
      if (!game.players.includes(wallet)) return json({ ok: false, error: "Wallet is not a player in this room." }, 403);
      if (request.headers.get("Upgrade")?.toLowerCase() !== "websocket") {
        return json({ ok: false, error: "WebSocket upgrade required." }, 426);
      }
      const pair = new WebSocketPair();
      const [client, server] = Object.values(pair);
      this.ctx.acceptWebSocket(server);
      server.serializeAttachment({ wallet });
      server.send(JSON.stringify({ type: "state", game: this.snapshot(game), message: "Connected." }));
      return new Response(null, { status: 101, webSocket: client });
    }

    return json({ ok: false, error: "Room route not found." }, 404);
  }

  async webSocketMessage(socket, message) {
    await this.runExclusive(async () => {
      let action;
      try {
        if (typeof message !== "string" || message.length > 2048) throw new Error("Invalid message.");
        action = JSON.parse(message);
      } catch {
        socket.send(JSON.stringify({ type: "error", error: "Invalid game action." }));
        return;
      }

      const wallet = socket.deserializeAttachment()?.wallet;
      const game = await this.read();
      if (!game || game.status !== "active" || !game.state || !wallet || !game.players.includes(wallet)) {
        socket.send(JSON.stringify({ type: "error", error: "This room is not active for this wallet." }));
        return;
      }
      const playerIndex = game.players.indexOf(wallet);
      if (playerIndex !== game.state.turn) {
        socket.send(JSON.stringify({ type: "error", error: "It is not your turn." }));
        return;
      }

      if (action.type === "place-cue") {
        const placed = placeCueBall(game.state, Number(action.x), Number(action.y));
        if (!placed.ok) {
          socket.send(JSON.stringify({ type: "error", error: "Choose an open spot inside the table for the cue ball." }));
          return;
        }
        game.state = placed.state;
        game.state.players = [...game.players];
        await this.save(game);
        this.broadcast(game, "state", "Cue ball placed. Take your shot.");
        return;
      }

      if (action.type === "shot") {
        if (game.state.ballInHand) {
          socket.send(JSON.stringify({ type: "error", error: "Place the cue ball before shooting." }));
          return;
        }
        const angle = Number(action.angle);
        const power = Number(action.power);
        const calledPocket = action.calledPocket === null ? null : Number(action.calledPocket);
        if (!Number.isFinite(angle) || !Number.isFinite(power) || power < 0.08 || power > 1 ||
            (calledPocket !== null && (!Number.isInteger(calledPocket) || calledPocket < 0 || calledPocket > 5))) {
          socket.send(JSON.stringify({ type: "error", error: "Shot parameters are invalid." }));
          return;
        }
        const shot = simulateShot(game.state, { angle, power });
        if (!shot.ok) {
          socket.send(JSON.stringify({ type: "error", error: shot.error || "Shot rejected." }));
          return;
        }
        const outcome = applyShotOutcome(game.state, shot, playerIndex, calledPocket);
        game.state = outcome.state;
        game.state.players = [...game.players];
        game.state.moveNumber = (game.state.moveNumber || 0) + 1;
        game.state.lastShot = {
          ...(game.state.lastShot || {}),
          firstContact: shot.firstContact,
          potted: shot.potted,
          foul: outcome.foul,
          calledPocket
        };
        game.status = game.state.status === "finished" ? "finished" : "active";
        await this.save(game);
        this.broadcast(game, game.status === "finished" ? "finished" : "shot", outcome.message);
        return;
      }

      if (action.type === "resign") {
        game.state.status = "finished";
        game.state.winner = playerIndex === 0 ? 1 : 0;
        game.state.reason = "resignation";
        game.status = "finished";
        await this.save(game);
        this.broadcast(game, "finished", "A player resigned.");
        return;
      }

      socket.send(JSON.stringify({ type: "error", error: "Unsupported game action." }));
    });
  }

  async webSocketClose(socket) {
    try { socket.close(1000, "closed"); } catch {}
  }
}
