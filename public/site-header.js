(() => {
  if (window.self !== window.top) return;
  if (window.__lootersGlobalHeader) return;
  window.__lootersGlobalHeader = true;
  const LINKS = [
    ["/", "Marketplace"],
    ["/shop", "Shop"],
    ["/pindrop/", "PinDrop"],
    ["/arcade", "Arcade"],
    ["/siftah/", "Mr CluedUp"],
    ["/sell", "Sell"],
  ];
  const AUTO = [
    ["/auto", "Auto listings"],
    ["/plates/index.html", "Plate maker"],
    ["/labelmaker/index.html", "Label maker"],
  ];
  const path = location.pathname.replace(/index\.html$/, "").replace(/\.html$/, "");
  const isActive = (href) => {
    const h = href.replace(/index\.html$/, "").replace(/\/$/, "") || "/";
    const p = path.replace(/\/$/, "") || "/";
    return h === "/" ? p === "/" : p === h || p.startsWith(h + "/");
  };
  const onHome = (path.replace(/\/$/, "") || "/") === "/";
  const link = ([href, label]) => {
    const on = isActive(href);
    return `<a href="${href}"${on ? ' class="on" aria-current="page"' : ""}>${label}</a>`;
  };
  const autoOn = AUTO.some(([href]) => isActive(href));
  const style = document.createElement("style");
  style.textContent = `
    #lc-global-header{display:block;position:sticky;top:0;z-index:99999;width:100%;max-width:none!important;margin:0!important;padding:0!important;background:#0b0b0c;color:#fff;box-shadow:0 6px 24px -12px rgba(0,0,0,.6);font:700 13px/1.2 Inter,system-ui,sans-serif;overflow:visible}
    #lc-global-header *{box-sizing:border-box}
    #lc-global-header .lc-inner{position:relative;max-width:1152px;height:64px;margin:0 auto;padding:0 10px 0 186px;display:flex;justify-content:flex-start;align-items:center;gap:6px;overflow:visible}
    #lc-global-header .lc-brand{position:absolute;left:4px;top:0;z-index:2;display:block;width:168px;height:96px;overflow:visible;background:transparent;border:1px solid transparent;border-radius:0 0 18px 18px;padding:6px 8px 12px;box-shadow:none}
    #lc-global-header .lc-brand img{position:absolute;left:8px;top:6px;width:calc(100% - 16px);height:calc(100% - 18px);object-fit:contain;object-position:left center;animation:lc-siftah-glow 14s ease-in-out infinite}
    @keyframes lc-siftah-glow{0%,42%,100%{filter:drop-shadow(0 0 4px #e3121b) drop-shadow(0 0 12px #e3121b) drop-shadow(0 0 22px rgba(227,18,27,.85))}50%,92%{filter:drop-shadow(0 0 4px #5cc8f2) drop-shadow(0 0 14px #14b8a6) drop-shadow(0 0 24px rgba(92,200,242,.9))}}
    #lc-global-header nav{display:flex;align-items:center;gap:2px;min-width:0}
    #lc-global-header nav a,#lc-global-header .lc-menu,#lc-global-header .lc-drop-btn{color:rgba(255,255,255,.78);text-decoration:none;padding:8px 9px;border-radius:999px;white-space:nowrap;font-weight:700}
    #lc-global-header nav a:hover,#lc-global-header .lc-menu:hover,#lc-global-header .lc-drop-btn:hover{background:rgba(255,255,255,.12);color:#fff}
    #lc-global-header nav a.on,#lc-global-header .lc-drop-btn.on{background:#fff;color:#0b0b0c}
    #lc-global-header .lc-tools{margin-left:auto;display:flex;align-items:center;gap:6px}
    #lc-global-header .lc-home{display:inline-flex;align-items:center;gap:4px;height:36px;padding:0 10px;border-radius:999px;background:#fff;color:#0b0b0c;text-decoration:none;font-weight:900;font-size:12px}
    #lc-global-header .lc-avatar{display:grid;width:36px;height:36px;place-items:center;overflow:hidden;border-radius:999px;border:2px solid rgba(255,255,255,.25);background:#1c1c1f;flex:0 0 auto}
    #lc-global-header .lc-avatar img{width:100%;height:100%;object-fit:cover}
    #lc-global-header .lc-drop{position:relative}
    #lc-global-header .lc-drop-btn{display:inline-flex;align-items:center;gap:4px;background:transparent;border:0;font:inherit;cursor:pointer}
    #lc-global-header .lc-drop-panel{position:absolute;top:calc(100% + 8px);left:0;z-index:5;min-width:210px;padding:6px;border-radius:16px;background:#141416;border:1px solid rgba(255,255,255,.1);box-shadow:0 18px 40px -20px rgba(0,0,0,.8)}
    #lc-global-header .lc-drop-panel a{display:block;padding:10px 12px;border-radius:12px;color:#fff;text-decoration:none}
    #lc-global-header .lc-drop-panel a:hover,#lc-global-header .lc-drop-panel a.on{background:rgba(255,255,255,.1);color:#fff}
    #lc-global-header .lc-menu{display:none;background:transparent;border:0;font:inherit;cursor:pointer;color:#fff}
    #lc-global-header .lc-stripe{height:4px;background:linear-gradient(90deg,#e3121b 0 72%,#5cc8f2 72% 78%,#fff 78% 100%)}
    #lc-global-header .lc-mobile{display:none;padding:10px 12px 14px;gap:8px;flex-wrap:wrap}
    #lc-global-header .lc-mobile a{color:#fff;text-decoration:none;padding:9px 12px;border-radius:9px;background:rgba(255,255,255,.08)}
    #lc-global-header .lc-mobile a.on{background:#fff;color:#0b0b0c}
    @media(min-width:640px){#lc-global-header .lc-inner{height:72px;padding-left:280px;padding-right:20px}#lc-global-header .lc-brand{left:12px;width:248px;height:124px}#lc-global-header .lc-avatar{width:40px;height:40px}#lc-global-header .lc-home{height:40px}}
    @media(min-width:1280px){#lc-global-header .lc-inner{padding-left:316px}#lc-global-header .lc-brand{width:280px;height:136px}#lc-global-header nav a,#lc-global-header .lc-drop-btn{padding:9px 11px}}
    @media(min-width:1061px){#lc-global-header .lc-drop-mobile{display:none}}
    @media(max-width:1060px){#lc-global-header nav{display:none}#lc-global-header .lc-menu{display:inline-flex}#lc-global-header .lc-mobile.open{display:flex}#lc-global-header .lc-drop-panel{right:0;left:auto}}
    @media(max-width:639px){#lc-global-header .lc-home span{display:none}}
    @media(prefers-reduced-motion:reduce){#lc-global-header .lc-brand img{animation:none;filter:drop-shadow(0 0 10px #e3121b)}}
    @media print{#lc-global-header{display:none!important}}
  `;
  const header = document.createElement("header");
  header.id = "lc-global-header";
  header.innerHTML = `
    <div class="lc-inner">
      <a class="lc-brand" href="/" aria-label="Looters Computas · Siftah Solutions home">
        <img src="/brand/siftah-solutions-logo.svg" alt="Siftah Solutions" decoding="async">
      </a>
      <nav aria-label="Main site navigation">
        ${link(LINKS[0])}
        <div class="lc-drop">
          <button class="lc-drop-btn${autoOn ? " on" : ""}" type="button" aria-expanded="false" aria-haspopup="menu">Auto <span aria-hidden="true">▾</span></button>
          <div class="lc-drop-panel" role="menu" hidden>
            ${AUTO.map((item) => link(item)).join("")}
          </div>
        </div>
        ${LINKS.slice(1).map((item) => link(item)).join("")}
      </nav>
      <div class="lc-tools">
        ${onHome ? "" : '<a class="lc-home" href="/" aria-label="Return to homepage"><span aria-hidden="true">←</span> <span>Home</span></a>'}
        <div class="lc-drop lc-drop-mobile">
          <button class="lc-drop-btn${autoOn ? " on" : ""}" type="button" aria-expanded="false" aria-haspopup="menu" aria-label="Auto menu">Auto <span aria-hidden="true">▾</span></button>
          <div class="lc-drop-panel" role="menu" hidden>
            ${AUTO.map((item) => link(item)).join("")}
          </div>
        </div>
        <button class="lc-menu" type="button" aria-expanded="false" aria-label="Open menu">Menu ☰</button>
        <a class="lc-avatar" href="/account" aria-label="Your account">
          <img id="lc-avatar-img" src="/artwork/default-avatar-washed.png" alt="">
        </a>
      </div>
    </div>
    <div class="lc-stripe"></div>
    <div class="lc-mobile">${AUTO.map((item) => link(item)).join("")}${LINKS.map((item) => link(item)).join("")}<a href="/forum">Forum</a><a href="/account">Wallet</a></div>`;
  header.querySelectorAll(".lc-drop").forEach((drop) => {
    const button = drop.querySelector(".lc-drop-btn");
    const panel = drop.querySelector(".lc-drop-panel");
    button.addEventListener("click", (event) => {
      event.stopPropagation();
      const open = panel.hasAttribute("hidden");
      header.querySelectorAll(".lc-drop-panel").forEach((node) => node.setAttribute("hidden", ""));
      header.querySelectorAll(".lc-drop-btn").forEach((node) => node.setAttribute("aria-expanded", "false"));
      if (open) {
        panel.removeAttribute("hidden");
        button.setAttribute("aria-expanded", "true");
      }
    });
  });
  document.addEventListener("click", () => {
    header.querySelectorAll(".lc-drop-panel").forEach((node) => node.setAttribute("hidden", ""));
    header.querySelectorAll(".lc-drop-btn").forEach((node) => node.setAttribute("aria-expanded", "false"));
  });
  header.querySelector(".lc-menu").addEventListener("click", (event) => {
    const open = header.querySelector(".lc-mobile").classList.toggle("open");
    event.currentTarget.setAttribute("aria-expanded", String(open));
  });
  document.head.appendChild(style);
  const mount = () => {
    if (!document.body || document.getElementById("lc-global-header")) return;
    document.body.prepend(header);
    document.querySelectorAll("body > header:not(#lc-global-header)").forEach((node) => {
      if (!node.classList.contains("pd-bar") && node.querySelector("nav, a[href='/']")) node.style.display = "none";
    });
    fetch("/api/auth/get-session", { credentials: "same-origin", cache: "no-store" })
      .then((response) => (response.ok ? response.json() : null))
      .then((data) => {
        const image = data && data.user && data.user.image;
        const photo = header.querySelector("#lc-avatar-img");
        if (image && photo) photo.src = image;
        if (data && data.user && data.user.name) {
          header.querySelector(".lc-avatar").setAttribute("aria-label", data.user.name + " account");
        }
      })
      .catch(() => {});
  };
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", mount, { once: true });
  else mount();
})();
