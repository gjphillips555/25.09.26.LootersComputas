(function () {
  if (window.__siftahHubNav) return;
  window.__siftahHubNav = true;

  var LINKS = [
    ["/siftahsolutions", "Home"],
    ["/arcade", "Arcade"],
    ["/siftahsolutions/messenger/", "Messenger"],
    ["/pindrop/", "PinDrop"],
    ["/siftah-downloads", "Downloads"],
    ["/browser", "Sifta Browser"],
    ["/", "Choose destination"]
  ];

  var AUTO = [
    ["/plates/index.html", "Plate Maker"],
    ["/labelmaker/", "Label Maker"],
    ["/auto", "Auto"],
    ["/auto/rego", "Rego"],
    ["/auto/vin", "VIN"],
    ["/auto/parts", "Parts"],
    ["/auto/sell", "Sell"],
    ["/auto/yard", "Yard"]
  ];

  var css =
    "#ss-hubbar{position:sticky;top:0;z-index:100000;display:flex;align-items:center;justify-content:space-between;gap:12px;min-height:56px;padding:8px 12px;background:#111014;border-bottom:1px solid rgba(255,255,255,.15);font:700 15px/1.2 system-ui,-apple-system,Segoe UI,sans-serif;color:#fff}" +
    "#ss-hubbar button{display:inline-flex;align-items:center;gap:8px;border:1px solid rgba(255,255,255,.3);background:#e3121b;color:#fff;border-radius:12px;padding:10px 14px;font:inherit;cursor:pointer}" +
    "#ss-hubbar a.ss-home{color:rgba(255,255,255,.85);text-decoration:none;font-size:13px}" +
    "#ss-hubscrim{position:fixed;inset:0;z-index:100001;background:rgba(0,0,0,.6);border:0;padding:0}" +
    "#ss-hubdrawer{position:fixed;z-index:100002;left:12px;top:12px;width:min(22rem,calc(100vw - 24px));max-height:calc(100dvh - 24px);overflow:auto;background:#19191e;color:#fff;border:1px solid rgba(255,255,255,.25);border-radius:16px;padding:14px;box-shadow:0 24px 60px rgba(0,0,0,.5);font:700 15px system-ui,sans-serif}" +
    "#ss-hubdrawer .ss-row{display:flex;align-items:center;justify-content:space-between;margin-bottom:10px}" +
    "#ss-hubdrawer a{display:block;margin:0 0 10px;padding:14px;border-radius:12px;background:#102b65;color:#fff;text-decoration:none}" +
    "#ss-hubdrawer a.ss-hot{background:#e3121b}" +
    "#ss-hubdrawer details{margin:0 0 10px;border:1px solid rgba(255,255,255,.2);border-radius:12px;background:#0e1a38}" +
    "#ss-hubdrawer summary{cursor:pointer;padding:14px;font-weight:900;list-style:none}" +
    "#ss-hubdrawer summary::-webkit-details-marker{display:none}" +
    "#ss-hubdrawer details a{margin:0 10px 10px;background:#102b65}" +
    "#ss-hubdrawer button.ss-x{background:transparent;border:0;color:#fff;font-size:20px;cursor:pointer}";

  function here(href) {
    var path = location.pathname.replace(/index\.html$/, "").replace(/\/$/, "") || "/";
    var h = href.replace(/index\.html$/, "").replace(/\/$/, "") || "/";
    return path === h || (h !== "/" && path.indexOf(h + "/") === 0);
  }

  function link(item, hot) {
    var a = document.createElement("a");
    a.href = item[0];
    a.textContent = item[1];
    if (hot) a.className = "ss-hot";
    if (here(item[0])) a.setAttribute("aria-current", "page");
    return a;
  }

  function close() {
    var s = document.getElementById("ss-hubscrim");
    var d = document.getElementById("ss-hubdrawer");
    if (s) s.remove();
    if (d) d.remove();
    var b = document.getElementById("ss-hubbtn");
    if (b) b.setAttribute("aria-expanded", "false");
  }

  function open() {
    close();
    var scrim = document.createElement("button");
    scrim.id = "ss-hubscrim";
    scrim.type = "button";
    scrim.setAttribute("aria-label", "Close menu");
    scrim.onclick = close;
    var drawer = document.createElement("nav");
    drawer.id = "ss-hubdrawer";
    drawer.setAttribute("aria-label", "Siftah Solutions");
    var row = document.createElement("div");
    row.className = "ss-row";
    row.innerHTML = "<strong>Siftah Solutions</strong>";
    var x = document.createElement("button");
    x.type = "button";
    x.className = "ss-x";
    x.setAttribute("aria-label", "Close menu");
    x.textContent = "\u00d7";
    x.onclick = close;
    row.appendChild(x);
    drawer.appendChild(row);
    LINKS.slice(0, 3).forEach(function (item, i) {
      drawer.appendChild(link(item, i > 0));
    });
    var details = document.createElement("details");
    if (AUTO.some(function (item) { return here(item[0]); })) details.open = true;
    var summary = document.createElement("summary");
    summary.textContent = "Automotive";
    details.appendChild(summary);
    AUTO.forEach(function (item) { details.appendChild(link(item, false)); });
    drawer.appendChild(details);
    LINKS.slice(3).forEach(function (item) { drawer.appendChild(link(item, false)); });
    document.body.appendChild(scrim);
    document.body.appendChild(drawer);
    var b = document.getElementById("ss-hubbtn");
    if (b) b.setAttribute("aria-expanded", "true");
  }

  function mount() {
    if (!document.body || document.getElementById("ss-hubbar")) return;
    if (!document.getElementById("ss-hub-css")) {
      var style = document.createElement("style");
      style.id = "ss-hub-css";
      style.textContent = css;
      document.head.appendChild(style);
    }
    var bar = document.createElement("header");
    bar.id = "ss-hubbar";
    var btn = document.createElement("button");
    btn.id = "ss-hubbtn";
    btn.type = "button";
    btn.setAttribute("aria-label", "Open menu");
    btn.setAttribute("aria-expanded", "false");
    btn.setAttribute("aria-controls", "ss-hubdrawer");
    btn.innerHTML = "<span aria-hidden='true'>\u2630</span> Menu";
    btn.onclick = function () {
      if (document.getElementById("ss-hubdrawer")) close();
      else open();
    };
    var home = document.createElement("a");
    home.className = "ss-home";
    home.href = "/siftahsolutions";
    home.textContent = "Siftah Solutions";
    bar.appendChild(btn);
    bar.appendChild(home);
    document.body.prepend(bar);
    document.addEventListener("keydown", function (e) {
      if (e.key === "Escape") close();
    });
  }

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", mount, { once: true });
  else mount();
})();
