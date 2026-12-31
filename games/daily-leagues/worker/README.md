# Fly Infinity Daily Leagues API

This Worker is the private result-signing adapter for the Fly Infinity Game contract on BNB Smart Chain Testnet (chain ID 97).

## Security boundary

- The EIP-712 private key is a Cloudflare Worker secret named `GAME_RESULT_SIGNER_PRIVATE_KEY`. It must never be copied into GitHub Pages or a browser bundle.
- The signing route requires the separate `LEAGUE_ENGINE_TOKEN` bearer secret. It is intended for trusted server-side game engines only.
- Before signing, the Worker reads the live Game contract through Network100, checks that the league is in `InProgress`, verifies both recipients belong to `Get_League_Players(leagueId)`, and confirms its signing wallet matches the on-chain `Result_Signer()`.
- D1 stores one immutable signed result per league ID. A later request with different recipients or a different replay hash is rejected.
- The browser is not allowed to supply a winner or call the signer endpoint.
- This adapter authenticates a result submitted by a trusted game engine. It does not itself execute or independently prove Chess, Backgammon, Hokm, Ludo, Snakes, Eight Ball or Snooker rules. Each game Worker must be wired to send a server-validated final result before this becomes an end-to-end winner-detection system.

## Endpoints

- `GET /api/health`: public readiness, linked contract, on-chain signer match and D1 status. It never returns a private key or engine token.
- `POST /api/results/sign`: private, engine-authenticated EIP-712 signing request. The JSON body contains `leagueId`, `recipientOne`, `recipientTwo` and a non-zero `resultHash`.
- `POST /api/results/submit`: private relayer endpoint. It reads the immutable signed D1 record and submits `Submit_League_Result` to the Game contract, then confirms the league reached `Finalized`. The relayer EOA must hold native test BNB for gas.

The signature binds the chain ID, Game contract, league ID, game ID, roster hash, rules hash, recipients, replay hash and current contract nonce.

## Deployment

The repository workflow provisions the dedicated D1 database, deploys the Worker and creates the two Worker secrets only when absent. The signer address is printed in the deployment summary. After Game is deployed and linked, the authorized Key_Rotation_Authority must set that exact address with `Set_Result_Signer(address)` from the Daily Leagues portal.

No game Worker service bindings or bracket orchestration are included in this initial adapter.
