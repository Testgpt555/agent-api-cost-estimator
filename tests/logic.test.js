"use strict";
var assert = require("assert");
var L = require("../assets/logic.js");

var checks = 0;
function ok(cond, msg) {
  assert.ok(cond, msg);
  checks++;
}
function eq(a, b, msg) {
  assert.strictEqual(a, b, msg);
  checks++;
}
function close(a, b, msg) {
  assert.ok(Math.abs(a - b) < 1e-9, msg + " (got " + a + ", want " + b + ")");
  checks++;
}

try {
  // toNumber
  eq(L.toNumber("5"), 5, "toNumber parses string");
  eq(L.toNumber(-3), 0, "toNumber clamps negatives");
  eq(L.toNumber("abc"), 0, "toNumber handles NaN");

  // egressGb: 1,048,576 requests * 1 KB = 1 GB
  close(L.egressGb(1048576, 1), 1, "egressGb 1M req at 1KB = 1GB");
  close(L.egressGb(0, 50), 0, "egressGb zero requests");

  // tieredRequestCost
  close(L.tieredRequestCost(50000, 100000, 0.15, 5000000, 0.10), 0, "tiered under free tier");
  // 1M requests, 100k free, tier2 rate 0.15/M -> 900k in tier2 = 0.135
  close(L.tieredRequestCost(1000000, 100000, 0.15, 5000000, 0.10), 0.135, "tiered tier2 only");
  // 6M requests: 4.9M in tier2 (0.735) + 1M in tier3 (0.10) = 0.835
  close(L.tieredRequestCost(6000000, 100000, 0.15, 5000000, 0.10), 0.835, "tiered tier2+tier3");

  // computeBreakdown perRequest
  var rates = {
    ratePerMillion: 0.20,
    rateEgressGb: 0.09,
    rateStorageGb: 0.023,
    rateConcurrency: 0.50,
    tier1Free: 100000,
    tier2Rate: 0.15,
    tier2Cap: 5000000,
    tier3Rate: 0.10
  };
  var inputs = { requests: 1000000, payloadKb: 50, concurrency: 50, storageGb: 100 };

  var b1 = L.computeBreakdown(inputs, rates, "perRequest");
  eq(b1.length, 3, "perRequest has 3 line items");
  close(b1[0].cost, 0.20, "perRequest request cost");
  close(b1[1].cost, 100 * 0.023, "storage cost");
  close(b1[2].cost, 50 * 0.50, "concurrency cost");

  var t1 = L.computeTotals(inputs, rates, "perRequest");
  close(t1.monthly, 0.20 + 2.3 + 25, "perRequest monthly total");
  close(t1.annual, t1.monthly * 12, "annual is 12x monthly");

  // perGb model
  var b2 = L.computeBreakdown(inputs, rates, "perGb");
  var gb = L.egressGb(1000000, 50);
  close(b2[0].cost, gb * 0.09, "perGb egress cost");

  // tiered model
  var b3 = L.computeBreakdown(inputs, rates, "tiered");
  close(b3[0].cost, 0.135, "tiered request cost in breakdown");

  // sensitivity
  var sens = L.computeSensitivity(inputs, rates, "perRequest", [1, 2, 5]);
  eq(sens.length, 3, "sensitivity has 3 rows");
  close(sens[0].monthly, t1.monthly, "baseline matches totals");
  close(sens[1].requests, 2000000, "2x requests");
  close(sens[2].requests, 5000000, "5x requests");
  // 2x: request cost doubles, storage/concurrency fixed
  close(sens[1].monthly, 0.40 + 2.3 + 25, "2x monthly cost");

  // formatUsd
  eq(L.formatUsd(1.5), "$1.50", "formatUsd two decimals");
  eq(L.formatUsd(0), "$0.00", "formatUsd zero");

  console.log("ok - " + checks + " checks passed");
} catch (err) {
  console.error("FAIL - " + err.message);
  process.exit(1);
}
