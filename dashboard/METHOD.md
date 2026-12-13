# Launch Aperture v4 — method

Implied value = curve value if a token existed × odds the protocol records one.

**Size curve.** OLS ln(mcap) = 6.965 + 0.522·ln(TVL) on 128 priced peers (mcap>0, tvl>0).
Held-out median miss 3.7×; Huber wins neither held-out test nor walk-forward, so OLS stays.
P25/P75 residual ratios give the curve-error range.

**Odds.** 0.6·A + 0.4·B ridge logits with category intercepts, refit from the snapshot at
runtime and asserted against recorded constants. A: base 5 (log TVL, log age, log chains,
7d change clipped ±0.5, missing-date flag) + peer-odds. B: base 5 + 10 chain-identity +
peer-odds + 43 name features (length, words, digit, version marker, keyword flags) + 6 spline
terms (logTVL², hinge at 10^8, logAge², change², |change|, logTVL×logAge). Peer-odds is the
logit of the smoothed token rate in category × chainGroup cells (k=10, leave-one-out on
train rows, global-rate fallback). No mcap/gecko/symbol predictors.

**Validation.** CV (3 seeds × 5 folds) Brier 0.1823, AUC 0.7984 vs constant 0.248/0.50.
Holdouts H1 0.1716/0.8246, H2 0.1875/0.7872, H3 0.1829/0.8035. Round 7: CV 0.1858/0.7901,
H1 0.1775, H2 0.1926 — v4 beats it on every split; paired holdouts 7/8, mean gain +0.0058,
worst −0.0025. GBM/RF/extra-trees were dropped (CV 0.19–0.23). Targets Brier ≤0.175 /
AUC ≥0.80 remain unmet; outcome is current token presence, not a future launch.

**Board.** 198 pre-token protocols ranked by implied value, whole 40-row watchlist included.
758 = 198 ranked + 144 set aside + 416 token-bearing. Bootstrap B=200 refits both logits,
peer table and curve for rank/value P10–P90.

**Farm.** $100 USDC deposit, 12 weeks, drop = implied × 7.5% / 2,000 farmers. Chain-tier
gas/time: Ethereum $28/135min, L2 $4/110, Solana $1/100, other $3/110; 12 txs, week-labelled
steps with cost/time/txs and category routes (incl. Risk Curators, CDP, RWA). FARM at
net/h ≥ $100. Hypothetical: verify support, risks and eligibility; no drop is guaranteed.
