/* Siftah welcome / trial helpers. Discount overlay disabled. */
(function () {
  "use strict";
  var $ = function (id) { return document.getElementById(id); };
  var LOGIN = "/login?callbackURL=%2Fsiftah%2F";

  function remove(id) {
    var el = $(id);
    if (el) el.remove();
  }

  /** Discount / promo overlay is turned off for now. */
  function showOffer(_afterClose) {
    remove("siftahOfferPopup");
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
        } finally {
          trial.disabled = false;
        }
      });
    }
  }

  function boot() {
    wireSettings();
    // Explicitly clear any leftover promo markup from a previous visit
    remove("siftahOfferPopup");
    remove("siftahWelcomePopup");
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", function () {
      setTimeout(boot, 200);
    });
  } else {
    setTimeout(boot, 200);
  }

  // Expose no-ops so older callers don't break
  window.siftahEngagement = {
    showOffer: showOffer,
    showWelcome: function () {},
    dismiss: function () {
      remove("siftahOfferPopup");
      remove("siftahWelcomePopup");
    },
  };
})();
