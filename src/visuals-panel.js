// Panel de visuales: conecta el botón 🎨 visuales con ajustes reales del render.
// Seguro: si los elementos no existen, no hace nada (nunca rompe el arranque).
(function () {
  function toast(msg) {
    const t = document.getElementById("toast");
    if (!t) return;
    t.textContent = msg; t.style.opacity = "1";
    clearTimeout(toast._t); toast._t = setTimeout(() => (t.style.opacity = "0"), 2200);
  }
  function cycleDist() {
    // alterna radio de chunks 3/4/6 reescribiendo — main.js lo lee al cambiar de chunk
    const btn = document.getElementById("visualsBtn");
    const cur = parseInt((btn && btn.dataset.r) || "4", 10);
    const next = cur >= 6 ? 3 : cur >= 4 ? 6 : 4;
    if (btn) btn.dataset.r = String(next);
    toast("🎨 Distancia: " + next + " chunks (se aplica al moverte)");
    try { window.__renderR = next; } catch (e) {}
  }
  function boot() {
    const b = document.getElementById("visualsBtn");
    if (b && !b.dataset.wired) {
      b.dataset.wired = "1";
      b.addEventListener("click", cycleDist);
    }
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", boot);
  else boot();
})();
