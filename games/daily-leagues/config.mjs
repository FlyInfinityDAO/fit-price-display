export const CHAIN_ID = 97;
export const CHAIN_ID_HEX = "0x61";
export const CHAIN_NAME = "BNB Smart Chain Testnet";
export const NETWORK100_ADDRESS = "0x6a4ab1AD9Fd8Da9b870a0C306bFec6D22717FFc5";
export const NETWORK100_FOUNDER = "0x1D7BC3282787862b17eA3074B27c02fCE214d487";
export const RPC_URLS = [
  "https://bsc-testnet-rpc.publicnode.com",
  "https://data-seed-prebsc-1-s1.binance.org:8545/"
];
export const EXPLORER_URL = "https://testnet.bscscan.com";
export const RESULT_API_URL = "https://fly-daily-leagues-api.flyinfinityplatform.workers.dev";

export const GAME_CONFIGS = Object.freeze([
  { id: 1, slug: "chess-arena", key: "chess", name: "Chess Arena", weekday: 1, capacity: 16, playersPerMatch: 2, payout: "70/30", format: "Individual knockout" },
  { id: 2, slug: "backgammon", key: "backgammon", name: "Backgammon", weekday: 2, capacity: 16, playersPerMatch: 2, payout: "70/30", format: "Individual knockout" },
  { id: 3, slug: "hokm", key: "hokm", name: "Hokm", weekday: 3, capacity: 32, playersPerMatch: 4, payout: "50/50", format: "Two-player winning team advances" },
  { id: 4, slug: "ludo", key: "ludo", name: "Ludo", weekday: 4, capacity: 16, playersPerMatch: 4, payout: "70/30", format: "Four opening tables; table winners reach final four" },
  { id: 5, slug: "snakes-and-ladders", key: "snakes", name: "Snakes & Ladders", weekday: 5, capacity: 16, playersPerMatch: 2, payout: "70/30", format: "Individual knockout" },
  { id: 6, slug: "eight-ball", key: "eightBall", name: "Eight Ball", weekday: 6, capacity: 16, playersPerMatch: 2, payout: "70/30", format: "Individual knockout" },
  { id: 7, slug: "snooker", key: "snooker", name: "Snooker", weekday: 7, capacity: 16, playersPerMatch: 2, payout: "70/30", format: "Individual knockout" }
]);

export function gameForDate(date = new Date()) {
  const weekdayMondayZero = (date.getUTCDay() + 6) % 7;
  return GAME_CONFIGS[weekdayMondayZero];
}

export function gameById(id) {
  return GAME_CONFIGS.find((game) => game.id === Number(id)) || null;
}

export function shortenAddress(address) {
  if (!/^0x[0-9a-f]{40}$/i.test(String(address || ""))) return "—";
  return String(address).slice(0, 6) + "…" + String(address).slice(-4);
}

export function formatUtcTimestamp(value) {
  const timestamp = Number(value);
  if (!Number.isFinite(timestamp) || timestamp <= 0) return "—";
  return new Date(timestamp * 1000).toISOString().replace("T", " ").replace(".000Z", " UTC");
}
