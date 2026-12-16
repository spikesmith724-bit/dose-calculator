(function () {
  "use strict";
  var GOLD = "#1F6BFF", GOLD_LT = "#5CA0FF", NICKEL = "#E8EAED", NICKEL_DK = "#9AA1AB", INK = "#0B0B0C";
  var $ = function (id) { return document.getElementById(id); };
  var reduce = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  function fmt(n) {
    if (!isFinite(n)) return "—";
    var r = Math.round(n * 1000) / 1000;
    return r.toLocaleString(undefined, { maximumFractionDigits: 3 });
  }
  function short(n) { return (Math.round(n * 100) / 100).toString(); }
  function num(s) { return s.trim() === "" ? NaN : parseFloat(s); }
  function dosesText(n) {
    if (!isFinite(n)) return "—";
    var whole = Math.floor(n + 1e-9);
    var left = n - whole;
    if (left < 0.001) return whole + " full doses";
    return whole + " full doses, plus a partial dose";
  }
  function esc(s) { return String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;"); }

  // Eased animation toward a target value (cubic ease-out), mirroring the Canvas.
  function Eased(ms, render) {
    this.v = 0; this.target = null; this.ms = ms; this.render = render; this.raf = 0;
  }
  Eased.prototype.set = function (target) {
    if (this.target === target) { this.render(this.v); return; }
    this.target = target;
    var self = this, from = this.v, startT = -1;
    cancelAnimationFrame(this.raf);
    if (reduce) { this.v = target; this.render(target); return; }
    var step = function (t) {
      if (startT < 0) startT = t;
      var p = Math.min((t - startT) / self.ms, 1);
      var e = 1 - Math.pow(1 - p, 3);
      self.v = from + (target - from) * e;
      self.render(self.v);
      if (p < 1) self.raf = requestAnimationFrame(step);
    };
    this.raf = requestAnimationFrame(step);
  };

  function wavePath(y) {
    var d = "M -60 " + y;
    for (var i = 0; i < 14; i++) d += i === 0 ? " q 15 -4 30 0" : " t 30 0";
    return d + " L 360 200 L -60 200 Z";
  }

  // ---------- Vial ----------
  $("vial").innerHTML =
    '<div class="fig"><svg viewBox="0 0 130 180" style="width:100%;max-width:130px" role="img" aria-label="Empty vial">' +
    '<defs>' +
    '<linearGradient id="vcap" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="' + NICKEL_DK + '"/><stop offset="0.35" stop-color="#E9EBEE"/><stop offset="1" stop-color="' + NICKEL_DK + '"/></linearGradient>' +
    '<linearGradient id="vliq" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="' + GOLD_LT + '"/><stop offset="1" stop-color="#0B3FCC"/></linearGradient>' +
    '<clipPath id="vbody"><rect x="16" y="38" width="80" height="130" rx="14"/></clipPath>' +
    '</defs>' +
    '<rect x="34" y="4" width="44" height="16" rx="3" fill="url(#vcap)"/>' +
    '<rect x="30" y="18" width="52" height="8" rx="2" fill="' + NICKEL_DK + '"/>' +
    '<rect x="36" y="26" width="40" height="14" fill="rgba(255,255,255,0.08)" stroke="' + NICKEL + '" stroke-opacity="0.6"/>' +
    '<rect x="16" y="38" width="80" height="130" rx="14" fill="rgba(255,255,255,0.05)"/>' +
    '<g clip-path="url(#vbody)">' +
    '<rect id="v-back" x="16" y="172" width="80" height="170" fill="url(#vliq)" opacity="0.92"/>' +
    '<path id="v-wave" d="' + wavePath(166) + '" fill="' + GOLD_LT + '" opacity="0.9" style="display:none">' +
    '<animateTransform attributeName="transform" type="translate" from="0 0" to="60 0" dur="3.2s" repeatCount="indefinite"/>' +
    '</path>' +
    '<rect id="v-front" x="16" y="173" width="80" height="170" fill="url(#vliq)" opacity="0.95" style="display:none"/>' +
    '</g>' +
    '<rect x="24" y="46" width="8" height="114" rx="4" fill="#FFFFFF" opacity="0.16"/>' +
    '<rect x="36" y="46" width="3" height="114" rx="1.5" fill="#FFFFFF" opacity="0.08"/>' +
    '<rect x="16" y="38" width="80" height="130" rx="14" fill="none" stroke="' + NICKEL + '" stroke-opacity="0.75" stroke-width="1.5"/>' +
    [0.25, 0.5, 0.75, 1].map(function (m, i) {
      return '<line x1="88" y1="' + (164 - m * 116) + '" x2="96" y2="' + (164 - m * 116) + '" stroke="' + NICKEL + '" stroke-width="1.2"/>' +
        '<text id="v-mark' + i + '" x="100" y="' + (167 - m * 116) + '" font-size="9" fill="' + NICKEL + '"></text>';
    }).join("") +
    '</svg><div class="cap" id="v-cap"></div></div>';

  var vialEase = new Eased(800, function (f) {
    var y = 164 - f * 116;
    $("v-back").setAttribute("y", y + 2);
    $("v-wave").setAttribute("d", wavePath(y));
    $("v-front").setAttribute("y", y + 3);
    var show = f > 0.002 ? "" : "none";
    $("v-wave").style.display = show;
    $("v-front").style.display = show;
  });

  function updateVial(fill, size) {
    var ok = isFinite(fill) && isFinite(size) && fill > 0 && size > 0;
    var target = ok ? Math.min(fill / size, 1) : 0;
    vialEase.set(target);
    var caption = !ok ? "" : fill > size
      ? fmt(fill) + " mL overflows a " + fmt(size) + " mL vial"
      : fmt(fill) + " mL of water in a " + fmt(size) + " mL vial";
    $("v-cap").textContent = caption;
    $("v-cap").style.display = caption ? "" : "none";
    $("vial").querySelector("svg").setAttribute("aria-label", caption || "Empty vial");
    [0.25, 0.5, 0.75, 1].forEach(function (m, i) {
      $("v-mark" + i).textContent = isFinite(size) && size > 0 ? short(size * m) : "";
    });
  }

  // ---------- Syringe ----------
  // Realistic U-100 insulin syringe scale. The user picks 100 (default), 50 or 30 units.
  var SX0 = 50, SX1 = 290, SW = SX1 - SX0;
  var SYR_TOP = 30, SYR_H = 36;
  $("syringe").innerHTML =
    '<div class="syr-head"><span class="syr-title">Syringe</span>' +
    '<div class="syr-seg" role="group" aria-label="Syringe size in units">' +
    '<button type="button" data-cap="100">100</button><button type="button" data-cap="50">50</button><button type="button" data-cap="30">30</button>' +
    '</div></div>' +
    '<div class="fig" style="align-items:stretch"><svg viewBox="0 -4 340 106" style="width:100%" role="img" aria-label="Empty syringe">' +
    '<defs>' +
    '<linearGradient id="sliq" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="' + GOLD_LT + '"/><stop offset="1" stop-color="#0B3FCC"/></linearGradient>' +
    '<linearGradient id="srod" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#F1F2F4"/><stop offset="1" stop-color="' + NICKEL_DK + '"/></linearGradient>' +
    '</defs>' +
    '<line x1="4" y1="48" x2="' + (SX0 - 12) + '" y2="48" stroke="' + NICKEL + '" stroke-width="2"/>' +
    '<rect x="' + (SX0 - 12) + '" y="41" width="12" height="14" rx="2" fill="' + NICKEL_DK + '"/>' +
    '<rect x="' + SX0 + '" y="' + SYR_TOP + '" width="' + SW + '" height="' + SYR_H + '" rx="5" fill="rgba(255,255,255,0.05)"/>' +
    '<rect id="s-liq" x="' + SX0 + '" y="' + (SYR_TOP + 2) + '" width="0" height="' + (SYR_H - 4) + '" fill="url(#sliq)"/>' +
    '<rect id="s-shine" x="' + SX0 + '" y="' + (SYR_TOP + 2) + '" width="0" height="5" fill="#FFFFFF" opacity="0.18"/>' +
    '<rect id="s-rod" x="' + SX0 + '" y="44" width="' + (322 - SX0) + '" height="8" fill="url(#srod)"/>' +
    '<rect id="s-plung" x="' + SX0 + '" y="' + (SYR_TOP + 2) + '" width="9" height="' + (SYR_H - 4) + '" rx="1.5" fill="#2B2D31" stroke="' + NICKEL_DK + '"/>' +
    '<g id="s-bticks"></g>' +
    '<rect x="' + SX0 + '" y="' + SYR_TOP + '" width="' + SW + '" height="' + SYR_H + '" rx="5" fill="none" stroke="' + NICKEL + '" stroke-opacity="0.8" stroke-width="1.5"/>' +
    '<rect x="' + (SX1 - 2) + '" y="24" width="6" height="48" rx="2" fill="' + NICKEL + '"/>' +
    '<rect x="322" y="26" width="8" height="44" rx="3" fill="url(#srod)"/>' +
    '<g id="s-ticks"></g>' +
    '<g id="s-marker" style="display:none">' +
    '<line id="s-mark-line" x1="0" y1="25" x2="0" y2="70" stroke="' + GOLD_LT + '" stroke-width="2"/>' +
    '<rect id="s-mark-bg" x="0" y="2" width="40" height="17" rx="5" fill="' + GOLD + '" stroke="' + GOLD_LT + '" stroke-width="1"/>' +
    '<text id="s-mark-txt" x="0" y="14.5" font-size="11" font-weight="700" text-anchor="middle" fill="#FFFFFF"></text>' +
    '<path id="s-mark-arrow" d="" fill="' + GOLD + '"/>' +
    '</g>' +
    '</svg><div class="cap" id="s-cap"></div>' +
    '<div class="syr-warn" id="s-warn" hidden></div></div>';

  var syrCap = 100;
  try { var sc = parseInt(localStorage.getItem("dose-calc-syringe") || "100", 10); if (sc === 30 || sc === 50 || sc === 100) syrCap = sc; } catch (e) {}

  var sCapDrawn = null;
  function drawTicks(cap) {
    if (cap === sCapDrawn) return;
    sCapDrawn = cap;
    // 100-unit: minor every 2, numbered every 10. 50-unit: minor every 1, numbered every 10. 30-unit: minor every 1, numbered every 5.
    var minor = cap === 100 ? 2 : 1, major = cap === 30 ? 5 : 10, out = "", inside = "";
    for (var u = 0; u <= cap + 1e-9; u += minor) {
      var x = SX0 + (u / cap) * SW, isMajor = Math.abs(u % major) < 1e-9;
      var len = isMajor ? 10 : (cap !== 30 && u % 5 < 1e-9) ? 7 : 4.5;
      out += '<line x1="' + x + '" y1="70" x2="' + x + '" y2="' + (70 + len) + '" stroke="' + NICKEL + '" stroke-width="' + (isMajor ? 1.3 : 0.8) + '"/>';
      if (isMajor && u > 0) out += '<text x="' + x + '" y="94" font-size="10" text-anchor="middle" fill="' + NICKEL + '">' + u + '</text>';
      // printed scale lines on the barrel itself, like a real syringe
      inside += '<line x1="' + x + '" y1="' + SYR_TOP + '" x2="' + x + '" y2="' + (SYR_TOP + (isMajor ? 9 : 5)) + '" stroke="#1A1B1E" stroke-opacity="0.55" stroke-width="0.9"/>';
    }
    $("s-ticks").innerHTML = out;
    $("s-bticks").innerHTML = inside;
  }
  var syrEase = new Eased(800, function (f) {
    var fx = SX0 + f * SW;
    var w = Math.max(fx - SX0, 0);
    $("s-liq").setAttribute("width", w);
    $("s-shine").setAttribute("width", w);
    $("s-rod").setAttribute("x", fx);
    $("s-rod").setAttribute("width", Math.max(322 - fx, 0));
    $("s-plung").setAttribute("x", fx);
  });
  var lastUnits = NaN;
  function updateSyringe(units) {
    lastUnits = units;
    var ok = isFinite(units) && units > 0;
    var cap = syrCap;
    var over = ok && units > cap + 1e-9;
    var shown = ok ? Math.min(units, cap) : 0;
    drawTicks(cap);
    syrEase.set(shown / cap);
    // dose marker
    var mk = $("s-marker");
    if (ok) {
      var x = SX0 + (shown / cap) * SW;
      var label = fmt(units);
      var bw = Math.max(22, label.length * 7 + 10);
      var bx = Math.min(Math.max(x - bw / 2, 1), 339 - bw);
      mk.style.display = "";
      $("s-mark-line").setAttribute("x1", x); $("s-mark-line").setAttribute("x2", x);
      $("s-mark-bg").setAttribute("x", bx); $("s-mark-bg").setAttribute("width", bw);
      $("s-mark-txt").setAttribute("x", bx + bw / 2); $("s-mark-txt").textContent = label;
      var ax = Math.min(Math.max(x, bx + 5), bx + bw - 5);
      $("s-mark-arrow").setAttribute("d", "M " + (ax - 4) + " 19 L " + (ax + 4) + " 19 L " + ax + " 24 Z");
    } else {
      mk.style.display = "none";
    }
    var caption = !ok ? "" : fmt(units) + " units on a " + cap + "-unit (" + cap / 100 + " mL) U-100 syringe";
    $("s-cap").textContent = caption;
    $("s-cap").style.display = caption ? "" : "none";
    $("syringe").querySelector("svg").setAttribute("aria-label", caption || "Empty syringe");
    var warn = "";
    if (over) warn = fmt(units) + " units is more than a " + cap + "-unit syringe holds" + (cap < 100 && units <= 100 ? ". Switch to a bigger syringe." : ".");
    $("s-warn").textContent = warn;
    $("s-warn").hidden = warn === "";
    document.querySelectorAll(".syr-seg button").forEach(function (b) { b.setAttribute("aria-pressed", parseInt(b.dataset.cap, 10) === cap ? "true" : "false"); });
  }
  document.querySelectorAll(".syr-seg button").forEach(function (b) {
    b.addEventListener("click", function () {
      syrCap = parseInt(b.dataset.cap, 10);
      try { localStorage.setItem("dose-calc-syringe", String(syrCap)); } catch (e) {}
      updateSyringe(lastUnits);
    });
  });

  // ---------- State ----------
  var state = { mode: "mg", total: "", mgVial: "", mgDose: "", mgLiquid: "", iuTotal: "", iuMl: "", iuVial: "", iuDose: "" };
  var KEYS = ["mode", "total", "mgVial", "mgDose", "mgLiquid", "iuTotal", "iuMl", "iuVial", "iuDose"];
  try {
    var saved = JSON.parse(localStorage.getItem("dose-calc") || "null");
    if (saved) KEYS.forEach(function (k) { if (typeof saved[k] === "string") state[k] = saved[k]; });
    if (state.mode !== "iu") state.mode = "mg";
  } catch (e) {}
  function save() { try { localStorage.setItem("dose-calc", JSON.stringify(state)); } catch (e) {} }

  ["total", "mgVial", "mgDose", "mgLiquid", "iuTotal", "iuMl", "iuVial", "iuDose"].forEach(function (k) {
    $(k).value = state[k];
    $(k).addEventListener("input", function () { state[k] = $(k).value; save(); render(); });
  });

  function setMode(m) {
    state.mode = m; save();
    document.querySelectorAll(".seg button").forEach(function (b) { b.setAttribute("aria-selected", b.dataset.mode === m ? "true" : "false"); });
    $("mg-fields").hidden = m !== "mg";
    $("iu-fields").hidden = m !== "iu";
    $("math-mg").hidden = m !== "mg";
    $("math-iu").hidden = m !== "iu";
    render();
  }
  document.querySelectorAll(".seg button").forEach(function (b) { b.addEventListener("click", function () { setMode(b.dataset.mode); }); });
  $("reset").addEventListener("click", function () {
    KEYS.forEach(function (k) { if (k !== "mode") { state[k] = ""; $(k).value = ""; } });
    save(); render();
  });

  function readoutsHtml(rs) {
    return rs.map(function (r) {
      return '<div class="ro"><div class="l">' + esc(r.label) + '</div><div class="v"><span class="n">' + esc(r.value) + '</span>' +
        (r.unit !== "" ? '<span class="u">' + esc(r.unit) + '</span>' : "") + '</div><div class="s">' + esc(r.sub) + '</div></div>';
    }).join("");
  }

  // Shared mixing logic for both modes (mg and IU): total on label, vial size, dose, optional liquid.
  function mixCalc(totalS, vialS, doseS, liqS, unit) {
    var t = num(totalS), mv = num(vialS), md = num(doseS), ml = num(liqS);
    var ready = !isNaN(t) && !isNaN(mv) && t > 0 && mv > 0;
    var hasDose = !isNaN(md) && md > 0;
    var options = [];
    if (ready) {
      var step = mv <= 5 ? 0.5 : 1;
      for (var v = step; v <= mv + 1e-9; v += step) options.push(Math.round(v * 100) / 100);
      if (options.length === 0 || Math.abs(options[options.length - 1] - mv) > 1e-9) options.push(mv);
    }
    var rec = -1;
    if (ready && hasDose) {
      rec = options.findIndex(function (o) { return (md / (t / o)) * 100 >= 5 - 1e-9; });
      if (rec < 0) rec = options.length - 1;
    }
    var customOk = !isNaN(ml) && ml > 0;
    var useLiquid = customOk ? ml : rec >= 0 ? options[rec] : NaN;
    var useConc = ready ? t / useLiquid : NaN;
    var tooBig = ready && customOk && ml > mv + 1e-9;
    var doseVol = hasDose ? md / useConc : NaN;
    var doses = ready && hasDose ? t / md : NaN;
    var doseOver = ready && hasDose && md > t;
    var hard = ready && hasDose && isFinite(doseVol) && doseVol * 100 < 5 - 1e-9;
    var showMix = ready && isFinite(useLiquid) && !tooBig;

    var warnings = [];
    if (tooBig) warnings.push(fmt(ml) + " mL of water won't fit in a " + fmt(mv) + " mL vial. The most it holds is " + fmt(mv) + " mL, which makes " + fmt(t / mv) + " " + unit + "/mL.");
    if (doseOver) warnings.push("The dose is more than the whole vial holds.");
    if (showMix && hard) warnings.push("Each dose is under 5 units, which is hard to measure on a syringe. " + (customOk ? "Adding more water makes each dose bigger." : "Even a full vial can't make it bigger."));
    var dv = showMix && hasDose;
    var readouts = [
      { label: "Water to add", value: showMix ? fmt(useLiquid) : "—", unit: "mL", sub: showMix ? fmt(useConc) + " " + unit + "/mL" : "" },
      { label: "Each dose", value: dv ? fmt(doseVol * 100) : "—", unit: "units", sub: dv ? fmt(doseVol) + " mL, U-100 syringe" : "" },
      { label: "Doses in vial", value: dv ? fmt(doses) : "—", unit: "", sub: dv ? dosesText(doses) : "" }
    ];
    return { unit: unit, warnings: warnings, readouts: readouts, fillMl: showMix ? useLiquid : NaN, sizeMl: mv,
      units: dv ? doseVol * 100 : NaN, live: showMix, tag: !showMix ? "Standby" : customOk ? "Your mix" : "Suggested mix",
      doseNote: "", ready: ready, hasDose: hasDose, options: options, rec: rec, customOk: customOk, ml: ml, t: t, mv: mv, md: md };
  }

  function compute() {
    var c = state.mode === "mg"
      ? mixCalc(state.total, state.mgVial, state.mgDose, state.mgLiquid, "mg")
      : mixCalc(state.iuTotal, state.iuVial, state.iuDose, state.iuMl, "IU");
    c.mode = state.mode;
    c.mgReady = c.ready;
    return c;
  }

  function renderChips(c) {
    var show = c.ready;
    $("mixes").hidden = !show;
    if (!show) return;
    var u = c.unit;
    $("mixes-note").textContent = "A " + fmt(c.mv) + " mL vial holds up to " + fmt(c.mv) + " mL of water, so the weakest you can mix " + fmt(c.t) + " " + u + " is " + fmt(c.t / c.mv) + " " + u + "/mL.";
    $("chips").innerHTML = c.options.map(function (v, i) {
      var cc = c.t / v, dvol = c.md / cc;
      var active = c.customOk ? Math.abs(c.ml - v) < 1e-9 : i === c.rec;
      var isRec = i === c.rec;
      return '<button type="button" class="chip' + (active ? " active" : "") + (isRec ? " rec" : "") + '" aria-pressed="' + (active ? "true" : "false") + '" data-v="' + v + '">' +
        '<span class="s1">' + (isRec ? "Suggested" : "") + '</span>' +
        '<span class="s2">' + fmt(v) + ' mL</span>' +
        '<span class="s3">' + fmt(cc) + ' ' + u + '/mL</span>' +
        (c.hasDose ? '<span class="s3">' + fmt(dvol) + ' mL, ' + fmt(dvol * 100) + ' units</span>' : "") +
        '</button>';
    }).join("");
  }
  $("chips").addEventListener("click", function (ev) {
    var b = ev.target.closest(".chip");
    if (!b) return;
    var key = state.mode === "mg" ? "mgLiquid" : "iuMl";
    var v = parseFloat(b.dataset.v), ml = num(state[key]);
    var customOk = !isNaN(ml) && ml > 0;
    state[key] = customOk && Math.abs(ml - v) < 1e-9 ? "" : String(v);
    $(key).value = state[key];
    save(); render();
  });

  // Shrink a big result number (and its unit) so number + unit stay on one line.
  function fitReadouts() {
    document.querySelectorAll("#readouts .ro .v").forEach(function (v) {
      var n = v.querySelector(".n"), u = v.querySelector(".u");
      n.style.fontSize = "";
      var base = parseFloat(getComputedStyle(n).fontSize);
      var avail = v.clientWidth;
      if (!avail) return;
      var need = function () { return n.getBoundingClientRect().width + (u ? u.getBoundingClientRect().width + 4 : 0); };
      var size = base, guard = 0;
      while (need() > avail - 0.5 && size > 12 && guard++ < 40) {
        size = Math.max(12, size * Math.min(0.95, (avail - 0.5) / need()));
        n.style.fontSize = size + "px";
      }
    });
  }
  var fitTimer = 0;
  window.addEventListener("resize", function () { clearTimeout(fitTimer); fitTimer = setTimeout(fitReadouts, 80); });
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(function () { fitReadouts(); });

  function render() {
    var c = compute();
    $("warnings").hidden = c.warnings.length === 0;
    $("warnings").innerHTML = c.warnings.map(function (w) { return '<div class="warn">' + esc(w) + '</div>'; }).join("");
    $("dot").className = "dot" + (c.live ? " live" : "");
    $("tag").textContent = c.tag;
    $("mode-label").textContent = c.mode === "mg" ? "mg mode" : "IU mode";
    $("readouts").innerHTML = readoutsHtml(c.readouts);
    fitReadouts();
    updateVial(c.fillMl, c.sizeMl);
    updateSyringe(c.units);
    $("dose-note").hidden = c.doseNote === "";
    $("dose-note").textContent = c.doseNote;
    renderChips(c);
  }

  // Load a Peptide Library row: mode, vial amount, vial size, dose (mg or IU) and water.
  function loadLibrary(p) {
    var m = p.mode === "iu" ? "iu" : "mg";
    if (m === "iu") { state.iuTotal = p.total; state.iuVial = p.vial; state.iuDose = p.dose; state.iuMl = p.water; }
    else { state.total = p.total; state.mgVial = p.vial; state.mgDose = p.dose; state.mgLiquid = p.water; }
    ["total", "mgVial", "mgDose", "mgLiquid", "iuTotal", "iuMl", "iuVial", "iuDose"].forEach(function (k) { $(k).value = state[k]; });
    setMode(m);
  }

  window.DoseCalc = { compute: compute, state: state, loadLibrary: loadLibrary };
  setMode(state.mode);

  if ("serviceWorker" in navigator) {
    window.addEventListener("load", function () { navigator.serviceWorker.register("sw.js").catch(function () {}); });
  }
})();
