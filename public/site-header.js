(() => {
  if (window.__lootersGlobalHeader) return;
  window.__lootersGlobalHeader = true;
  const style = document.createElement("style");
  style.textContent = `
    #lc-global-header{position:sticky;top:0;z-index:99999;width:100%;min-height:64px;background:#0b0b0c;color:#fff;border-bottom:1px solid rgba(255,255,255,.1);box-shadow:0 6px 24px -12px rgba(0,0,0,.6);font:600 13px/1.2 Inter,system-ui,sans-serif}
    #lc-global-header *{box-sizing:border-box}
    #lc-global-header .lc-inner{max-width:1152px;min-height:64px;margin:auto;padding:0 16px;display:flex;align-items:center;gap:18px;overflow:visible}
    #lc-global-header .lc-brand{position:relative;display:flex;align-items:center;width:220px;height:64px;flex:0 0 220px;overflow:visible}
    #lc-global-header .lc-brand img{position:absolute;left:0;top:50%;height:92px;width:220px;max-width:none;object-fit:contain;object-position:left center;transform:translateY(-50%);animation:lc-logo-a 7s ease-in-out infinite}
    #lc-global-header .lc-brand img+img{height:98px;animation:lc-logo-b 7s ease-in-out infinite}
    #lc-global-header nav{display:flex;align-items:center;gap:4px;margin-left:auto}
    #lc-global-header nav a,#lc-global-header .lc-menu{color:rgba(255,255,255,.82);text-decoration:none;padding:10px 11px;border-radius:999px;white-space:nowrap;font-weight:750}
    #lc-global-header nav a:hover,#lc-global-header .lc-menu:hover{background:rgba(255,255,255,.12);color:#fff}
    #lc-global-header .lc-menu{display:none;background:transparent;border:0;font:inherit;cursor:pointer}
    #lc-global-header .lc-mobile{display:none;padding:8px 14px 14px;border-top:1px solid rgba(255,255,255,.12);gap:8px;flex-wrap:wrap}
    #lc-global-header .lc-mobile a{color:#fff;text-decoration:none;padding:9px 12px;border-radius:9px;background:rgba(255,255,255,.08)}
    @keyframes lc-logo-a{0%,38%,100%{opacity:1;filter:none}48%,88%{opacity:0;filter:blur(2px)}}
    @keyframes lc-logo-b{0%,38%,100%{opacity:0;filter:blur(2px)}48%,88%{opacity:1;filter:none}}
    @media(max-width:760px){#lc-global-header .lc-inner{min-height:58px;padding:0 10px;gap:8px}#lc-global-header .lc-brand{width:172px;height:58px;flex-basis:172px}#lc-global-header .lc-brand img{height:76px;width:190px}#lc-global-header .lc-brand img+img{height:82px}#lc-global-header nav{display:none}#lc-global-header .lc-menu{display:block;margin-left:auto}#lc-global-header .lc-mobile.open{display:flex}}
    @media(prefers-reduced-motion:reduce){#lc-global-header .lc-brand img{animation:none}#lc-global-header .lc-brand img+img{display:none}}
  `;
  const header = document.createElement("header");
  header.id = "lc-global-header";
  header.innerHTML = `
    <div class="lc-inner">
      <a class="lc-brand" href="/" aria-label="Looters Computas home">
        <img src="/artwork/logo-mark.png" alt="Looters Computas">
        <img src="/brand/siftah-solutions-logo.svg" alt="Siftah Solutions">
      </a>
      <nav aria-label="Main site navigation">
        <a href="/">Home</a><a href="/shop">Shop</a><a href="/sell">Sell</a><a href="/arcade">Arcade</a><a href="/forum">Forum</a><a href="/account">Wallet</a>
      </nav>
      <button class="lc-menu" type="button" aria-expanded="false">Menu ☰</button>
    </div>
    <div class="lc-mobile">
      <a href="/">Home</a><a href="/shop">Shop</a><a href="/sell">Sell</a><a href="/arcade">Arcade</a><a href="/forum">Forum</a><a href="/account">Wallet</a>
    </div>`;
  header.querySelector(".lc-menu").addEventListener("click", (event) => {
    const menu = header.querySelector(".lc-mobile");
    const open = menu.classList.toggle("open");
    event.currentTarget.setAttribute("aria-expanded", String(open));
  });
  document.head.appendChild(style);
  const mount = () => {
    if (!document.body || document.getElementById("lc-global-header")) return;
    document.body.prepend(header);
  };
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", mount, { once: true });
  else mount();
})();
