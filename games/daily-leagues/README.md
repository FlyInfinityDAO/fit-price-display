# Fly Infinity Daily Leagues — Integration Notes

## Current target

The first integration targets **BNB Smart Chain Testnet (chain ID 97)**. The portal reads the Game address through the known Network100 contract getter Fly_Infinity_Games_Contract(); it does not hardcode a Game contract address.

Network100 testnet address:
- 0x6a4ab1AD9Fd8Da9b870a0C306bFec6D22717FFc5

Configured Network100 Founder for the testnet deployment module:
- 0x1D7BC3282787862b17eA3074B27c02fCE214d487

The Game contract has been merged to the contracts repository, but a Game deployment and its one-time Network100 link must exist before player transactions become active. The web portal currently shows this deployment/link state rather than pretending that a missing contract is live.

## Required deployment and linking sequence

1. Deploy the fly-daily-leagues-api Cloudflare Worker and its isolated fly-daily-leagues-db D1 database using the repository workflow.
2. Read the public configuredSignerAddress from the Worker /api/health response or the GitHub Actions deployment summary. This is the EOA for the Game constructor's initialResultSigner.
3. Ensure the linked Network100, FIT Token, FITD and Retirement contracts are deployed and cross-linked on chain 97.
4. Deploy Fly_Infinity_Game with constructor arguments in this order: FITD, Network100, FIT Token, Retirement, Key_Rotation_Authority EOA, Cloudflare result-signer EOA.
5. Connect the Network100 Founder wallet to the Daily Leagues portal and call the one-time Set_Game_Contract(gameAddress) action. The portal checks that the provided address contains deployed bytecode before sending the transaction.
6. Confirm that the Game contract's on-chain Result_Signer() equals the Cloudflare signer EOA. If it does not, the Key_Rotation_Authority can use the portal's signer rotation panel.
7. Fund the Cloudflare signer EOA with native test BNB so it can submit Submit_League_Result relayer transactions. It is not a prize pool wallet and does not receive player prizes.

The portal will automatically discover the linked Game address after Network100 is linked and exposes the on-chain player actions, reads and admin operations.

## Contract schedule and player actions

- Monday: Chess, 16 players, 1v1, first/second split 70/30.
- Tuesday: Backgammon, 16 players, 1v1, 70/30.
- Wednesday: Hokm/Hakam, 32 players, 4 per match; the two members of the final winning team split 50/50.
- Thursday: Ludo, 16 players, four opening tables of four and a final four; 70/30.
- Friday: Snakes & Ladders, 16 players, 1v1, 70/30.
- Saturday: Eight Ball, 16 players, 1v1, 70/30.
- Sunday: Snooker, 16 players, 1v1, 70/30.

All schedule times are UTC:
- Register_For_Today() is open from 11:30:00 inclusive until 12:00:00 exclusive.
- Start_League() is callable by an active Network100 Owner only, from 12:00:00 inclusive until 12:30:00 exclusive.
- Finalize_League_Selection(leagueId) is permissionless after the start transaction.
- Sync_Funding() is permissionless.
- Claim_Prize() is called by the player's active Network100 wallet.
- The portal also exposes relevant public read functions and the Founder / key-authority operations required to link Game and rotate the result signer.

The contract has no separate Join_League() method; Register_For_Today() is the player's entry. There is no entry fee or separate token approval to register.

The contract can skip a day's league if there are too few registered candidates, if nobody starts the league in the permitted window, or if no prize reserve is available. The marketing line about two daily winners is not an unconditional smart-contract guarantee.

## Prize asset warning

The current portal configuration is **testnet-only**. The Game contract caps each Network100 Owner's lifetime prizes at 300 units of its configured FITD token. On chain 97 that is the Fly Infinity Test Dollar test token, not redeemable USDT. The requested “up to $300 USDT” promotion must not be presented as a live USDT payout until the intended production token, chain and deployment are verified.

## Result validation boundary

The Cloudflare Worker:
- checks the league is InProgress;
- obtains the selected roster from the on-chain Game contract;
- requires both prize recipients to belong to that roster;
- verifies its private-key address matches Result_Signer() on chain;
- signs the contract's EIP-712 result fields;
- locks one result per league ID in D1;
- relays the stored signature to Submit_League_Result and confirms the on-chain Finalized state.

The signing and relay Worker does **not** execute or prove the game rules. The result request must come from a trusted server-side game engine after it has validated the full official tournament bracket/replay. Existing private rooms, CPU matches and local practice are not automatically league matches. Each game Worker still needs its league-specific roster/bracket integration. Snooker is currently local practice only and needs an authoritative online Worker before it can produce official league outcomes.

The existing online room APIs for Chess, Backgammon, Hokm, Ludo, Snakes & Ladders and Eight Ball currently enforce their regular BNB Smart Chain Mainnet wallet-access flow (chain ID 56). That room mode is distinct from this contract testnet portal on chain ID 97. Before official league matches are enabled, each game Worker must be adapted to the target chain and must create/authorize matches from the on-chain selected roster, then validate the full tournament progression before calling the private result-signing flow.

No private key or internal engine token is stored in this site repository or sent to browser code.
