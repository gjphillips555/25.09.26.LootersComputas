(() => {
  if (window.self !== window.top || window.__lootersGlobalHeader) return;
  window.__lootersGlobalHeader = true;
  const style = document.createElement("style");
  style.textContent = `
    #lc-global-header{position:sticky;top:0;z-index:99999;width:100%;height:68px;background:#0b0b0c;box-shadow:0 6px 24px -12px rgba(0,0,0,.6);overflow:visible}
    #lc-global-header .lc-inner{position:relative;max-width:1152px;height:100%;margin:0 auto;padding:0 12px}
    #lc-global-header .lc-brand{position:absolute;left:8px;top:0;z-index:2;display:block;width:190px;height:92px;padding:6px 8px 12px}
    #lc-global-header .lc-brand img{width:100%;height:100%;object-fit:contain;object-position:left center;animation:lc-siftah-glow 14s ease-in-out infinite}
    @keyframes lc-siftah-glow{0%,42%,100%{filter:drop-shadow(0 0 4px #e3121b) drop-shadow(0 0 12px #e3121b) drop-shadow(0 0 22px rgba(227,18,27,.85))}50%,92%{filter:drop-shadow(0 0 4px #5cc8f2) drop-shadow(0 0 14px #14b8a6) drop-shadow(0 0 24px rgba(92,200,242,.9))}}
    @media(min-width:640px){#lc-global-header{height:76px}#lc-global-header .lc-brand{left:12px;width:270px;height:120px}}
    @media(prefers-reduced-motion:reduce){#lc-global-header .lc-brand img{animation:none;filter:drop-shadow(0 0 10px #e3121b)}}
  `;
  const header=document.createElement("header");
  header.id="lc-global-header";
  header.innerHTML='<div class="lc-inner"><a class="lc-brand" href="/" aria-label="Siftah Solutions home"><img src="/brand/siftah-solutions-logo.svg" alt="Siftah Solutions" decoding="async"></a></div>';
  const mount=()=>{if(!document.body||document.getElementById("lc-global-header"))return;document.body.prepend(header);};
  if(document.readyState==="loading")document.addEventListener("DOMContentLoaded",mount,{once:true});else mount();
})();