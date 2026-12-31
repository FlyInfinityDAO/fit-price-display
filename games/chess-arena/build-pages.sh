#!/usr/bin/env bash
set -euo pipefail

# Cloudflare Pages build for the standalone Chess Arena site.
# Run from the repository root; publish only the game frontend and its shared wallet bridge.
rm -rf dist
mkdir -p dist/games/daily-leagues dist/games/hokm/assets/music dist/games/chess-arena/music dist/games/chess-arena/css dist/games/chess-arena/js dist/games/backgammon/music dist/games/backgammon/css dist/games/backgammon/js dist/games/hokm/css dist/games/hokm/js dist/games/hokm/engine dist/games/ludo/css dist/games/ludo/js dist/games/eight-ball/css dist/games/eight-ball/js dist/games/snooker/css dist/games/snooker/js

cp games/chess-arena/index.html dist/games/chess-arena/index.html
cp games/chess-arena/music/Chess-music.mp3 dist/games/chess-arena/music/Chess-music.mp3
cp games/chess-arena/music/Chess-music.mp3 dist/games/backgammon/music/Chess-music.mp3
cp games/chess-arena/css/chess-arena.css dist/games/chess-arena/css/chess-arena.css
cp games/chess-arena/js/chess-arena.js dist/games/chess-arena/js/chess-arena.js
cp games/chess-arena/js/language.js dist/games/chess-arena/js/language.js

# Publish the standalone Backgammon Arena frontend and its local rules engine.
cp games/backgammon/index.html dist/games/backgammon/index.html
cp games/backgammon/css/backgammon.css dist/games/backgammon/css/backgammon.css
cp games/backgammon/js/backgammon.js dist/games/backgammon/js/backgammon.js
cp games/backgammon/js/backgammon-engine.js dist/games/backgammon/js/backgammon-engine.js
cp games/daily-leagues/index.html games/daily-leagues/daily-leagues.css games/daily-leagues/daily-leagues.js games/daily-leagues/config.mjs games/daily-leagues/contract-abi.js games/daily-leagues/hub-card.js games/daily-leagues/hub-card.css dist/games/daily-leagues/

# Publish the Games hub and existing Hokm frontend.
cp games/index.html dist/games/index.html
cp games/hokm/index.html dist/games/hokm/index.html
cp games/hokm/css/hokm.css games/hokm/css/hokm-classic-table.css games/hokm/css/hokm-neon-theme.css dist/games/hokm/css/
cp games/hokm/assets/music/art_roseman-jazz-swing-573323.mp3 dist/games/hokm/assets/music/
cp games/hokm/engine/hokm-engine.js dist/games/hokm/engine/hokm-engine.js
cp games/hokm/js/hokm-wallet-bridge.js games/hokm/js/hokm.js games/hokm/js/hokm-play.js games/hokm/js/hokm-online.js games/hokm/js/hokm-android-scroll.js games/hokm/js/hokm-neon-ambient.js dist/games/hokm/js/

# Publish Fly Ludo frontend and deterministic rules engine.
cp games/ludo/index.html dist/games/ludo/index.html
cp games/ludo/css/ludo.css dist/games/ludo/css/ludo.css
cp games/ludo/js/ludo.js dist/games/ludo/js/ludo.js
cp games/ludo/js/ludo-engine.js dist/games/ludo/js/ludo-engine.js

# Publish Eight Ball as a standalone game with online and local-practice modes.
cp games/eight-ball/index.html dist/games/eight-ball/index.html
cp games/eight-ball/css/eight-ball.css dist/games/eight-ball/css/eight-ball.css
cp games/eight-ball/js/eight-ball.js games/eight-ball/js/eight-ball-engine.js games/eight-ball/js/eight-ball-view.js games/eight-ball/js/eight-ball-aim.js dist/games/eight-ball/js/

# Publish Snooker as a standalone local-practice game.
cp games/snooker/index.html dist/games/snooker/index.html
cp games/snooker/css/snooker.css dist/games/snooker/css/snooker.css
cp games/snooker/js/snooker.js games/snooker/js/snooker-engine.js games/snooker/js/snooker-view.js games/snooker/js/snooker-aim.js dist/games/snooker/js/

# Reuse the exact brand assets from the main Fly Infinity website.
cp logo.png background-desktop.png background-mobile.png pwa-shell.css pwa-offline.js pwa-brand-neon.css dist/
cp walletconnect-bridge.js dist/walletconnect-bridge.js
cp global-bottom-nav.js global-bottom-nav.css dist/

# Shared game chrome and language/ambient scripts are referenced by both game pages
# via ../*. Copy them into dist/games so those URLs resolve in the standalone Pages build.
cp games/fi-neon-games.css games/fi-snakes-ui-theme.css games/shared-language-menu.js games/shared-neon-ambient.js games/shared-cue-ball-audio.js games/shared-daily-league-link.js games/shared-daily-league-link.css dist/games/

cat > dist/index.html <<'HTML'
<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width,initial-scale=1">
  <meta http-equiv="refresh" content="0;url=/games/chess-arena/">
  <title>Fly Infinity Chess Arena</title>
  <link rel="canonical" href="/games/chess-arena/">
</head>
<body>
  <p><a href="/games/chess-arena/">Open Fly Infinity Chess Arena</a></p>
</body>
</html>
HTML

test -s dist/games/chess-arena/index.html
test -s dist/games/backgammon/index.html
test -s dist/games/backgammon/js/backgammon-engine.js
test -s dist/games/index.html
test -s dist/games/daily-leagues/index.html
test -s dist/games/daily-leagues/daily-leagues.js
test -s dist/games/daily-leagues/config.mjs
test -s dist/games/daily-leagues/contract-abi.js
test -s dist/games/daily-leagues/hub-card.js
test -s dist/games/daily-leagues/hub-card.css
test -s dist/games/shared-daily-league-link.js
test -s dist/games/shared-daily-league-link.css
test -s dist/games/hokm/index.html
test -s dist/games/hokm/js/hokm.js
test -s dist/games/ludo/index.html
test -s dist/games/ludo/js/ludo-engine.js
test -s dist/games/eight-ball/index.html
test -s dist/games/eight-ball/css/eight-ball.css
test -s dist/games/eight-ball/js/eight-ball.js
test -s dist/games/eight-ball/js/eight-ball-engine.js
test -s dist/games/eight-ball/js/eight-ball-view.js
test -s dist/games/eight-ball/js/eight-ball-aim.js
test -s dist/games/shared-cue-ball-audio.js
test -s dist/games/snooker/index.html
test -s dist/games/snooker/css/snooker.css
test -s dist/games/snooker/js/snooker.js
test -s dist/games/snooker/js/snooker-engine.js
test -s dist/games/snooker/js/snooker-view.js
test -s dist/games/snooker/js/snooker-aim.js
test -s dist/walletconnect-bridge.js
test -s dist/global-bottom-nav.js
test -s dist/global-bottom-nav.css
test -s dist/games/fi-neon-games.css
test -s dist/games/shared-language-menu.js
test -s dist/games/shared-neon-ambient.js
