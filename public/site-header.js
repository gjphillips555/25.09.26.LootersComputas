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
  const mount=()=>{if(!document.body||document.getElementById("lc-global-header"))return;if(!document.head.contains(style))document.head.appendChild(style);document.body.prepend(header);};
  if(document.readyState==="loading")document.addEventListener("DOMContentLoaded",mount,{once:true});else mount();

  /* ---- Bottom tab bar: same look and same siftah_tabbar cookie as the app's mobile tab bar (src/lib/tabbar.ts). ---- */
  const ICONS={"plates": "<path d='m21 8-2 2-1.5-3.7A2 2 0 0 0 15.646 5H8.4a2 2 0 0 0-1.903 1.257L5 10 3 8'/><path d='M7 14h.01'/><path d='M17 14h.01'/><rect width='18' height='8' x='3' y='10' rx='2'/><path d='M5 18v2'/><path d='M19 18v2'/>", "pindrop": "<path d='M20 10c0 4.993-5.539 10.193-7.399 11.799a1 1 0 0 1-1.202 0C9.539 20.193 4 14.993 4 10a8 8 0 0 1 16 0'/><circle cx='12' cy='10' r='3'/>", "auto": "<path d='M19 17h2c.6 0 1-.4 1-1v-3c0-.9-.7-1.7-1.5-1.9C18.7 10.6 16 10 16 10s-1.3-1.4-2.2-2.3c-.5-.4-1.1-.7-1.8-.7H5c-.6 0-1.1.4-1.4.9l-1.4 2.9A3.7 3.7 0 0 0 2 12v4c0 .6.4 1 1 1h2'/><circle cx='7' cy='17' r='2'/><path d='M9 17h6'/><circle cx='17' cy='17' r='2'/>", "rego": "<rect width='8' height='4' x='8' y='2' rx='1' ry='1'/><path d='M16 4h2a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2h2'/><path d='m9 14 2 2 4-4'/>", "messages": "<path d='M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z'/>", "ai": "<path d='M9.937 15.5A2 2 0 0 0 8.5 14.063l-6.135-1.582a.5.5 0 0 1 0-.962L8.5 9.936A2 2 0 0 0 9.937 8.5l1.582-6.135a.5.5 0 0 1 .963 0L14.063 8.5A2 2 0 0 0 15.5 9.937l6.135 1.581a.5.5 0 0 1 0 .964L15.5 14.063a2 2 0 0 0-1.437 1.437l-1.582 6.135a.5.5 0 0 1-.963 0z'/><path d='M20 3v4'/><path d='M22 5h-4'/><path d='M4 17v2'/><path d='M5 18H3'/>", "home": "<path d='M15 21v-8a1 1 0 0 0-1-1h-4a1 1 0 0 0-1 1v8'/><path d='M3 10a2 2 0 0 1 .709-1.528l7-5.999a2 2 0 0 1 2.582 0l7 5.999A2 2 0 0 1 21 10v9a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z'/>", "earth": "<circle cx='12' cy='12' r='10'/><path d='M12 2a14.5 14.5 0 0 0 0 20 14.5 14.5 0 0 0 0-20'/><path d='M2 12h20'/>", "shop": "<path d='M6 2 3 6v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V6l-3-4Z'/><path d='M3 6h18'/><path d='M16 10a4 4 0 0 1-8 0'/>", "arcade": "<line x1='6' x2='10' y1='11' y2='11'/><line x1='8' x2='8' y1='9' y2='13'/><line x1='15' x2='15.01' y1='12' y2='12'/><line x1='18' x2='18.01' y1='10' y2='10'/><path d='M17.32 5H6.68a4 4 0 0 0-3.978 3.59c-.006.052-.01.101-.017.152C2.604 9.416 2 14.456 2 16a3 3 0 0 0 3 3c1 0 1.5-.5 2-1l1.414-1.414A2 2 0 0 1 9.828 16h4.344a2 2 0 0 1 1.414.586L17 18c.5.5 1 1 2 1a3 3 0 0 0 3-3c0-1.545-.604-6.584-.685-7.258-.007-.05-.011-.1-.017-.151A4 4 0 0 0 17.32 5z'/>", "sell": "<path d='m2 7 4.41-4.41A2 2 0 0 1 7.83 2h8.34a2 2 0 0 1 1.42.59L22 7'/><path d='M4 12v8a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-8'/><path d='M15 22v-4a2 2 0 0 0-2-2h-2a2 2 0 0 0-2 2v4'/><path d='M2 7h20'/><path d='M22 7v3a2 2 0 0 1-2 2a2.7 2.7 0 0 1-1.59-.63.7.7 0 0 0-.82 0A2.7 2.7 0 0 1 16 12a2.7 2.7 0 0 1-1.59-.63.7.7 0 0 0-.82 0A2.7 2.7 0 0 1 12 12a2.7 2.7 0 0 1-1.59-.63.7.7 0 0 0-.82 0A2.7 2.7 0 0 1 8 12a2.7 2.7 0 0 1-1.59-.63.7.7 0 0 0-.82 0A2.7 2.7 0 0 1 4 12a2 2 0 0 1-2-2V7'/>", "forum": "<path d='M14 9a2 2 0 0 1-2 2H6l-4 4V4a2 2 0 0 1 2-2h8a2 2 0 0 1 2 2z'/><path d='M18 9h2a2 2 0 0 1 2 2v11l-4-4h-6a2 2 0 0 1-2-2v-1'/>", "wallet": "<path d='M19 7V4a1 1 0 0 0-1-1H5a2 2 0 0 0 0 4h15a1 1 0 0 1 1 1v4h-3a2 2 0 0 0 0 4h3a1 1 0 0 0 1-1v-2a1 1 0 0 0-1-1'/><path d='M3 5v14a2 2 0 0 0 2 2h15a1 1 0 0 0 1-1v-4'/>", "menu": "<rect width='18' height='18' x='3' y='3' rx='2'/><path d='M3 9h18'/><path d='M3 15h18'/><path d='M9 3v18'/><path d='M15 3v18'/>"};
  const ITEMS={
    plates:["/plates/index.html","Plates"],pindrop:["/pindrop/","PinDrop"],auto:["/auto","Auto"],rego:["/auto/rego","Rego"],
    room:["/messenger?chat=room","Chatroom"],messages:["/messenger?chat=people","Private"],ai:["/messenger?chat=ai","AI Chat"],home:["/","Home"],earth:["/earth","Earth"],shop:["/shop","Shop"],arcade:["/arcade","Arcade"],
    sell:["/sell","Sell"],forum:["/forum","Forum"],wallet:["/account","Wallet"]
  };
  const IDS=Object.keys(ITEMS);
  const DEFAULT={center:"messages",slots:["home","room","ai","pindrop"]};
  const readTabbar=()=>{
    const m=document.cookie.match(/(?:^|;\s*)siftah_tabbar=([^;]*)/);
    if(!m)return DEFAULT;
    let v;try{v=decodeURIComponent(m[1]);}catch(e){return DEFAULT;}
    const parts=v.split("|"),c=parts[0],s=parts[1]||"";
    if(c+"|"+s==="plates|home,shop,auto,pindrop" || c+"|"+s==="plates|home,earth,auto,pindrop")return DEFAULT;
    if(!c||IDS.indexOf(c)<0)return DEFAULT;
    const used={};used[c]=1;const slots=[];
    s.split(",").forEach(id=>{if(IDS.indexOf(id)>=0&&!used[id]&&slots.length<4){used[id]=1;slots.push(id);}});
    DEFAULT.slots.concat([DEFAULT.center],IDS).forEach(id=>{if(slots.length<4&&!used[id]){used[id]=1;slots.push(id);}});
    return {center:c,slots:slots};
  };
  const svg=(id,size)=>'<svg xmlns="http://www.w3.org/2000/svg" width="'+size+'" height="'+size+'" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">'+ICONS[id]+'</svg>';
  const here=location.pathname.replace(/index\.html$/,"").replace(/(.)\/$/,"$1");
  const isHere=href=>{const h=href.replace(/index\.html$/,"").replace(/(.)\/$/,"$1");return h==="/"?here==="/":here===h||here.indexOf(h+"/")===0;};
  const skipBar=/^\/(plates|pindrop)(\/|$)/.test(location.pathname);
  if(!skipBar){
    const tabStyle=document.createElement("style");
    tabStyle.textContent=`
      body{padding-bottom:calc(4.75rem + env(safe-area-inset-bottom))}
      #lc-tabbar{position:fixed;left:0;right:0;bottom:0;z-index:99999;border-top:1px solid rgba(255,255,255,.1);background:rgba(11,11,12,.98);-webkit-backdrop-filter:blur(12px);backdrop-filter:blur(12px);padding-bottom:env(safe-area-inset-bottom);font-family:system-ui,-apple-system,"Segoe UI",Roboto,sans-serif}
      #lc-tabbar .lc-tabs{position:relative;isolation:isolate;display:flex;align-items:stretch;height:64px;max-width:448px;margin:0 auto;padding:0 8px}
      #lc-tabbar .lc-tabs>a:not(.lc-mid a),#lc-tabbar .lc-tabs>.lc-mid~a{position:relative;z-index:0;transform:translateY(7px)}
      #lc-tabbar .lc-mid{position:relative;z-index:4;display:flex;flex:1 1 0;justify-content:center}
      #lc-tabbar .lc-mid a{z-index:5}
      @media(min-width:1024px){#lc-tabbar .lc-tabs{max-width:576px}}
      #lc-tabbar a,#lc-tabbar .lc-tab{display:flex;flex:1 1 0;flex-direction:column;align-items:center;justify-content:center;gap:2px;padding:6px 0;color:rgba(255,255,255,.55);font-size:10px;font-weight:700;letter-spacing:.025em;text-transform:uppercase;text-decoration:none;-webkit-tap-highlight-color:transparent}
      #lc-tabbar a[aria-current=page]{color:#fff}
      #lc-tabbar a[aria-current=page] svg{color:#5cc8f2}
      #lc-tabbar .lc-mid{display:flex;flex:1 1 0;justify-content:center}
      #lc-tabbar .lc-mid a{position:relative;z-index:5;flex:none;width:68px;height:68px;margin-top:-20px;padding:0;gap:0;border:4px solid #0b0b0c;border-radius:9999px;background:#e3121b;color:#fff;box-shadow:0 8px 24px -6px rgba(227,18,27,.7);box-sizing:border-box}
      #lc-tabbar .lc-mid span{font-size:9px;font-weight:900;line-height:1}
    `;
    document.head.appendChild(tabStyle);
    const cfg=readTabbar();
    const tab=id=>'<a href="'+ITEMS[id][0]+'"'+(isHere(ITEMS[id][0])?' aria-current="page"':'')+'>'+svg(id,20)+ITEMS[id][1]+'</a>';
    const nav=document.createElement("nav");
    nav.id="lc-tabbar";nav.setAttribute("aria-label","App tabs");nav.setAttribute("data-center",cfg.center);
    nav.innerHTML='<div class="lc-tabs">'+cfg.slots.slice(0,2).map(tab).join("")+
      '<div class="lc-mid"><a href="'+ITEMS[cfg.center][0]+'" title="'+ITEMS[cfg.center][1]+'"'+(isHere(ITEMS[cfg.center][0])?' aria-current="page"':'')+'>'+svg(cfg.center,24)+'<span>'+ITEMS[cfg.center][1]+'</span></a></div>'+
      cfg.slots.slice(2).map(tab).join("")+
      '<a href="/?menu=1">'+svg("menu",20)+'Menu</a></div>';
    const mountBar=()=>{if(!document.body||document.getElementById("lc-tabbar"))return;document.body.appendChild(nav);};
    if(document.readyState==="loading")document.addEventListener("DOMContentLoaded",mountBar,{once:true});else mountBar();
  }
})();