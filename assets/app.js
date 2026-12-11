(function () {
  "use strict";
  var L = window.HostingCostLogic;

  function $(id) { return document.getElementById(id); }

  function readInputs() {
    return {
      requests: $("requests").value,
      payloadKb: $("payloadKb").value,
      concurrency: $("concurrency").value,
      storageGb: $("storageGb").value
    };
  }

  function readRates() {
    return {
      ratePerMillion: $("ratePerMillion").value,
      rateEgressGb: $("rateEgressGb").value,
      rateStorageGb: $("rateStorageGb").value,
      rateConcurrency: $("rateConcurrency").value,
      tier1Free: $("tier1Free").value,
      tier2Rate: $("tier2Rate").value,
      tier2Cap: $("tier2Cap").value,
      tier3Rate: $("tier3Rate").value
    };
  }

  function selectedModel() {
    var radios = document.querySelectorAll('input[name="model"]');
    for (var i = 0; i < radios.length; i++) {
      if (radios[i].checked) return radios[i].value;
    }
    return "perRequest";
  }

  function renderBreakdown(items) {
    var body = $("breakdownBody");
    body.innerHTML = "";
    for (var i = 0; i < items.length; i++) {
      var tr = document.createElement("tr");
      var td1 = document.createElement("td");
      td1.textContent = items[i].label;
      var td2 = document.createElement("td");
      td2.textContent = items[i].quantity;
      var td3 = document.createElement("td");
      td3.textContent = L.formatUsd(items[i].cost);
      tr.appendChild(td1); tr.appendChild(td2); tr.appendChild(td3);
      body.appendChild(tr);
    }
  }

  function renderSensitivity(rows) {
    var body = $("sensitivityBody");
    body.innerHTML = "";
    for (var i = 0; i < rows.length; i++) {
      var tr = document.createElement("tr");
      var label = rows[i].factor === 1 ? "Baseline" : rows[i].factor + "x traffic";
      var cells = [
        label,
        Math.round(rows[i].requests).toLocaleString(),
        L.formatUsd(rows[i].monthly),
        L.formatUsd(rows[i].annual)
      ];
      for (var c = 0; c < cells.length; c++) {
        var td = document.createElement("td");
        td.textContent = cells[c];
        tr.appendChild(td);
      }
      body.appendChild(tr);
    }
  }

  function update() {
    var inputs = readInputs();
    var rates = readRates();
    var model = selectedModel();

    var totals = L.computeTotals(inputs, rates, model);
    $("monthlyTotal").textContent = L.formatUsd(totals.monthly);
    $("annualTotal").textContent = L.formatUsd(totals.annual);
    renderBreakdown(totals.items);

    var sens = L.computeSensitivity(inputs, rates, model, [1, 2, 5]);
    renderSensitivity(sens);
  }

  function bind() {
    var inputs = document.querySelectorAll("input");
    for (var i = 0; i < inputs.length; i++) {
      inputs[i].addEventListener("input", update);
      inputs[i].addEventListener("change", update);
    }
    update();
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", bind);
  } else {
    bind();
  }
})();
