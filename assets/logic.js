(function (root) {
  "use strict";

  function toNumber(v) {
    var n = typeof v === "number" ? v : parseFloat(v);
    return isFinite(n) && n >= 0 ? n : 0;
  }

  // Requests billed under a three-tier model.
  function tieredRequestCost(requests, tier1Free, tier2Rate, tier2Cap, tier3Rate) {
    var r = toNumber(requests);
    var free = toNumber(tier1Free);
    var cap = toNumber(tier2Cap);
    var t2 = toNumber(tier2Rate);
    var t3 = toNumber(tier3Rate);
    if (r <= free) return 0;
    var inTier2 = Math.min(r, cap) - free;
    if (inTier2 < 0) inTier2 = 0;
    var inTier3 = r > cap ? r - cap : 0;
    return (inTier2 / 1e6) * t2 + (inTier3 / 1e6) * t3;
  }

  // Egress GB from requests and average payload KB.
  function egressGb(requests, payloadKb) {
    return (toNumber(requests) * toNumber(payloadKb)) / (1024 * 1024);
  }

  // Build line items for a given model and inputs.
  function computeBreakdown(inputs, rates, model) {
    var requests = toNumber(inputs.requests);
    var payloadKb = toNumber(inputs.payloadKb);
    var concurrency = toNumber(inputs.concurrency);
    var storageGb = toNumber(inputs.storageGb);

    var items = [];

    if (model === "perRequest") {
      var reqCost = (requests / 1e6) * toNumber(rates.ratePerMillion);
      items.push({ label: "Requests", quantity: requests + " req", cost: reqCost });
    } else if (model === "perGb") {
      var gb = egressGb(requests, payloadKb);
      var gbCost = gb * toNumber(rates.rateEgressGb);
      items.push({ label: "Egress", quantity: gb.toFixed(2) + " GB", cost: gbCost });
    } else if (model === "tiered") {
      var tierCost = tieredRequestCost(
        requests,
        rates.tier1Free,
        rates.tier2Rate,
        rates.tier2Cap,
        rates.tier3Rate
      );
      items.push({ label: "Requests (tiered)", quantity: requests + " req", cost: tierCost });
    }

    var storageCost = storageGb * toNumber(rates.rateStorageGb);
    items.push({ label: "Storage", quantity: storageGb + " GB", cost: storageCost });

    var concCost = concurrency * toNumber(rates.rateConcurrency);
    items.push({ label: "Concurrency", quantity: concurrency + " units", cost: concCost });

    return items;
  }

  function sumCosts(items) {
    var total = 0;
    for (var i = 0; i < items.length; i++) total += items[i].cost;
    return total;
  }

  function computeTotals(inputs, rates, model) {
    var items = computeBreakdown(inputs, rates, model);
    var monthly = sumCosts(items);
    return { items: items, monthly: monthly, annual: monthly * 12 };
  }

  // Sensitivity: scale requests (and egress) by factor; storage/concurrency held.
  function computeSensitivity(inputs, rates, model, factors) {
    var out = [];
    for (var i = 0; i < factors.length; i++) {
      var f = factors[i];
      var scaled = {
        requests: toNumber(inputs.requests) * f,
        payloadKb: inputs.payloadKb,
        concurrency: inputs.concurrency,
        storageGb: inputs.storageGb
      };
      var t = computeTotals(scaled, rates, model);
      out.push({ factor: f, requests: scaled.requests, monthly: t.monthly, annual: t.annual });
    }
    return out;
  }

  function formatUsd(n) {
    var v = isFinite(n) ? n : 0;
    return "$" + v.toFixed(2);
  }

  var api = {
    toNumber: toNumber,
    tieredRequestCost: tieredRequestCost,
    egressGb: egressGb,
    computeBreakdown: computeBreakdown,
    sumCosts: sumCosts,
    computeTotals: computeTotals,
    computeSensitivity: computeSensitivity,
    formatUsd: formatUsd
  };

  if (typeof module !== "undefined" && module.exports) {
    module.exports = api;
  }
  root.HostingCostLogic = api;
})(typeof window !== "undefined" ? window : this);
