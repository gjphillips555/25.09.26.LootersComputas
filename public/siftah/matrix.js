(function () {
  var canvas = document.getElementById("matrixRain");
  if (!canvas) return;
  var ctx = canvas.getContext("2d");
  if (!ctx) return;
  var chars = "01アイウエオカキクケコ<>[]{}#%*+=-";
  var fontSize = 14;
  var drops = [];
  var reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  function resize() {
    var dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = Math.floor(window.innerWidth * dpr);
    canvas.height = Math.floor(window.innerHeight * dpr);
    canvas.style.width = window.innerWidth + "px";
    canvas.style.height = window.innerHeight + "px";
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    var cols = Math.max(8, Math.floor(window.innerWidth / fontSize));
    drops = [];
    for (var i = 0; i < cols; i++) drops.push({ x: i * fontSize, y: Math.random() * -window.innerHeight, speed: 1.4 + Math.random() * 2.6, glyph: chars[(Math.random() * chars.length) | 0] });
  }

  function frame() {
    var w = window.innerWidth;
    var h = window.innerHeight;
    ctx.fillStyle = "rgba(7,8,12,0.22)";
    ctx.fillRect(0, 0, w, h);
    if (!reduced) {
      ctx.font = fontSize + "px ui-monospace, SFMono-Regular, Menlo, Consolas, monospace";
      ctx.textBaseline = "top";
      for (var i = 0; i < drops.length; i++) {
        var d = drops[i];
        ctx.fillStyle = Math.random() > 0.82 ? "rgba(255,255,255,0.9)" : "rgba(227,18,27,0.72)";
        ctx.fillText(d.glyph, d.x, d.y);
        if (Math.random() < 0.08) d.glyph = chars[(Math.random() * chars.length) | 0];
        d.y += d.speed;
        if (d.y > h) {
          d.y = Math.random() * -80;
          d.speed = 1.4 + Math.random() * 2.6;
        }
      }
    }
    requestAnimationFrame(frame);
  }

  resize();
  window.addEventListener("resize", resize);
  frame();
})();
