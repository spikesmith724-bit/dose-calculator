// Peptide Library UI for the Dose Calculator. Plain, lightweight rendering (no effects).
(function () {
  "use strict";
  var data = window.PeptideLibrary;
  if (!data) return;
  var LIBRARY = data.LIBRARY, CATEGORIES = data.CATEGORIES;
  var $ = function (id) { return document.getElementById(id); };
  var list = $("lib-list");
  if (!list) return;
  var q = "", cat = "All";

  function esc(s) { return String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;"); }
  function r2(n) { return Math.round(n * 100) / 100; }
  function fmtU(n) { return r2(n).toString(); }
  function fmtN(n) { return (Math.round(n * 1000) / 1000).toString(); }

  // Parse a blend component dose label like "250 mcg" or "2.5 mg" into mg.
  function labelMg(label) {
    var m = String(label).match(/([\d.]+)\s*(mcg|mg)/i);
    if (!m) return NaN;
    return /mcg/i.test(m[2]) ? parseFloat(m[1]) / 1000 : parseFloat(m[1]);
  }

  // Work out the U-100 draw from the math: units = dose / (amount / water) x 100.
  // Blends use the first (primary) component; IU rows stay in IU.
  function calc(e) {
    var mode = e.iu ? "iu" : "mg";
    var total, doses, unitLabel;
    if (e.b) {
      total = e.b[0][1];
      doses = [labelMg(e.b[0][2])];
    } else if (e.iu) {
      total = e.iu; doses = e.d.slice();
    } else {
      total = e.mg; doses = e.d.map(function (x) { return e.u === "mcg" ? x / 1000 : x; });
    }
    var conc = total / e.w;
    var units = doses.map(function (d) { return r2(d / conc * 100); });
    var listed = String(e.listed).split(/[–-]/).map(function (s) { return parseFloat(s); });
    var mismatch = units.some(function (u, i) { return Math.abs(u - (isNaN(listed[i]) ? listed[0] : listed[i])) > 0.5; });
    return { mode: mode, total: total, doses: doses, units: units, mismatch: mismatch };
  }

  function doseText(e) {
    if (e.b) return e.b.map(function (x) { return x[2]; }).join(" / ");
    var u = e.u === "iu" ? " IU" : " " + e.u;
    return e.d.join("–") + u;
  }
  function vialText(e) {
    if (e.b) return e.b.map(function (x) { return x[1] + " mg"; }).join(" / ");
    if (e.iu) return fmtN(e.iu) + " IU";
    return fmtN(e.mg) + (e.premixed ? " mg/mL" : " mg");
  }

  var ROWS = LIBRARY.map(function (e, i) { var c = calc(e); return { e: e, i: i, c: c, hay: (e.n + " " + e.f + " " + e.c + (e.b ? " " + e.b.map(function (x) { return x[0]; }).join(" ") : "")).toLowerCase() }; });

  function rowHtml(r) {
    var e = r.e, c = r.c;
    var units = c.units.map(fmtU).join("–");
    var h = '<div class="lib-row">';
    h += '<div class="lib-top"><div class="lib-name">' + esc(e.n) + '<span class="lib-cat">' + esc(e.c) + (e.f ? " · " + esc(e.f) : "") + '</span></div>';
    h += '<div class="lib-units"><b>' + units + '</b><span>units</span></div></div>';
    h += '<div class="lib-grid">';
    h += '<div><span>Vial</span><b>' + esc(vialText(e)) + '</b></div>';
    h += '<div><span>' + (e.premixed ? "Solution" : "BAC water") + '</span><b>' + (e.premixed ? "Pre-mixed" : fmtN(e.w) + " mL") + '</b></div>';
    h += '<div><span>Dose</span><b>' + esc(doseText(e)) + '</b></div>';
    h += '</div>';
    if (e.b) {
      h += '<div class="lib-blend">Draw is for ' + esc(e.b[0][0]) + ' ' + esc(e.b[0][2]) + '. Same draw gives ' +
        e.b.slice(1).map(function (x) { return esc(x[0]) + " " + esc(x[2]); }).join(", ") + '.</div>';
    }
    h += '<div class="lib-sched">' + esc(e.t) + " · " + esc(e.fr) + " · " + esc(e.cy) + '</div>';
    if (c.mismatch) h += '<div class="lib-fix">Source sheet listed ' + esc(e.listed) + ' units; the math gives ' + units + ', so ' + units + ' is shown.</div>';
    if (e.note) h += '<div class="lib-note">' + esc(e.note) + '</div>';
    var loadNote = e.d && e.d.length > 1 ? '<span class="lib-loadnote">Loads the ' + esc(String(e.d[0]) + (e.u === "iu" ? " IU" : " " + e.u)) + ' dose</span>' : "";
    h += '<div class="lib-actions"><button type="button" class="lib-use" data-i="' + r.i + '" aria-label="Use ' + esc(e.n) + ' in the calculator">Use</button>' + loadNote + '</div>';
    h += '</div>';
    return h;
  }

  function draw() {
    var v = q.trim().toLowerCase();
    var hits = ROWS.filter(function (r) { return (cat === "All" || r.e.c === cat) && (!v || r.hay.indexOf(v) !== -1); });
    $("lib-count").textContent = hits.length + " of " + LIBRARY.length;
    var bio = cat === "Bioregulators" || (v && hits.some(function (r) { return r.e.c === "Bioregulators"; }));
    $("lib-bio").hidden = !bio;
    list.innerHTML = hits.length ? hits.map(rowHtml).join("") : '<div class="lib-empty">No matches.</div>';
  }

  // Category chips
  $("lib-cats").innerHTML = ["All"].concat(CATEGORIES).map(function (c) {
    return '<button type="button" class="lib-chip" data-c="' + esc(c) + '" aria-pressed="' + (c === "All" ? "true" : "false") + '">' + esc(c) + '</button>';
  }).join("");
  $("lib-cats").addEventListener("click", function (ev) {
    var b = ev.target.closest(".lib-chip");
    if (!b) return;
    cat = b.dataset.c;
    Array.prototype.forEach.call($("lib-cats").children, function (x) { x.setAttribute("aria-pressed", x === b ? "true" : "false"); });
    draw();
  });
  $("lib-q").addEventListener("input", function () { q = this.value; draw(); });

  list.addEventListener("click", function (ev) {
    var b = ev.target.closest(".lib-use");
    if (!b || !window.DoseCalc || !window.DoseCalc.loadLibrary) return;
    var r = ROWS[+b.dataset.i], e = r.e, c = r.c;
    // Vial size: the library lists BAC water, not vial capacity, so use a common vial that fits the water.
    var vialSize = e.premixed ? 20 : e.w <= 3 ? 3 : e.w <= 5 ? 5 : 10;
    window.DoseCalc.loadLibrary({ mode: c.mode, total: fmtN(c.total), vial: String(vialSize), dose: fmtN(c.doses[0]), water: fmtN(e.w) });
    var target = document.querySelector(".panel");
    if (target) target.scrollIntoView({ behavior: "auto", block: "start" });
  });

  var jump = $("lib-jump");
  if (jump) jump.addEventListener("click", function () { $("library").scrollIntoView({ behavior: "auto", block: "start" }); });

  draw();
  window.PeptideLibrary.rows = ROWS;
})();
