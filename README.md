# Launch Aperture v4

[![make.fun · token-radar-01](https://make.fun/badge/token-radar-01.svg)](https://make.fun/bounty/token-radar-01?utm_source=github&utm_medium=readme&utm_campaign=token-radar-01)
[![rank](https://make.fun/badge/token-radar-01/hannya1/token-radar-08/rank.svg)](https://make.fun/bounty/token-radar-01/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=token-radar-01)
[![reward](https://make.fun/badge/token-radar-01/hannya1/token-radar-08/reward.svg)](https://make.fun/bounty/token-radar-01?utm_source=github&utm_medium=readme&utm_campaign=token-radar-01)

Pre-token radar: 198 protocols with no token recorded, ranked by implied value =
size-curve value if a token existed × model odds it records one. Whole 40-row watchlist
covered. Costed, week-labelled farm routes per protocol. Sealed 2026-11-14 snapshot,
fully offline.

**Evidence:** odds CV Brier **0.182** / AUC **0.798** (constant 0.248 / 0.50); holdouts
H1 0.172, H2 0.188, H3 0.183 — beats round 7 (CV 0.186) on every split, paired holdouts
7/8. Size curve from 128 priced peers, 3.7× median held-out miss. Bootstrap B=200 rank
ranges. Verdicts: 59 FARM / 135 MARGINAL / 4 SKIP.

Run: `node main.ts --input kit/token-radar-01-kit/input/snapshot.json` writes board.json,
dashboard data and dossier.json. Method and honest limits: `dashboard/METHOD.md`.
Outcome modelled is current token presence, not a future launch or promised reward.
