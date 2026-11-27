// Panel "Elige tu skin": galería, vista previa y guardado (usa src/skins.js).
import { SKINS, drawSkin, currentSkin, setSkin, paintPaperDoll, syncSkinBtn } from './skins.js';

const $ = (id) => document.getElementById(id);
let previewId = null;

function preview(def) {
  previewId = def.id;
  const cv = $('skinPreview');
  if (cv) drawSkin(def, cv, 6);
  if ($('skinPrevName')) $('skinPrevName').textContent = def.name;
  if ($('skinPrevDesc')) $('skinPrevDesc').textContent = def.desc;
  document.querySelectorAll('#skinGrid .skinCell').forEach((el) => {
    el.classList.toggle('sel', el.dataset.skin === def.id);
  });
}

function buildGrid() {
  const g = $('skinGrid');
  if (!g || g.children.length) return;
  for (const def of SKINS) {
    const cell = document.createElement('button');
    cell.className = 'skinCell';
    cell.dataset.skin = def.id;
    cell.title = def.name + ' — ' + def.desc;
    const cv = document.createElement('canvas');
    drawSkin(def, cv, 3);
    cell.appendChild(cv);
    const nm = document.createElement('span');
    nm.textContent = def.name;
    cell.appendChild(nm);
    cell.addEventListener('click', () => preview(def));
    g.appendChild(cell);
  }
}

function openPanel() {
  const p = $('skinPanel');
  if (!p) return;
  buildGrid();
  preview(currentSkin());
  p.hidden = false;
}

function closePanel() {
  const p = $('skinPanel');
  if (p) p.hidden = true;
}

function wire() {
  buildGrid();
  preview(currentSkin());
  syncSkinBtn();
  paintPaperDoll();
  if ($('skinMenuBtn')) $('skinMenuBtn').addEventListener('click', openPanel);
  if ($('playSkinBtn')) $('playSkinBtn').addEventListener('click', () => {
    const pp = $('playPanel');
    if (pp) pp.hidden = true;
    openPanel();
  });
  const sb = $('skinBtn');
  if (sb) sb.addEventListener('click', () => {
    // el botón de Opciones muestra el actual; al pulsar abre la galería
    openPanel();
  });
  if ($('skinXBtn')) $('skinXBtn').addEventListener('click', closePanel);
  if ($('skinPickBtn')) $('skinPickBtn').addEventListener('click', () => {
    const def = setSkin(previewId || currentSkin().id);
    preview(def);
  });
  if ($('skinDiceBtn')) $('skinDiceBtn').addEventListener('click', () => {
    const def = SKINS[Math.floor(Math.random() * SKINS.length)];
    preview(setSkin(def.id));
  });
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && $('skinPanel') && !$('skinPanel').hidden) closePanel();
  });
  window.addEventListener('skin-change', () => { syncSkinBtn(); paintPaperDoll(); });
}

if (document.readyState !== 'loading') wire();
else document.addEventListener('DOMContentLoaded', wire);
