# Hosting & API Cost Estimator

A single-page, offline tool that estimates monthly and annual hosting/API cost from a traffic profile and editable rate assumptions. It supports three pricing models (per-request, per-GB egress, and tiered requests), shows a line-item breakdown, and renders a sensitivity table at 1x, 2x, and 5x traffic.

## What it does

- Inputs: expected monthly requests, average payload size (KB), peak concurrency, storage needed (GB).
- Editable rate assumptions: per-request price per 1M requests, egress price per GB, storage price per GB-month, concurrency price per unit-month, and tier thresholds/rates for the tiered model.
- Pricing models: per-request, per-GB (egress), tiered.
- Outputs: monthly total, annual total, line-item breakdown, and a sensitivity table at 1x/2x/5x traffic.
- All arithmetic lives in `assets/logic.js` as pure functions; `assets/app.js` only reads the DOM and calls those functions.

## How to run

Open `index.html` directly in a browser (works from the file system, no server or build step). All assets are local.

## How to test

```
node tests/logic.test.js
```

Uses only Node's built-in `assert`. Prints `ok - N checks passed` on success and exits non-zero on failure.

## Limits

- Estimates only: figures derive entirely from the rate assumptions you enter, not from any provider's live pricing.
- Sensitivity scales request volume (and therefore egress) only; storage and concurrency are held constant.
- Concurrency is priced as a flat per-unit-month rate; no burst or autoscaling behavior is modeled.
- No taxes, discounts, committed-use terms, or free-tier resets beyond the single tier-1 free allowance are modeled.
- Payload size is treated as a single average; no distribution of request sizes is considered.
