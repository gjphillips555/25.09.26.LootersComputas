/* Guests never see the plate or label makers. Blur the page until a session is confirmed. */
(function () {
  var style = document.createElement("style");
  style.textContent =
    "html:not([data-member='1']) body{filter:blur(12px);user-select:none;pointer-events:none}" +
    "#member-wall{position:fixed;inset:0;z-index:99999;display:grid;place-items:center;background:rgba(11,11,12,.62);color:#fff;font:900 13px/1.3 system-ui,sans-serif;letter-spacing:.16em;text-transform:uppercase;text-decoration:none;text-align:center;padding:24px}";
  document.documentElement.appendChild(style);

  function mount() {
    if (document.getElementById("member-wall")) return;
    var wall = document.createElement("a");
    wall.id = "member-wall";
    wall.href = "/login?callbackURL=" + encodeURIComponent(location.pathname + location.search);
    wall.textContent = "Sign up to view";
    document.documentElement.appendChild(wall);
  }
  if (document.body) mount();
  else document.addEventListener("DOMContentLoaded", mount);

  var headers = { accept: "application/json" };
  try {
    var token = sessionStorage.getItem("grok-auth.bearer-token");
    if (token) headers.Authorization = "Bearer " + token;
  } catch (e) {}

  fetch("/api/auth/get-session", { credentials: "same-origin", headers: headers, cache: "no-store" })
    .then(function (r) { return r.ok ? r.json() : null; })
    .then(function (data) {
      if (data && (data.user || (data.session && data.session.user))) {
        document.documentElement.setAttribute("data-member", "1");
        var wall = document.getElementById("member-wall");
        if (wall) wall.remove();
      }
    })
    .catch(function () {});
})();
