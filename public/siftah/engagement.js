/* Siftah welcome, trial and Credits promotion overlays. */
(function () {
  "use strict";
  var $ = function (id) { return document.getElementById(id); };
  var LOGIN = "/login?callbackURL=%2Fsiftah%2F";
  var CREDIT_URL = "/siftah/credits.html?code=SIFTAH10";
  function addStyle() {
    if ($("siftahEngagementCSS")) return;
    var style = document.createElement("style");
    style.id = "siftahEngagementCSS";
    style.textContent =
      /* Full-screen dimmer; card stays compact on desktop and mobile */
      ".se-overlay{position:fixed;inset:0;z-index:9999;display:flex;align-items:center;justify-content:center;padding:12px;background:rgba(0,0,0,.78);backdrop-filter:blur(6px);-webkit-backdrop-filter:blur(6px)}" +
      /* Desktop default: tight card ~300–320px */
      ".se-card{position:relative;width:min(300px,calc(100vw - 24px));max-height:min(92vh,560px);overflow-y:auto;background:linear-gradient(145deg,#17151d,#09090d 70%);border:1px solid #ff2938;border-radius:12px;box-shadow:0 0 0 1px #ff293866,0 0 22px #e11d2e44;color:#fff;padding:12px 12px 14px;text-align:center;-webkit-overflow-scrolling:touch}" +
      ".se-close{position:absolute;right:8px;top:8px;width:28px;height:28px;border:1px solid #6a3038;border-radius:50%;background:#1a1115;color:#fff;font-size:18px;line-height:1;cursor:pointer;z-index:2;display:flex;align-items:center;justify-content:center}" +
      ".se-art{height:64px;display:flex;align-items:center;justify-content:center;margin:0 auto 4px}.se-bot{font-size:42px;filter:drop-shadow(0 0 8px #e11d2e)}.se-art img{width:min(140px,70%);height:64px;object-fit:contain;filter:drop-shadow(0 0 8px #e11d2e)}" +
      ".se-kicker{font-size:9px;letter-spacing:.12em;color:#ff7c85;font-weight:900;text-transform:uppercase}.se-title{font-size:clamp(15px,3.6vw,18px);line-height:1.15;margin:4px 0 6px;font-weight:950}.se-title span{color:#ff303e}" +
      ".se-offer{font-size:clamp(14px,3.4vw,16px);font-weight:1000;color:#ffd84d;text-shadow:0 1px 8px #ff5a00;margin:2px 0}" +
      ".se-code{display:inline-block;border:1.5px dashed #ffd84d;border-radius:6px;padding:4px 10px;margin:6px auto 8px;font-weight:950;letter-spacing:.08em;font-size:13px;color:#fff}" +
      ".se-copy{color:#c8c4ce;max-width:100%;margin:4px auto 10px;line-height:1.35;font-size:11px}" +
      ".se-cta{display:block;width:100%;border:0;border-radius:8px;padding:9px 12px;background:linear-gradient(135deg,#ff303d,#a90011);color:#fff;font-size:12px;font-weight:900;cursor:pointer;box-sizing:border-box;text-decoration:none}" +
      ".se-secondary{display:block;width:100%;margin-top:7px;padding:9px 12px;border:1px solid #49434e;border-radius:8px;background:#17151d;color:#fff;font-size:12px;font-weight:800;cursor:pointer;box-sizing:border-box}" +
      ".se-small{font-size:10px;color:#9994a2;margin-top:8px;line-height:1.3}.se-links{display:flex;gap:8px;justify-content:center;flex-wrap:wrap;margin-top:8px}.se-links a{color:#ff8c95;font-weight:800;text-decoration:none;font-size:11px}" +
      ".se-welcome .se-art{height:52px}.se-welcome .se-bot{font-size:36px}.se-welcome .se-art img{height:52px}.se-card a.se-cta{text-decoration:none;box-sizing:border-box}" +
      /* Phones: slightly wider usable width, still compact height */
      "@media (max-width:480px){" +
        ".se-overlay{padding:10px;align-items:flex-end}" +
        ".se-card{width:min(100%,calc(100vw - 20px));max-height:min(78vh,520px);border-radius:14px 14px 10px 10px;padding:14px 14px 16px;margin-bottom:env(safe-area-inset-bottom,0)}" +
        ".se-art{height:56px}.se-art img{height:56px;width:min(120px,65%)}.se-bot{font-size:38px}" +
        ".se-title{font-size:16px}.se-offer{font-size:15px}.se-code{font-size:12px;padding:4px 9px}" +
        ".se-copy{font-size:11px}.se-cta,.se-secondary{padding:10px 12px;font-size:13px}" +
      "}" +
      /* Large desktop: keep card small, never balloon */
      "@media (min-width:900px){" +
        ".se-card{width:min(280px,28vw)}" +
        ".se-art{height:56px}.se-art img{height:56px;width:min(120px,60%)}" +
        ".se-title{font-size:16px}.se-offer{font-size:14px}" +
      "}";
    document.head.appendChild(style);
  }
  function remove(id) { var el = $(id); if (el) el.remove(); }
  function showOffer(afterClose) {
    remove("siftahOfferPopup");
    var overlay = document.createElement("div");
    overlay.id = "siftahOfferPopup";
    overlay.className = "se-overlay";
    overlay.innerHTML =
      '<section class="se-card" role="dialog" aria-modal="true" aria-labelledby="seOfferTitle">' +
        '<button class="se-close" id="seOfferClose" aria-label="Close offer">×</button>' +
        '<div class="se-art"><img src="./promo-robot.svg" alt="Siftah robot mascot"></div>' +
        '<div class="se-kicker">Looters Computas presents</div>' +
        '<h2 class="se-title" id="seOfferTitle"><span>Siftah Mobile</span><br>Power up your ideas</h2>' +
        '<div class="se-offer">GET 10% OFF CREDITS</div>' +
        '<div class="se-code">SIFTAH10</div>' +
        '<p class="se-copy">Top up Credits for chat, Dexter coding, and Da Vinci creates.</p>' +
        '<a class="se-cta" href="' + CREDIT_URL + '">Buy Credits · 10% off</a>' +
        '<div class="se-small">Code SIFTAH10 at checkout. Eligible packages only.</div>' +
      '</section>';
    document.body.appendChild(overlay);
    $("seOfferClose").onclick = function () { remove("siftahOfferPopup"); if (afterClose) afterClose(); };
    overlay.addEventListener("click", function (e) { if (e.target === overlay) { remove("siftahOfferPopup"); if (afterClose) afterClose(); } });
  }
  function showWelcome() {
    if ($("siftahWelcomePopup")) return;
    var overlay = document.createElement("div");
    overlay.id = "siftahWelcomePopup";
    overlay.className = "se-overlay";
    overlay.innerHTML =
      '<section class="se-card se-welcome" role="dialog" aria-modal="true" aria-labelledby="seWelcomeTitle">' +
        '<button class="se-close" id="seWelcomeClose" aria-label="Close welcome">×</button>' +
        '<div class="se-art"><img src="./promo-robot.svg" alt="Siftah robot mascot"></div>' +
        '<div class="se-kicker">Welcome to the Looters community</div>' +
        '<h2 class="se-title" id="seWelcomeTitle">Sign in to unlock <span>everything</span></h2>' +
        '<p class="se-copy">Join for Siftah Message, Musik, Arcade, Marketplace and more.</p>' +
        '<a class="se-cta" href="' + LOGIN + '">Sign in / Sign up</a>' +
        '<button class="se-secondary" id="seStartTrial" type="button">Start free trial</button>' +
        '<div class="se-small">Same Looters account across the site. Email sign-up supports Proton Mail.</div>' +
      '</section>';
    document.body.appendChild(overlay);
    $("seWelcomeClose").onclick = function () { remove("siftahWelcomePopup"); };
    overlay.addEventListener("click", function (e) { if (e.target === overlay) remove("siftahWelcomePopup"); };
    $("seStartTrial").onclick = async function () {
      this.disabled = true; this.textContent = "Starting…";
      try {
        if (window.siftahAccess && window.siftahAccess.startGuest) await window.siftahAccess.startGuest();
        if (window.siftahAccess && window.siftahAccess.refresh) await window.siftahAccess.refresh();
        remove("siftahWelcomePopup");
        if (typeof window.showToast === "function") window.showToast("Your Siftah guest trial is ready.");
      } catch (error) {
        this.disabled = false; this.textContent = "Start free trial";
        if (typeof window.showToast === "function") window.showToast(error.message || "Guest trial could not start.");
      }
    };
  }
  function wireSettings() {
    var trial = $("btnStartTrial");
    if (trial && !trial.__seWired) {
      trial.__seWired = true;
      trial.addEventListener("click", async function () {
        trial.disabled = true;
        try {
          if (window.siftahAccess && window.siftahAccess.startGuest) await window.siftahAccess.startGuest();
          if (window.siftahAccess && window.siftahAccess.refresh) await window.siftahAccess.refresh();
          if (typeof window.showToast === "function") window.showToast("Your guest trial is ready.");
        } catch (e) {
          if (typeof window.showToast === "function") window.showToast(e.message || "Trial could not start.");
        } finally { trial.disabled = false; }
      });
    }
  }
  async function boot() {
    addStyle(); wireSettings();
    var state = null;
    try {
      if (window.siftahAccess && window.siftahAccess.ready) state = await window.siftahAccess.ready;
      else if (window.siftahAccess && window.siftahAccess.refresh) state = await window.siftahAccess.refresh();
    } catch (e) {}
    showOffer(function () { if (!state || state.mode !== "account") showWelcome(); });
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", function () { setTimeout(boot, 900); });
  else setTimeout(boot, 900);
})();
