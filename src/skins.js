// Galería de skins del jugador: 12 aspectos pixel-art dibujados en canvas,
// con vista previa, guardado local y API para el juego (window.playerSkin).
// Independiente del núcleo 3D: dibuja vista frontal estilo muñeco de papel.

export const SKINS = [
  { id: 'steve', name: 'Steve', desc: 'El clásico: camiseta turquesa y vaqueros.', skin: '#c98d64', hair: '#2e2118', hairStyle: 'flat', shirt: '#12a5a5', sleeves: '#12a5a5', pants: '#3b4fd8', boots: '#5a5a5a', eye: '#2a4bd7' },
  { id: 'alex', name: 'Alex', desc: 'Pelo naranja, camiseta verde y botas altas.', skin: '#dba377', hair: '#c2571b', hairStyle: 'flat', shirt: '#4f9e3f', sleeves: '#4f9e3f', pants: '#6b6b6b', boots: '#7a3b1e', eye: '#2a7a2a' },
  { id: 'guerrero', name: 'Guerrero', desc: 'Armadura de hierro con casco. Listo para la horda.', skin: '#c98d64', hair: '#8a8f96', hairStyle: 'helmet', shirt: '#9aa0a8', sleeves: '#7c828a', pants: '#6e747c', boots: '#3f434a', eye: '#1e3fd7', armor: true },
  { id: 'exploradora', name: 'Exploradora', desc: 'Capucha del bosque, ligera y silenciosa.', skin: '#dba377', hair: '#2e5b2e', hairStyle: 'hood', shirt: '#3f7d44', sleeves: '#356b39', pants: '#5a4a2e', boots: '#4a3a22', eye: '#1e5b1e' },
  { id: 'cleriga', name: 'Clériga', desc: 'Túnica blanca con ribete dorado. Cura a tu equipo.', skin: '#e8b88a', hair: '#d8c27a', hairStyle: 'flat', shirt: '#f2ede0', sleeves: '#e4d9c2', pants: '#f2ede0', boots: '#b8912a', eye: '#7a5b1e' },
  { id: 'nigromante', name: 'Nigromante', desc: 'Túnica violeta oscura. Levanta a los muertos.', skin: '#b08a6a', hair: '#1e1428', hairStyle: 'hood', shirt: '#2e1e4e', sleeves: '#241840', pants: '#1e1428', boots: '#141020', eye: '#c22' },
  { id: 'minero', name: 'Minero', desc: 'Casco con lámpara y camisa de faena.', skin: '#c98d64', hair: '#e8b800', hairStyle: 'helmetLamp', shirt: '#2a5bd7', sleeves: '#2a5bd7', pants: '#4a3a2e', boots: '#3a3a3a', eye: '#222' },
  { id: 'aldeano', name: 'Aldeano', desc: 'Túnica verde de la aldea. ¡Hmm!', skin: '#c98d64', hair: '#4a5b2e', hairStyle: 'flat', shirt: '#3f7d2e', sleeves: '#356b26', pants: '#5b4a2e', boots: '#4a3a22', eye: '#2a5b2e', bigNose: true },
  { id: 'zombi', name: 'Zombi', desc: 'Piel podrida y camisa rota. Únete a la horda.', skin: '#4f9e5a', hair: '#2e5b33', hairStyle: 'flat', shirt: '#12a5a5', sleeves: '#0e8484', pants: '#33336b', boots: '#2a2a2a', eye: '#3b2e6b', torn: true },
  { id: 'creeper', name: 'Creeper', desc: 'Verde moteado. Sssss… ¡boom!', skin: '#5aba3f', hair: '#5aba3f', hairStyle: 'none', shirt: '#5aba3f', sleeves: '#4da337', pants: '#4da337', boots: '#3d8230', eye: '#111', overlay: 'creeper', spots: true },
  { id: 'ender', name: 'Ender', desc: 'Negro como el Vacío, ojos púrpura.', skin: '#161616', hair: '#161616', hairStyle: 'none', shirt: '#161616', sleeves: '#101010', pants: '#101010', boots: '#0a0a0a', eye: '#d855ff', overlay: 'ender' },
  { id: 'dorado', name: 'Dorado', desc: 'Armadura de oro completa. Brilla en la oscuridad.', skin: '#c98d64', hair: '#e8c832', hairStyle: 'helmet', shirt: '#f2d54a', sleeves: '#d8b82e', pants: '#d8b82e', boots: '#8a6d1e', eye: '#1e3fd7', armor: true },
];

const LS_KEY = 'czs.skin.v1';

function shade(hex, f) {
  const n = parseInt(hex.slice(1), 16);
  const r = Math.max(0, Math.min(255, Math.round(((n >> 16) & 255) * f)));
  const g = Math.max(0, Math.min(255, Math.round(((n >> 8) & 255) * f)));
  const b = Math.max(0, Math.min(255, Math.round((n & 255) * f)));
  return 'rgb(' + r + ',' + g + ',' + b + ')';
}

// Dibuja la vista frontal (rejilla 16x32) en un canvas. scale = px por píxel.
export function drawSkin(def, canvas, scale) {
  const W = 16, H = 32;
  canvas.width = W * scale;
  canvas.height = H * scale;
  const c = canvas.getContext('2d');
  c.imageSmoothingEnabled = false;
  const px = (x, y, w, h, col) => { c.fillStyle = col; c.fillRect(x * scale, y * scale, w * scale, h * scale); };
  const skinD = shade(def.skin, 0.82);

  // Piernas: pantalón (9) + botas (3)
  px(4, 20, 4, 9, def.pants); px(8, 20, 4, 9, shade(def.pants, 0.9));
  px(4, 29, 4, 3, def.boots); px(8, 29, 4, 3, shade(def.boots, 0.9));
  // Torso
  px(4, 8, 8, 12, def.shirt);
  px(9, 8, 3, 12, 'rgba(0,0,0,0.08)');
  if (def.armor) { px(4, 8, 8, 2, shade(def.shirt, 1.15)); px(4, 12, 8, 1, shade(def.shirt, 0.75)); }
  if (def.torn) { px(6, 14, 2, 2, skinD); px(9, 17, 1, 2, skinD); }
  // Brazos: manga (10) + manos (2)
  px(0, 8, 4, 10, def.sleeves); px(0, 18, 4, 2, def.skin);
  px(12, 8, 4, 10, shade(def.sleeves, 0.9)); px(12, 18, 4, 2, skinD);
  // Cabeza base
  px(4, 0, 8, 8, def.skin);
  px(10, 0, 2, 8, 'rgba(0,0,0,0.08)');
  // Moteado creeper / ender
  if (def.spots) {
    for (let y = 0; y < 32; y++) for (let x = 0; x < 16; x++) {
      if ((x * 7 + y * 13 + x * y) % 11 === 0) px(x, y, 1, 1, shade(def.skin, 0.72));
    }
    // repintar cara base para la cara del creeper
    px(4, 0, 8, 8, def.skin);
  }
  // Cara
  if (def.overlay === 'creeper') {
    px(5, 3, 2, 2, '#111'); px(9, 3, 2, 2, '#111');
    px(7, 4, 2, 3, '#111'); px(6, 6, 2, 2, '#111'); px(8, 6, 2, 2, '#111');
  } else if (def.overlay === 'ender') {
    px(5, 3, 2, 1, '#e88cff'); px(9, 3, 2, 1, '#e88cff');
    px(5, 4, 2, 1, '#7a2e8a'); px(9, 4, 2, 1, '#7a2e8a');
  } else {
    px(5, 3, 2, 1, '#fff'); px(9, 3, 2, 1, '#fff');
    px(6, 3, 1, 1, def.eye); px(9, 3, 1, 1, def.eye);
    px(7, 6, 2, 1, shade(def.skin, 0.6));
    if (def.bigNose) { px(7, 4, 2, 2, skinD); }
  }
  // Pelo / casco / capucha
  const hc = def.hair;
  if (def.hairStyle === 'flat') {
    px(4, 0, 8, 2, hc); px(4, 0, 1, 4, hc); px(11, 0, 1, 4, hc);
  } else if (def.hairStyle === 'hood') {
    px(4, 0, 8, 2, shade(hc, 1.1)); px(3, 0, 1, 8, hc); px(12, 0, 1, 8, hc); px(4, 0, 8, 1, shade(hc, 1.2));
  } else if (def.hairStyle === 'helmet' || def.hairStyle === 'helmetLamp') {
    px(4, 0, 8, 3, shade(hc, 1.05)); px(4, 0, 1, 5, hc); px(11, 0, 1, 5, hc); px(4, 3, 8, 1, shade(hc, 0.7));
    if (def.hairStyle === 'helmetLamp') { px(7, 1, 2, 2, '#fff6c9'); }
  }
}

export function getSkin(id) {
  return SKINS.find((s) => s.id === id) || SKINS[0];
}

export function currentSkin() {
  try {
    const id = localStorage.getItem(LS_KEY);
    if (id) return getSkin(id);
  } catch (e) {}
  return SKINS[0];
}

export function setSkin(id) {
  const def = getSkin(id);
  try { localStorage.setItem(LS_KEY, def.id); } catch (e) {}
  try { window.dispatchEvent(new CustomEvent('skin-change', { detail: def })); } catch (e) {}
  paintPaperDoll(def);
  syncSkinBtn(def);
  return def;
}

export function paintPaperDoll(def) {
  try {
    const doll = document.getElementById('paperDoll');
    if (!doll) return;
    def = def || currentSkin();
    // muñeco 96x132: dibujar a x4 (64x128) centrado
    const tmp = document.createElement('canvas');
    drawSkin(def, tmp, 4);
    const c = doll.getContext('2d');
    c.imageSmoothingEnabled = false;
    c.clearRect(0, 0, doll.width, doll.height);
    c.fillStyle = '#1c1c1c';
    c.fillRect(0, 0, doll.width, doll.height);
    c.drawImage(tmp, (doll.width - tmp.width) / 2, (doll.height - tmp.height) / 2);
  } catch (e) {}
}

export function syncSkinBtn(def) {
  try {
    const b = document.getElementById('skinBtn');
    if (b) b.textContent = (def || currentSkin()).name;
  } catch (e) {}
}

window.playerSkin = { list: SKINS, get: getSkin, current: currentSkin, set: setSkin, draw: drawSkin };
