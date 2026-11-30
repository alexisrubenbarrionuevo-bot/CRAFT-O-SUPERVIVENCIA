// Sala LAN (hasta 5 jugadores): lobby multijugador en la misma red.
// Uno crea la sala y comparte el código; los demás se unen con ese código.
// Reutiliza src/net.js (hello/welcome, salas, chat y presencia del server-plugin).
import { connectNet } from './net.js';

const MAX_LAN = 5;
const $ = (id) => document.getElementById(id);

let net = null;
let room = { id: 0, pass: '' }; // sala LAN actual (0 = ninguna)
let members = new Map(); // connId -> nombre
let myId = null;
let headcount = 1;
let amHost = false; // yo creé la sala: reenvío el tipo de juego a quien entre
let hostId = null; // connId del anfitrión: solo él puede cambiar el tipo de juego
// Tipos de juego LAN: el tipo viaja como tag emoji al final del nombre de la
// sala (el servidor no guarda nada extra) y se sincroniza con /juego por chat.
const LAN_GAMES = [
  { id: 'craft', icon: '🛠', name: 'Craft · construir juntos' },
  { id: 'zs', icon: '⚔', name: 'Supervivencia Zombi · horda' },
  { id: 'dig', icon: '⛏', name: 'Excavar · pozo' },
  { id: 'ride', icon: '🐎', name: 'Monturas' },
];
let lanGame = 'craft';
function gameById(id) { return LAN_GAMES.find((g) => g.id === id) || LAN_GAMES[0]; }
function gameByIcon(icon) { return LAN_GAMES.find((g) => g.icon === icon) || null; }
function gameFromName(nm) {
  const m = String(nm || '').match(/(🛠|⚔|⛏|🐎)\s*$/);
  return m ? gameByIcon(m[1]) : null;
}
function fillGameSelects() {
  for (const selId of ['lanGameSelect', 'lanGameRoom']) {
    const sel = $(selId);
    if (!sel || sel.options.length) continue;
    for (const g of LAN_GAMES) {
      const o = document.createElement('option');
      o.value = g.id;
      o.textContent = g.icon + ' ' + g.name;
      sel.appendChild(o);
    }
  }
}
function setGame(id, who) {
  const g = gameById(id);
  lanGame = g.id;
  if ($('lanGameSelect')) $('lanGameSelect').value = g.id;
  if ($('lanGameRoom')) $('lanGameRoom').value = g.id;
  if (who) addSys('🎮 ' + who + ' puso el juego: ' + g.icon + ' ' + g.name);
}
function broadcastGame() {
  try { net && room.id > 0 && net.sendChat('/juego ' + lanGame); } catch (e) {}
}

function cleanName(v) {
  const s = String(v == null ? '' : v).slice(0, 16).trim();
  return s || 'Jugador';
}

function myName() {
  const a = $('lanNameInput') && $('lanNameInput').value.trim();
  if (a) return cleanName(a);
  const b = $('nameInput') && $('nameInput').value.trim();
  return cleanName(b || 'Jugador');
}

function setStatus(msg) {
  const el = $('lanStatus');
  if (!el) return;
  if (!msg) { el.hidden = true; el.textContent = ''; return; }
  el.hidden = false;
  el.textContent = msg;
}

function esc(s) { return String(s == null ? '' : s); }

function showSetup() {
  if ($('lanSetup')) $('lanSetup').hidden = false;
  if ($('lanRoomView')) $('lanRoomView').hidden = true;
}

function showRoomView() {
  if ($('lanSetup')) $('lanSetup').hidden = true;
  if ($('lanRoomView')) $('lanRoomView').hidden = false;
  if ($('lanCodeBig')) $('lanCodeBig').textContent = room.id > 0 ? String(room.id) : '–';
  fillGameSelects();
  if ($('lanGameRoom')) {
    $('lanGameRoom').value = lanGame;
    // Solo quien creó la sala puede cambiar el juego; los demás lo ven fijo.
    $('lanGameRoom').disabled = !amHost;
    $('lanGameRoom').title = amHost ? '' : 'Solo quien creó la sala puede cambiar el juego';
  }
  renderRoster();
}

function renderRoster() {
  const ul = $('lanRoster');
  const count = $('lanCount');
  if (count) count.textContent = Math.max(members.size, Math.min(headcount, MAX_LAN)) + '/' + MAX_LAN;
  if (!ul) return;
  ul.textContent = '';
  if (members.size === 0) {
    const li = document.createElement('li');
    li.className = 'lanEmpty';
    li.textContent = 'Esperando jugadores… comparte el código.';
    ul.appendChild(li);
  }
  for (const [, name] of members) {
    const li = document.createElement('li');
    li.textContent = '● ' + name;
    ul.appendChild(li);
  }
  const extra = Math.max(0, headcount - members.size);
  if (extra > 0) {
    const li = document.createElement('li');
    li.className = 'lanExtra';
    li.textContent = '+' + extra + ' más en la sala';
    ul.appendChild(li);
  }
}

function addChat(name, text, mine) {
  const log = $('lanChatLog');
  if (!log) return;
  const div = document.createElement('div');
  div.className = mine ? 'mine' : '';
  const b = document.createElement('b');
  b.textContent = mine ? 'Tú' : esc(name);
  div.appendChild(b);
  div.appendChild(document.createTextNode(': ' + esc(text)));
  log.appendChild(div);
  while (log.children.length > 60) log.removeChild(log.firstChild);
  log.scrollTop = log.scrollHeight;
}

function addSys(text) {
  const log = $('lanChatLog');
  if (!log) return;
  const div = document.createElement('div');
  div.className = 'sys';
  div.textContent = esc(text);
  log.appendChild(div);
  log.scrollTop = log.scrollHeight;
}

function ensureNet() {
  if (net) return net;
  net = connectNet({
    getName: () => myName(),
    getRoom: () => ({ id: room.id | 0, pass: String(room.pass || '') }),
    onStatus: (s) => {
      if (String(s).indexOf('offline') === 0 && room.id > 0) setStatus('Sin conexión — reintentando…');
    },
    onWelcome: () => {
      myId = net.myId();
      try { headcount = net.roomInfo().members || 1; } catch (e) { headcount = 1; }
      members.clear();
      if (room.id > 0) {
        members.set(String(myId), myName() + ' (tú)');
        setStatus('');
        showRoomView();
        if (amHost) { hostId = String(myId); broadcastGame(); } // el anfitrión impone su tipo al entrar
      } else {
        showSetup();
      }
      refreshList();
    },
    onJoin: (m) => {
      if (room.id <= 0) return;
      headcount = Math.min(MAX_LAN, headcount + 1);
      members.set(String(m.id), cleanName(m.name));
      renderRoster();
      addSys(cleanName(m.name) + ' se unió (' + Math.min(headcount, MAX_LAN) + '/' + MAX_LAN + ')');
      if (amHost) broadcastGame(); // el que entra necesita saber a qué se juega
    },
    onLeave: (m) => {
      if (room.id <= 0) return;
      headcount = Math.max(1, headcount - 1);
      const nm = members.get(String(m.id)) || 'Alguien';
      members.delete(String(m.id));
      renderRoster();
      addSys(nm + ' salió');
      if (hostId && String(m.id) === String(hostId) && !amHost)
        addSys('El anfitrión salió — el tipo de juego ya no cambiará.');
    },
    onChat: (m) => {
      if (room.id <= 0) return;
      // comando interno de tipo de juego (no se muestra como chat):
      // solo vale el que mande el anfitrión; el resto se ignora.
      const gm = String(m.text || '').match(/^\/juego\s+(\w+)\s*$/);
      if (gm && LAN_GAMES.some((g) => g.id === gm[1])) {
        const sid = String(m.id);
        if (sid === String(myId)) return; // eco propio
        if (amHost) return; // el anfitrión no acepta órdenes de nadie
        if (!hostId) hostId = sid; // el primer /juego tras entrar lo manda el anfitrión
        if (sid !== String(hostId)) return; // otro invitado intentando cambiarlo: ignorar
        setGame(gm[1], cleanName(m.name));
        return;
      }
      addChat(m.name, m.text, String(m.id) === String(myId));
    },
    onNotice: (t) => setStatus(t),
    onFull: () => {
      room = { id: 0, pass: '' };
      setStatus('La sala está llena (' + MAX_LAN + '/' + MAX_LAN + ') — prueba con otra.');
      showSetup();
      refreshList();
    },
    onDenied: (reason) => {
      room = { id: 0, pass: '' };
      setStatus(reason === 'wrong-password' ? '🔒 Contraseña incorrecta' : 'Esa sala ya no existe');
      showSetup();
      refreshList();
    },
    onJoinFailed: () => setStatus('No se pudo entrar — intenta de nuevo'),
  });
  return net;
}

async function refreshList() {
  const box = $('lanList');
  if (!box) return;
  let n;
  try { n = ensureNet(); } catch (e) { return; }
  box.textContent = '';
  const loading = document.createElement('div');
  loading.className = 'lanEmpty';
  loading.textContent = 'Buscando salas…';
  box.appendChild(loading);
  try {
    const rooms = await n.listRooms();
    box.textContent = '';
    const lan = (rooms || []).filter((r) => (r.max | 0) <= MAX_LAN);
    if (lan.length === 0) {
      const d = document.createElement('div');
      d.className = 'lanEmpty';
      d.textContent = 'No hay salas LAN abiertas. ¡Crea la tuya!';
      box.appendChild(d);
      return;
    }
    for (const r of lan) {
      const row = document.createElement('div');
      row.className = 'lanRoomRow';
      const info = document.createElement('div');
      const b = document.createElement('b');
      b.textContent = (r.locked ? '🔒 ' : '📡 ') + esc(r.name);
      info.appendChild(b);
      const g = gameFromName(r.name);
      const sm = document.createElement('small');
      sm.textContent = 'Código ' + r.id + ' · ' + r.members + '/' + r.max + (g ? ' · ' + g.icon + ' ' + g.name : '');
      info.appendChild(sm);
      const btn = document.createElement('button');
      btn.className = 'ghost';
      btn.textContent = 'Unirse';
      btn.title = 'Unirse a la sala ' + r.id;
      btn.addEventListener('click', () => {
        if ($('lanCodeInput')) $('lanCodeInput').value = String(r.id);
        if (g) setGame(g.id); // la sala ya dice a qué se juega
        if (r.locked) {
          setStatus('Esa sala tiene contraseña — escríbela y pulsa Unirse.');
          if ($('lanJoinPassInput')) $('lanJoinPassInput').focus();
        } else {
          if ($('lanJoinPassInput')) $('lanJoinPassInput').value = '';
          joinRoom();
        }
      });
      row.appendChild(info);
      row.appendChild(btn);
      box.appendChild(row);
    }
  } catch (e) {
    box.textContent = '';
    const d = document.createElement('div');
    d.className = 'lanEmpty';
    d.textContent = 'Sin conexión — se reintentará solo.';
    box.appendChild(d);
  }
}

async function createRoom() {
  fillGameSelects();
  setGame(($('lanGameSelect') && $('lanGameSelect').value) || 'craft');
  const g = gameById(lanGame);
  let nm = cleanName(($('lanRoomNameInput') && $('lanRoomNameInput').value) || ('Sala LAN de ' + myName())).slice(0, 24);
  if (!gameFromName(nm)) nm = (nm + ' ' + g.icon).slice(0, 24); // tag visible en la lista
  const pass = String(($('lanPassInput') && $('lanPassInput').value) || '');
  let n;
  try { n = ensureNet(); } catch (e) { setStatus('Sin conexión — intenta de nuevo'); return; }
  setStatus('Creando sala LAN para ' + MAX_LAN + '…');
  try {
    const r = await n.createRoom(nm, pass, MAX_LAN);
    if (!r || r.err) {
      setStatus(r && r.err === 'rooms-full' ? 'No hay hueco para más salas — prueba más tarde.'
        : r && r.err === 'slow-down' ? 'Espera unos segundos y reintenta.'
        : 'No se pudo crear la sala.');
      return;
    }
    room = { id: r.id | 0, pass };
    amHost = true;
    members.clear();
    headcount = 1;
    if ($('lanChatLog')) $('lanChatLog').textContent = '';
    addSys('Sala creada. ¡Comparte el código ' + room.id + '!');
    n.joinRoom(room.id, pass);
    setStatus('Entrando en la sala…');
  } catch (e) {
    setStatus('Sin conexión — se reintentará solo.');
  }
}

function joinRoom() {
  const code = parseInt(String(($('lanCodeInput') && $('lanCodeInput').value) || '').trim(), 10);
  if (!(code >= 1 && code <= 16)) { setStatus('Código inválido — usa un número del 1 al 16.'); return; }
  const pass = String(($('lanJoinPassInput') && $('lanJoinPassInput').value) || '');
  fillGameSelects();
  // por código no se ve el tag: vale lo elegido en el selector (o lo de la lista)
  if ($('lanGameSelect') && $('lanGameSelect').value) setGame($('lanGameSelect').value);
  amHost = false;
  let n;
  try { n = ensureNet(); } catch (e) { setStatus('Sin conexión — intenta de nuevo'); return; }
  room = { id: code, pass };
  members.clear();
  headcount = 1;
  hostId = null; // se aprende con el primer /juego del anfitrión
  if ($('lanChatLog')) $('lanChatLog').textContent = '';
  n.joinRoom(code, pass);
  setStatus('Entrando en la sala ' + code + '…');
}

function leaveRoom() {
  try { net && net.disconnect(); } catch (e) {}
  net = null;
  room = { id: 0, pass: '' };
  amHost = false;
  hostId = null;
  members.clear();
  myId = null;
  headcount = 1;
  setStatus('');
  showSetup();
  refreshList();
}

function sendChat() {
  const inp = $('lanChatInput');
  if (!inp || !net || room.id <= 0) return;
  const t = inp.value.trim().slice(0, 200);
  if (!t) return;
  try {
    if (net.sendChat(t)) inp.value = '';
  } catch (e) {}
}

function openPanel() {
  const p = $('lanPanel');
  if (!p) return;
  fillGameSelects();
  if ($('lanGameSelect')) $('lanGameSelect').value = lanGame;
  if ($('lanNameInput') && !$('lanNameInput').value) {
    const n0 = $('nameInput') && $('nameInput').value.trim();
    if (n0) $('lanNameInput').value = n0;
  }
  p.hidden = false;
  try { ensureNet(); } catch (e) {}
  if (room.id > 0) { setStatus(''); showRoomView(); }
  else { showSetup(); refreshList(); }
}

function closePanel() {
  const p = $('lanPanel');
  if (p) p.hidden = true;
}

function wire() {
  if ($('lanMenuBtn')) $('lanMenuBtn').addEventListener('click', openPanel);
  if ($('playLanBtn')) $('playLanBtn').addEventListener('click', () => {
    const pp = $('playPanel');
    if (pp) pp.hidden = true;
    openPanel();
  });
  if ($('lanXBtn')) $('lanXBtn').addEventListener('click', closePanel);
  if ($('lanCreateBtn')) $('lanCreateBtn').addEventListener('click', createRoom);
  if ($('lanJoinBtn')) $('lanJoinBtn').addEventListener('click', joinRoom);
  if ($('lanRefreshBtn')) $('lanRefreshBtn').addEventListener('click', refreshList);
  if ($('lanLeaveBtn')) $('lanLeaveBtn').addEventListener('click', leaveRoom);
  if ($('lanChatSendBtn')) $('lanChatSendBtn').addEventListener('click', sendChat);
  if ($('lanGameSelect')) $('lanGameSelect').addEventListener('change', (e) => setGame(e.target.value));
  if ($('lanGameRoom')) $('lanGameRoom').addEventListener('change', (e) => {
    if (!amHost) { e.target.value = lanGame; return; } // invitados: solo mirar
    setGame(e.target.value); broadcastGame();
  });
  if ($('lanPlayBtn')) $('lanPlayBtn').addEventListener('click', () => {
    const g = gameById(lanGame);
    try {
      if (window.__game && window.__game.start) {
        closePanel();
        window.__game.start(g.id);
      } else setStatus('El núcleo aún carga — espera unos segundos.');
    } catch (e) { setStatus('No se pudo arrancar el juego.'); }
  });
  if ($('lanCopyBtn')) $('lanCopyBtn').addEventListener('click', async () => {
    const code = String(room.id);
    try { await navigator.clipboard.writeText(code); setStatus('Código ' + code + ' copiado — pásalo a tus amigos.'); }
    catch (e) { setStatus('Código de sala: ' + code); }
  });
  if ($('lanCodeInput')) $('lanCodeInput').addEventListener('keydown', (e) => {
    if (e.key === 'Enter') joinRoom();
  });
  if ($('lanChatInput')) $('lanChatInput').addEventListener('keydown', (e) => {
    if (e.key === 'Enter') sendChat();
  });
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && $('lanPanel') && !$('lanPanel').hidden && room.id <= 0) closePanel();
  });
}

if (document.readyState !== 'loading') wire();
else document.addEventListener('DOMContentLoaded', wire);

window.lanRoom = { open: openPanel, close: closePanel, refresh: refreshList };
