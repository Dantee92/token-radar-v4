# Token Radar v4 — evidence-first token launch radar

[![make.fun · token-radar-01](https://make.fun/badge/token-radar-01.svg)](https://make.fun/bounty/token-radar-01?utm_source=github&utm_medium=readme&utm_campaign=token-radar-01)
[![rank](https://make.fun/badge/token-radar-01/Dantee92/token-radar-v4/rank.svg)](https://make.fun/bounty/token-radar-01/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=token-radar-01)
[![reward](https://make.fun/badge/token-radar-01/Dantee92/token-radar-v4/reward.svg)](https://make.fun/bounty/token-radar-01?utm_source=github&utm_medium=readme&utm_campaign=token-radar-01)

Built by [@eagle-e-sports](https://make.fun/r/4bbk343w) — join make.fun free via my referral link: https://make.fun/r/4bbk343w

## Validation first (computed by the program, refit at runtime)

| model | leave-one-out | walk-forward (train listed < 2025-01-01) | pooled walk-forward |
|---|---|---|---|
| Size curve, median miss | ×3.60 (94 priced comps) | **×1.84** (train 42 / test 29) | ×1.84 |
| Peer odds, Brier / AUC | **0.149 / 0.851** (518 dated peers) | 0.202 / 0.755 (train 256 / test 262) | 0.202 / 0.777 |

A term is kept only when it improves **both** held-out folds. That rule kept
12% calibration shrinkage on the size curve (walk-forward ×2.03 → ×1.84) and,
for the odds model, age, all-peer category token share, log TVL, 7-day
growth, the off-list step-down and the above-floor flag. It rejected
category adjustments, age/growth/chain/curvature terms on the size curve,
chain count on the odds model, and name-length placebos on both. The full
ladders are on the dashboard.

## Accounting — all 758 protocols

198 ranked pre-token (40 watchlist + 20 off-list + 138 early) + 144 token
already priced + 272 token recorded unpriced + 144 pre-token excluded by the
watchlist rule (bridges, liquid staking/restaking, CEX, versioned pools,
wrapped/staked names) = 758. Computed partition, nothing dropped silently;
token-trading and pre-token protocols are never mixed on the board.

## Method

- **Launch value:** Huber log-log curve of market cap on TVL over the priced
  comps outside excluded categories, with calibration shrinkage toward the
  comps' median log market cap. R² is 0.102 — TVL is a weak size signal, so
  every row carries bootstrap value bands (p10–p90 spans an order of
  magnitude) and rank ranges from 200 seeded refits.
- **Token odds:** ridge logistic regression for "records a token" over dated
  peers. Odds say how often peers like this record a token; they do not
  predict a launch date.
- **Implied value** = launch value × token odds. Board total $732.8M over
  198 rows; top rows USDD, Veda, Bittensor dTAO, Symbiotic, b14g.
- **Farm plans:** every row costed — 5% community allocation shared pro-rata
  over min(TVL/$5,000, 100,000) wallets, cheapest-chain gas, 4% T-bill carry,
  $25/hour wage hurdle. 31 FARM / 96 MARGINAL / 71 SKIP, median net $8.68.
  A SKIP verdict prices the farm, never the rank.

## Honest caveats

Walk-forward is a cohort test, not a point-in-time backtest: TVL and growth
are the snapshot's values for both cohorts. The young walk-forward cohort
records tokens less often than the training cohort, which is why its Brier
score is worse — reported, not hidden. Allocation, farmer count and gas are
stated assumptions, identical for every row; each plan prints its own
arithmetic so the reader can re-price it.

## Run

```sh
mkdir -p out
MAKEFUN_OUTPUT_DIR=out node main.ts --input <snapshot.json>
```

Node 22, standard library only, deterministic (seeded bootstrap, no clock,
no network, no hardcoded protocol names): two runs are byte-identical.
Writes `board.json`, `data.js`, `dashboard/`, `screenshots/` and
`dossier.json` (vendored make.fun library) to the output directory.

Implied values are this entry's own model claim, not a make.fun figure and
not financial advice.
