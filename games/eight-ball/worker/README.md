# Fly Infinity Eight Ball

Dedicated two-player 8-ball pool game. It is isolated from the existing Chess/Backgammon, Hokm, Ludo and Snakes & Ladders services.

## Game contract alignment

- Fly_Infinity_Game.GAME_EIGHT_BALL is game ID 6.
- Daily selection capacity: 16 eligible players.
- Match format: 1 vs 1 (two players per match).
- Individual-game rules hash family: FlyInfinityGame:Individual:16:final-two:70-30:v1: with uint8 game ID 6 appended.
- The current web game is a separate casual multiplayer experience. It does not register on-chain candidates, submit EIP-712 LeagueResult signatures, or transfer/award FITD. Contract tournament integration is intentionally deferred until the game and contract deployment are separately approved.

## Resources

- Worker: fly-eight-ball-api
- D1 database: fly-eight-ball-db
- Durable Object: EightBallRoom
- D1 binding: DB
- Durable Object binding: EIGHT_BALL_ROOMS
- Frontend: https://flyinfinityverse.github.io/games/eight-ball/
- API: https://fly-eight-ball-api.flyinfinityplatform.workers.dev

## Access

- BNB Smart Chain (chain ID 56).
- Minimum balance: 1 FIT.
- Wallet authentication is a free signed message.
- No transaction, token transfer, entry fee, or financial reward.
- HMAC sessions expire after 30 minutes. FIT balance is rechecked for protected requests and WebSocket ticket creation.

## Gameplay and room authority

- Two wallet-connected players join a six-character private room code.
- Durable Object owns turn order, cue placement, shot simulation, 8-ball rules and match completion.
- The browser renders the shared deterministic physics engine for smooth shot animation; the server computes and broadcasts the authoritative final state.
- Standard solids/stripes assignment, fouls, ball-in-hand after a foul, and a called-pocket rule for the 8-ball.
- Online match results are recorded in the dedicated D1 leaderboard. These casual results are not on-chain league results.

## Deployment

- Use only the dedicated fly-eight-ball-db database.
- Wrangler applies migrations/0001_initial.sql and provisions the SQLite-backed EightBallRoom namespace.
- Configure the Cloudflare Worker secret SESSION_SECRET (minimum 32 random characters; never commit it).
- GitHub Actions uses CLOUDFLARE_API_TOKEN and CLOUDFLARE_ACCOUNT_ID.
- The eight-ball Cloudflare workflow runs syntax checks and tests, applies remote D1 migrations, deploys the isolated Worker and verifies health, wallet challenge and CORS.
- Expired wallet challenges, WebSocket tickets and rate-limit rows are pruned on demand during wallet challenge requests; this Worker does not consume an account Cron trigger.
