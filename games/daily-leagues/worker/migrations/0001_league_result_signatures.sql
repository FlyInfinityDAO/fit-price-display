CREATE TABLE IF NOT EXISTS league_result_signatures (
  league_id TEXT PRIMARY KEY,
  game_id INTEGER NOT NULL,
  roster_hash TEXT NOT NULL,
  rules_hash TEXT NOT NULL,
  recipient_one TEXT NOT NULL,
  recipient_two TEXT NOT NULL,
  result_hash TEXT NOT NULL,
  nonce TEXT NOT NULL,
  signer_address TEXT NOT NULL,
  signature TEXT NOT NULL,
  created_at INTEGER NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_league_result_signatures_created_at
  ON league_result_signatures(created_at);
