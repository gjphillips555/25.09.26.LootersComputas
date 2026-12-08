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
    function markerApi() {
      var api = window.__pindrop;
      if (!api || !api.markers) return null;
      return api.markers()[pid] || null;
    }
    function onMove(ev) {
      if (!dragging) return;
      moved = true;
      var pt = ev.touches && ev.touches[0]
        ? [ev.touches[0].clientX, ev.touches[0].clientY]
        : [ev.clientX, ev.clientY];
      var rect = map.getCanvas().getBoundingClientRect();
      var ll = map.unproject([pt[0] - rect.left, pt[1] - rect.top]);
      el._dragLngLat = { lng: ll.lng, lat: ll.lat };
      // Let MapLibre own the transform so zoom/pan keep the pin on its coordinate.
      var m = markerApi();
      if (m && m.setLngLat) m.setLngLat([ll.lng, ll.lat]);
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
        var m = markerApi();
        if (m && m.setLngLat) m.setLngLat([el._dragLngLat.lng, el._dragLngLat.lat]);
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

/* Territory sharing, saved territories and settings drawer. */
(function(){
"use strict";if(window.__pindropTerritories7)return;window.__pindropTerritories7=true;
var KEY="pindrop.territories.v1",map,api,selected=null,pending=null;
function $(id){return document.getElementById(id)}
function read(){try{return JSON.parse(localStorage.getItem(KEY)||"[]")}catch(e){return[]}}
function write(a){try{localStorage.setItem(KEY,JSON.stringify(a))}catch(e){alert("Device storage is full; territory was not saved.")}}
function bounds(b){return{w:b.getWest(),s:b.getSouth(),e:b.getEast(),n:b.getNorth()}}
function toBounds(b){return new maplibregl.LngLatBounds([b.w,b.s],[b.e,b.n])}
function pinsIn(b){return api.pins().filter(function(p){return p.lng>=b.w&&p.lng<=b.e&&p.lat>=b.s&&p.lat<=b.n}).map(function(p){return Object.assign({},p)})}
function encode(o){var a=new TextEncoder().encode(JSON.stringify(o)),s="";for(var i=0;i<a.length;i++)s+=String.fromCharCode(a[i]);return btoa(s).replace(/\+/g,"-").replace(/\//g,"_").replace(/=+$/,"")}
function decode(s){s=s.replace(/-/g,"+").replace(/_/g,"/");while(s.length%4)s+="=";var x=atob(s),a=new Uint8Array(x.length);for(var i=0;i<x.length;i++)a[i]=x.charCodeAt(i);return JSON.parse(new TextDecoder().decode(a))}
function toast(s){var t=$("toast");t.textContent=s;t.hidden=false;setTimeout(function(){t.hidden=true},2600)}
function info(){var n=selected?pinsIn(selected).length:0;$("territorySelectionInfo").textContent=selected?"Selected area · "+n+" pin"+(n===1?"":"s")+" inside":"No area selected. Current map view will be used."}
function item(name,b,p){return{id:Date.now().toString(36)+Math.random().toString(36).slice(2,7),name:name,bounds:b,pins:p,savedAt:Date.now()}}
function share(x){var url=location.origin+location.pathname+"#territory="+encode({v:1,name:x.name,bounds:x.bounds,pins:x.pins}),title="PinDrop territory: "+x.name;
if(navigator.share)navigator.share({title:title,text:x.pins.length+" pins and exact map area",url:url}).catch(function(){});
else if(navigator.clipboard)navigator.clipboard.writeText(url).then(function(){toast("Share link copied")},function(){prompt("Copy this link",url)});else prompt("Copy this link",url)}
function render(){var ul=$("savedTerritoryList"),a=read().sort(function(x,y){return y.savedAt-x.savedAt});ul.innerHTML="";
if(!a.length){var e=document.createElement("li");e.className="empty";e.textContent="No saved territories yet.";ul.appendChild(e);return}
a.forEach(function(x){var li=document.createElement("li"),open=document.createElement("button"),actions=document.createElement("div"),sh=document.createElement("button"),del=document.createElement("button"),small=document.createElement("small");
open.className="pd-territory-open";open.textContent="▣ "+x.name;small.textContent=(x.pins||[]).length+" pins · "+new Date(x.savedAt).toLocaleDateString("en-NZ");open.appendChild(small);
open.onclick=function(){selected=x.bounds;$("territoryName").value=x.name;info();api.importPins(x.pins||[]);map.fitBounds(toBounds(x.bounds),{padding:65,maxZoom:16});close()};
sh.className="pd-territory-action";sh.textContent="Share";sh.onclick=function(){share(x)};
del.className="pd-territory-action danger";del.textContent="Delete";del.onclick=function(){if(confirm('Delete "'+x.name+'"?')){write(read().filter(function(y){return y.id!==x.id}));render()}};
actions.className="pd-territory-actions";actions.appendChild(sh);actions.appendChild(del);li.appendChild(open);li.appendChild(actions);ul.appendChild(li)})}
function open(){ $("territoryPanel").hidden=false;document.body.classList.add("pd-modal-open");render()}
function close(){ $("territoryPanel").hidden=true;document.body.classList.remove("pd-modal-open")}
function save(){var name=$("territoryName").value.trim();if(!name){$("territoryName").focus();toast("Name this territory first");return}var b=selected||bounds(map.getBounds()),x=item(name,b,pinsIn(b));var a=read();a.push(x);write(a);render();toast("Saved "+name+" with "+x.pins.length+" pins")}
function shareCurrent(){var name=$("territoryName").value.trim()||"Shared territory",b=selected||bounds(map.getBounds());share(item(name,b,pinsIn(b)))}
function select(){close();selected=null;info();var el=$("map"),canvas=el.querySelector("canvas"),overlay=$("territorySelectBox");if(!canvas){toast("Map is loading");return}toast("Drag across the map to select an area");map.dragPan.disable();var start=null;
function pt(e){var r=el.getBoundingClientRect();return{x:e.clientX-r.left,y:e.clientY-r.top}}
function down(e){if(e.button!==0)return;start=pt(e);overlay.hidden=false;overlay.style.left=(start.x+el.offsetLeft)+"px";overlay.style.top=(start.y+el.offsetTop)+"px";overlay.style.width="0";overlay.style.height="0";e.preventDefault()}
function move(e){if(!start)return;var p=pt(e);overlay.style.left=(Math.min(start.x,p.x)+el.offsetLeft)+"px";overlay.style.top=(Math.min(start.y,p.y)+el.offsetTop)+"px";overlay.style.width=Math.abs(p.x-start.x)+"px";overlay.style.height=Math.abs(p.y-start.y)+"px"}
function up(e){if(!start)return;var p=pt(e),a=map.unproject([start.x,start.y]),b=map.unproject([p.x,p.y]);if(Math.abs(p.x-start.x)>12&&Math.abs(p.y-start.y)>12){selected={w:Math.min(a.lng,b.lng),e:Math.max(a.lng,b.lng),s:Math.min(a.lat,b.lat),n:Math.max(a.lat,b.lat)};open();info();toast("Area selected")}else toast("Drag a larger rectangle");start=null;overlay.hidden=true;map.dragPan.enable();canvas.removeEventListener("pointerdown",down);window.removeEventListener("pointermove",move);window.removeEventListener("pointerup",up)}
canvas.addEventListener("pointerdown",down);window.addEventListener("pointermove",move);window.addEventListener("pointerup",up)}
function receive(){var m=/#territory=([A-Za-z0-9_-]+)/.exec(location.hash);if(!m)return;try{pending=decode(m[1]);if(pending.v!==1||!pending.bounds||!Array.isArray(pending.pins))throw 0;$("territoryImportTitle").textContent=pending.name||"Territory shared with you";$("territoryImportText").textContent="Includes the exact map area and "+pending.pins.length+" pins. Import the pins and view the shared area?";$("territoryImport").hidden=false;document.body.classList.add("pd-modal-open")}catch(e){toast("Territory link could not be read")}history.replaceState(null,"",location.pathname+location.search)}
function bind(){api=window.__pindrop;map=api.map;$("btnStartMenu").addEventListener("click",open);$("btnTerritoryClose").onclick=close;$("btnSelectTerritory").onclick=select;$("btnSaveTerritory").onclick=save;$("btnShareTerritory").onclick=shareCurrent;
$("menuLocate").onclick=function(){$("btnLocate").click();close()};$("menuOffline").onclick=function(){$("btnOffline").click();close()};$("menuDark").onclick=function(){$("btnDark").click()};$("menuLabels").onclick=function(){$("btnLabels").click()};$("menuPins").onclick=function(){$("btnList").click();close()};$("menuFit").onclick=function(){$("btnFitAll").click();close()};
document.querySelectorAll("[data-menu-tab]").forEach(function(b){b.onclick=function(){var t=b.dataset.menuTab;$("territoryTab").hidden=t!=="territories";$("settingsTab").hidden=t!=="settings";document.querySelectorAll("[data-menu-tab]").forEach(function(x){x.classList.toggle("is-active",x===b)})}});
$("btnTerritoryImport").onclick=function(){if(!pending)return;api.importPins(pending.pins);map.fitBounds(toBounds(pending.bounds),{padding:65,maxZoom:16});$("territoryImport").hidden=true;document.body.classList.remove("pd-modal-open");pending=null;toast("Territory imported")};
$("btnTerritoryIgnore").onclick=function(){pending=null;$("territoryImport").hidden=true;document.body.classList.remove("pd-modal-open")};render();receive()}
var n=0,t=setInterval(function(){if(window.__pindrop&&window.__pindrop.map){clearInterval(t);bind()}else if(++n>150)clearInterval(t)},100);
})();