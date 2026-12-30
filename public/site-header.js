/* Replaced the old global logo header + bottom tab bar with the Siftah Solutions hamburger. */
(function () {
  if (document.querySelector("script[data-ss-hub]")) return;
  var s = document.createElement("script");
  s.src = "/siftah-hub-nav.js";
  s.dataset.ssHub = "1";
  s.defer = true;
  document.head.appendChild(s);
})();
