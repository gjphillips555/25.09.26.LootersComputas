(() => {
  if (window.__lootersGlobalHeader) return;
  window.__lootersGlobalHeader = true;
  const LINKS = [
    ["/", "Marketplace"], ["/auto", "Siftah Auto"], ["/shop", "Shop"],
    ["/plates/index.html", "Plate maker", "hot"], ["/pindrop/", "PinDrop"],
    ["/arcade", "Arcade"], ["/siftah/", "Mr CluedUp"], ["/labelmaker/", "Label Maker"], ["/sell", "Sell"],
  ];
  const path = location.pathname.replace(/index\.html$/, "").replace(/\.html$/, "");
  const isActive = (href) => {
    const h = href.replace(/index\.html$/, "").replace(/\/$/, "") || "/";
    const p = path.replace(/\/$/, "") || "/";
    return h === "/" ? p === "/" : p === h || p.startsWith(h + "/");
  };
  const link = ([href, label, kind]) => {
    const on = isActive(href);
    const cls = [kind === "hot" ? "hot" : "", on ? "on" : ""].filter(Boolean).join(" ");
    return `<a href="${href}"${cls ? ` class="${cls}"` : ""}${on ? ' aria-current="page"' : ""}>${label}</a>`;
  };
  const style = document.createElement("style");
  style.textContent = `
    #lc-global-header{display:block;position:sticky;top:0;z-index:99999;width:100%;max-width:none!important;margin:0!important;padding:0!important;background:#0b0b0c;color:#fff;box-shadow:0 6px 24px -12px rgba(0,0,0,.6);font:700 13px/1.2 Inter,system-ui,sans-serif}
    #lc-global-header *{box-sizing:border-box}
    #lc-global-header .lc-inner{max-width:1152px;height:72px;margin:0 auto;padding:0 24px;display:flex;justify-content:flex-start;align-items:center;gap:12px}
    #lc-global-header .lc-brand{position:relative;display:block;flex:0 0 184px;width:184px;height:64px;overflow:hidden}
    #lc-global-header .lc-brand img{position:absolute;left:0;top:50%;width:100%;height:100%;object-fit:contain;object-position:left center;transform:translateY(-50%);animation:lc-logo-a 7s ease-in-out infinite}
    #lc-global-header .lc-brand img+img{animation:lc-logo-b 7s ease-in-out infinite}
    #lc-global-header nav{display:flex;align-items:center;gap:2px;margin-left:auto}
    #lc-global-header nav a,#lc-global-header .lc-menu{color:rgba(255,255,255,.78);text-decoration:none;padding:9px 11px;border-radius:999px;white-space:nowrap;font-weight:700}
    #lc-global-header nav a:hover,#lc-global-header .lc-menu:hover{background:rgba(255,255,255,.12);color:#fff}
    #lc-global-header nav a.on{background:#fff;color:#0b0b0c}
    #lc-global-header nav a.hot,#lc-global-header .lc-mobile a.hot{background:#e3121b;color:#fff}
    #lc-global-header .lc-menu{display:none;background:transparent;border:0;font:inherit;cursor:pointer;margin-left:auto;color:#fff}
    #lc-global-header .lc-stripe{height:4px;background:linear-gradient(90deg,#e3121b 0 72%,#5cc8f2 72% 78%,#fff 78% 100%)}
    #lc-global-header .lc-mobile{display:none;padding:10px 12px 14px;gap:8px;flex-wrap:wrap}
    #lc-global-header .lc-mobile a{color:#fff;text-decoration:none;padding:9px 12px;border-radius:9px;background:rgba(255,255,255,.08)}
    #lc-global-header .lc-mobile a.on{background:#fff;color:#0b0b0c}
    @keyframes lc-logo-a{0%,38%,100%{opacity:1}48%,88%{opacity:0}}
    @keyframes lc-logo-b{0%,38%,100%{opacity:0}48%,88%{opacity:1}}
    @media(max-width:1060px){#lc-global-header nav{display:none}#lc-global-header .lc-menu{display:block}#lc-global-header .lc-mobile.open{display:flex}}
    @media(max-width:640px){#lc-global-header .lc-inner{height:68px;padding:0 12px}#lc-global-header .lc-brand{flex-basis:168px;width:168px;height:60px}}
    @media(prefers-reduced-motion:reduce){#lc-global-header .lc-brand img{animation:none}#lc-global-header .lc-brand img+img{display:none}}
    @media print{#lc-global-header{display:none!important}}
  `;
  const header = document.createElement("header");
  header.id = "lc-global-header";
  header.innerHTML = `
    <div class="lc-inner">
      <a class="lc-brand" href="/" aria-label="Looters Computas \u00b7 Siftah Solutions home">
        <img src="/artwork/logo-orange.png" alt="" decoding="async">
        <img src="/brand/siftah-solutions-logo.svg" alt="" decoding="async">
      </a>
      <nav aria-label="Main site navigation">${LINKS.map(link).join("")}</nav>
      <button class="lc-menu" type="button" aria-expanded="false" aria-label="Open menu">Menu \u2630</button>
    </div>
    <div class="lc-stripe"></div>
    <div class="lc-mobile">${LINKS.map(link).join("")}<a href="/forum">Forum</a><a href="/account">Wallet</a></div>`;
  header.querySelector(".lc-menu").addEventListener("click", (event) => {
    const open = header.querySelector(".lc-mobile").classList.toggle("open");
    event.currentTarget.setAttribute("aria-expanded", String(open));
  });
  document.head.appendChild(style);
  const mount = () => {
    if (!document.body || document.getElementById("lc-global-header")) return;
    document.body.prepend(header);
    // One header per page: hide a page's own top-level site header (plates, prints, etc.).
    document.querySelectorAll("body > header:not(#lc-global-header)").forEach((h) => {
      if (!h.classList.contains("pd-bar") && h.querySelector("nav, a[href='/']")) h.style.display = "none";
    });
  };
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", mount, { once: true });
  else mount();
})();
