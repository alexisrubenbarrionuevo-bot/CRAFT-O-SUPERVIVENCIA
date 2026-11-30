// Fondo del título: cielo estrellado sutil detrás del menú (se oculta al jugar).
// Seguro: si el menú no existe o el juego arranca, no hace nada.
(function () {
  let cv = null, raf = 0;
  function ensure() {
    const menu = document.getElementById("menu");
    if (!menu || cv) return;
    cv = document.createElement("canvas");
    cv.id = "menuPlanetBg";
    cv.style.cssText = "position:fixed;inset:0;z-index:-1;pointer-events:none;";
    document.body.prepend(cv);
    draw();
  }
  function draw() {
    try {
      const menu = document.getElementById("menu");
      const visible = menu && !menu.hidden;
      if (cv) cv.style.display = visible ? "block" : "none";
      if (!visible) { raf = requestAnimationFrame(draw); return; }
      const w = (cv.width = window.innerWidth), h = (cv.height = window.innerHeight);
      const g = cv.getContext("2d");
      const grad = g.createLinearGradient(0, 0, 0, h);
      grad.addColorStop(0, "#04060f"); grad.addColorStop(0.6, "#0a1030"); grad.addColorStop(1, "#1a0f2e");
      g.fillStyle = grad; g.fillRect(0, 0, w, h);
      // estrellas fijas (semilla simple para no parpadear)
      let s = 1234567;
      const rnd = () => (s = (s * 1103515245 + 12345) & 0x7fffffff) / 0x7fffffff;
      g.fillStyle = "#fff";
      for (let i = 0; i < 160; i++) {
        const x = rnd() * w, y = rnd() * h * 0.85, r = rnd() < 0.9 ? 1 : 2;
        g.globalAlpha = 0.25 + rnd() * 0.65;
        g.fillRect(x, y, r, r);
      }
      g.globalAlpha = 1;
      // planeta rojo al fondo
      const px = w * 0.82, py = h * 0.24, pr = Math.min(w, h) * 0.11;
      const pg = g.createRadialGradient(px - pr * 0.4, py - pr * 0.4, pr * 0.1, px, py, pr);
      pg.addColorStop(0, "#ff8a6a"); pg.addColorStop(0.55, "#c0392b"); pg.addColorStop(1, "#5d130c");
      g.fillStyle = pg;
      g.beginPath(); g.arc(px, py, pr, 0, 7); g.fill();
    } catch (e) {}
    raf = requestAnimationFrame(draw);
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", ensure);
  else ensure();
})();
