/* PinDrop improve v4 — layout modals, drag pins, filters */
(function () {
  "use strict";
  if (window.__pindropImprove4) return;
  window.__pindropImprove4 = true;

  var STYLE_LIGHT = "https://tiles.openfreemap.org/styles/liberty";
  var STYLE_DARK = "https://tiles.openfreemap.org/styles/dark";
  var QUICK_TYPES = [
    { id: "place", emoji: "📍", label: "Place", color: "#e3121b" },
    { id: "tool", emoji: "🔧", label: "Tool", color: "#ff8a00" },
    { id: "vehicle", emoji: "🚗", label: "Vehicle", color: "#1f9fd6" },
    { id: "hazard", emoji: "⚠️", label: "Hazard", color: "#ffd400" },
    { id: "meet", emoji: "⭐", label: "Meet / favourite", color: "#1aa34a" }
  ];
  var LS_PINS = "pindrop.pins.v1";

  function $(id) { return document.getElementById(id); }
  function loadPins() {
    try {
      var p = JSON.parse(localStorage.getItem(LS_PINS) || "[]");
      return Array.isArray(p) ? p : [];
    } catch (e) { return []; }
  }
  function savePins(pins) {
    try { localStorage.setItem(LS_PINS, JSON.stringify(pins)); } catch (e) {}
    var c = $("pinCount");
    if (c) { c.textContent = String(pins.length); c.toggleAttribute("data-zero", !pins.length); }
  }

  function syncModalClass() {
    var ids = ["welcome", "installCard", "offlineDlg", "importDlg", "editor", "list"];
    var open = ids.some(function (id) {
      var el = $(id);
      return el && !el.hidden;
    });
    document.body.classList.toggle("pd-modal-open", open);
  }

  function whenReady(fn) {
    if (window.__pindrop && window.__pindrop.map) return fn();
    var n = 0;
    var t = setInterval(function () {
      n++;
      if (window.__pindrop && window.__pindrop.map) { clearInterval(t); fn(); }
      else if (n > 120) clearInterval(t);
    }, 80);
  }

  var map;

  function enableDragOnMarker(el) {
    if (el.dataset.dragBound) return;
    el.dataset.dragBound = "1";
    el.style.cursor = "grab";

    if (!el.querySelector(".pin-body")) {
      var bub = el.querySelector(".bub");
      var tip = el.querySelector(".tip");
      var dot = el.querySelector(".dot");
      if (bub || tip) {
        var body = document.createElement("div");
        body.className = "pin-body";
        if (bub) body.appendChild(bub);
        if (tip) body.appendChild(tip);
        if (dot) body.appendChild(dot);
        el.appendChild(body);
      }
    }

    var dragging = false;
    var moved = false;
    var pid = null;

    function onDown(ev) {
      if (ev.button != null && ev.button !== 0) return;
      pid = el.dataset.id;
      if (!pid) return;
      dragging = true;
      moved = false;
      el.classList.add("dragging", "show");
      el.style.cursor = "grabbing";
      try { map.dragPan.disable(); } catch (e) {}
      ev.preventDefault();
      ev.stopPropagation();
    }
    function onMove(ev) {
      if (!dragging) return;
      moved = true;
      var pt = ev.touches && ev.touches[0]
        ? [ev.touches[0].clientX, ev.touches[0].clientY]
        : [ev.clientX, ev.clientY];
      var rect = map.getCanvas().getBoundingClientRect();
      var ll = map.unproject([pt[0] - rect.left, pt[1] - rect.top]);
      var pixel = map.project(ll);
      var root = (el.closest && el.closest(".maplibregl-marker")) || el;
      var h = el.offsetHeight || 56;
      var w = el.offsetWidth || 44;
      if (root && root.style) {
        root.style.transform = "translate(" + (pixel.x - w / 2) + "px, " + (pixel.y - h) + "px)";
      }
      el._dragLngLat = { lng: ll.lng, lat: ll.lat };
      ev.preventDefault();
    }
    function onUp() {
      if (!dragging) return;
      dragging = false;
      el.classList.remove("dragging");
      el.style.cursor = "grab";
      try { map.dragPan.enable(); } catch (e) {}
      if (moved && el._dragLngLat && pid) {
        var pins = loadPins();
        for (var i = 0; i < pins.length; i++) {
          if (pins[i].id === pid) {
            pins[i].lat = +el._dragLngLat.lat.toFixed(6);
            pins[i].lng = +el._dragLngLat.lng.toFixed(6);
            pins[i].updated = Date.now();
            break;
          }
        }
        savePins(pins);
        try {
          var core = window.__pindrop.pins();
          if (Array.isArray(core)) {
            for (var j = 0; j < core.length; j++) {
              if (core[j].id === pid) {
                core[j].lat = +el._dragLngLat.lat.toFixed(6);
                core[j].lng = +el._dragLngLat.lng.toFixed(6);
                core[j].updated = Date.now();
                break;
              }
            }
          }
        } catch (e) {}
        var toast = $("toast");
        if (toast) {
          toast.textContent = "Pin moved";
          toast.hidden = false;
          setTimeout(function () { toast.hidden = true; }, 2000);
        }
        el.dataset.skipClick = "1";
        setTimeout(function () { delete el.dataset.skipClick; }, 300);
      }
    }

    el.addEventListener("mousedown", onDown);
    el.addEventListener("touchstart", onDown, { passive: false });
    window.addEventListener("mousemove", onMove);
    window.addEventListener("touchmove", onMove, { passive: false });
    window.addEventListener("mouseup", onUp);
    window.addEventListener("touchend", onUp);
    el.addEventListener("click", function (ev) {
      if (el.dataset.skipClick) { ev.stopPropagation(); ev.preventDefault(); }
    }, true);
  }

  function bindAll() {
    document.querySelectorAll(".pd-marker").forEach(enableDragOnMarker);
  }

  function watchModals() {
    ["welcome", "installCard", "offlineDlg", "importDlg", "editor", "list"].forEach(function (id) {
      var el = $(id);
      if (!el) return;
      new MutationObserver(syncModalClass).observe(el, { attributes: true, attributeFilter: ["hidden"] });
    });
    var bw = $("btnWelcome");
    if (bw) bw.addEventListener("click", function () { setTimeout(syncModalClass, 50); });
    syncModalClass();
  }

  whenReady(function () {
    map = window.__pindrop.map;
    var prefs = {};
    try { prefs = JSON.parse(localStorage.getItem("pindrop.prefs.v1") || "{}") || {}; } catch (e) {}

    bindAll();
    watchModals();
    var startMenu = $("welcome");
    var startButton = $("btnStartMenu");
    if (startButton && startMenu) startButton.addEventListener("click", function () { startMenu.hidden = false; syncModalClass(); });
    var startDrop = $("btnStartDrop");
    if (startDrop) startDrop.addEventListener("click", function () { startMenu.hidden = true; syncModalClass(); var b = $("btnDrop"); if (b) b.click(); });
    var startLocate = $("btnStartLocate");
    if (startLocate) startLocate.addEventListener("click", function () { startMenu.hidden = true; syncModalClass(); var b = $("btnLocate"); if (b) b.click(); });
    var startPins = $("btnStartPins");
    if (startPins) startPins.addEventListener("click", function () { startMenu.hidden = true; var b = $("btnList"); if (b) b.click(); syncModalClass(); });
    var startOffline = $("btnStartOffline");
    if (startOffline) startOffline.addEventListener("click", function () { startMenu.hidden = true; var b = $("btnOffline"); if (b) b.click(); syncModalClass(); });

    var mapEl = document.getElementById("map");
    if (mapEl) {
      new MutationObserver(function () { bindAll(); }).observe(mapEl, { childList: true, subtree: true });
    }

    var btnDark = $("btnDark");
    if (btnDark) {
      if (prefs.darkMap) {
        btnDark.setAttribute("aria-pressed", "true");
        if (mapEl) mapEl.classList.add("pd-dark");
        try { map.setStyle(STYLE_DARK); } catch (e) {}
      }
      btnDark.addEventListener("click", function () {
        prefs.darkMap = !prefs.darkMap;
        try { localStorage.setItem("pindrop.prefs.v1", JSON.stringify(prefs)); } catch (e) {}
        try { map.setStyle(prefs.darkMap ? STYLE_DARK : STYLE_LIGHT); } catch (e) {}
        if (mapEl) mapEl.classList.toggle("pd-dark", !!prefs.darkMap);
        btnDark.setAttribute("aria-pressed", String(!!prefs.darkMap));
      });
    }

    var g = $("quickTypes");
    if (g && !g.dataset.ready) {
      g.dataset.ready = "1";
      QUICK_TYPES.forEach(function (t) {
        var b = document.createElement("button");
        b.type = "button";
        b.innerHTML = "<span>" + t.emoji + "</span> " + t.label;
        b.addEventListener("click", function () {
          var label = $("fLabel");
          if (label && (!label.value || QUICK_TYPES.some(function (x) { return x.label === label.value; }))) {
            label.value = t.label;
            label.dispatchEvent(new Event("input", { bubbles: true }));
          }
          var grid = $("emojiGrid");
          if (grid) Array.prototype.forEach.call(grid.querySelectorAll("button"), function (btn) {
            if (btn.textContent === t.emoji) btn.click();
          });
          var row = $("colorRow");
          if (row) Array.prototype.forEach.call(row.querySelectorAll("button"), function (btn) {
            if ((btn.dataset.color || "").toLowerCase() === t.color.toLowerCase()) btn.click();
          });
          Array.prototype.forEach.call(g.querySelectorAll("button"), function (btn) {
            btn.setAttribute("aria-selected", btn === b ? "true" : "false");
          });
        });
        g.appendChild(b);
      });
    }
    var iconGrid = $("emojiGrid");
    if (iconGrid) {
      var allowedIcons = QUICK_TYPES.map(function (t) { return t.emoji; });
      Array.prototype.forEach.call(iconGrid.querySelectorAll("button"), function (button) {
        button.hidden = allowedIcons.indexOf((button.textContent || "").trim()) < 0;
      });
    }

    var listFilter = "active";
    function applyListFilters() {
      var ul = $("pinList");
      if (!ul) return;
      var q = (($("listSearch") || {}).value || "").toLowerCase();
      ul.querySelectorAll("li:not(.empty)").forEach(function (li) {
        var done = li.classList.contains("done");
        var text = (li.textContent || "").toLowerCase();
        var show = true;
        if (listFilter === "active" && done) show = false;
        if (listFilter === "collected" && !done) show = false;
        if (q && text.indexOf(q) < 0) show = false;
        li.style.display = show ? "" : "none";
      });
      document.querySelectorAll(".pd-filter").forEach(function (btn) {
        var on = btn.getAttribute("data-filter") === listFilter;
        btn.classList.toggle("is-on", on);
        btn.setAttribute("aria-pressed", String(on));
      });
    }
    document.querySelectorAll(".pd-filter").forEach(function (btn) {
      btn.addEventListener("click", function () {
        listFilter = btn.getAttribute("data-filter") || "active";
        applyListFilters();
      });
    });
    var listEl = $("list");
    if (listEl) {
      new MutationObserver(function () {
        if (!listEl.hidden) setTimeout(applyListFilters, 40);
      }).observe(listEl, { attributes: true, attributeFilter: ["hidden"] });
    }
  });
})();
