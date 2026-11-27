// Multiplayer client: server-plugin socket, presence, shared edits, chat.
// All socket messages are small JSON. World edits are idempotent set-operations,
// so replays/duplicates converge safely.
export function connectNet(callbacks) {
  const cb = callbacks;
  let socket = null;
  let openedP = null;
  let selfId = null;
  let welcomed = false;
  let pendingJoins = [];
  let online = false;
  let stopped = false;
  let retryMs = 1000;
  let onlineCount = 1;
  let roomMax = 10;
  let syncing = false; // true while the initial shared-world snapshot is being applied
  let joinTimer = null; // re-hello watchdog: the server silently drops hellos
  let joinTarget = null; // that arrive within JOIN_MIN_MS of the last one {id, pass, tries}
  const curRoom = () => {
    try {
      const r = cb.getRoom && cb.getRoom();
      if (r && Number.isInteger(r.id) && r.id >= 0 && r.id <= 16) return { id: r.id, pass: String(r.pass == null ? "" : r.pass) };
    } catch (e) {}
    return { id: 0, pass: "" };
  };
  const snapArg = (off) => {
    const r = curRoom();
    return r.id > 0 ? (r.id + ":" + off) : String(off);
  };
  function badge() {
    cb.onStatus && cb.onStatus(online ? ("en línea · " + onlineCount) : "offline");
  }

  function openSocket() {
    if (stopped) return;
    let sock;
    try {
      sock = root.createServerSocket();
    } catch (e) {
      scheduleRetry();
      return;
    }
    socket = sock;
    openedP = null;
    try { openedP = sock.opened; if (openedP) openedP.catch(() => {}); } catch (e) {}
    try { sock.binaryType = "arraybuffer"; } catch (e) { /* ignore */ }

    sock.addEventListener("open", async () => {
      retryMs = 1000;
      const r = joinTarget || curRoom(); // a reconnect mid-switch resumes the pending room, not the old one
      try { sock.send(JSON.stringify({ t: "hello", name: cb.getName(), room: r.id, pass: r.pass })); } catch (e) { /* ignore */ }
      // pull this creation's shared snapshot (paginated, room-scoped)
      pullSnapshot(sock);
    });

    sock.addEventListener("message", (ev) => {
      if (typeof ev.data !== "string") return;
      let m;
      try { m = JSON.parse(ev.data); } catch (e) { return; }
      if (!m || typeof m.t !== "string") return;
      if (m.t === "welcome") {
        clearJoinWatch();
        joinTarget = null;
        selfId = String(m.id);
        online = true;
        onlineCount = Math.max(1, Number(m.online) || 1);
        roomMax = Number(m.max) >= 1 && Number(m.max) <= 10 ? Number(m.max) : 10;
        welcomed = true;
        // Server's count is authoritative; just replay notices/avatars for
        // joins that arrived before it (our own join is skipped).
        for (const j of pendingJoins) {
          if (String(j.id) === selfId) continue;
          cb.onJoin && cb.onJoin(j);
        }
        pendingJoins = [];
        badge();
        cb.onWelcome && cb.onWelcome();
      } else if (m.t === "edit") {
        if (selfId != null && m.id !== undefined && String(m.id) === String(selfId)) return; // own echo — local is exact; late echoes replant stale cells (ghost blocks)
        cb.onRemoteEdit && cb.onRemoteEdit(m.x, m.y, m.z, m.b);
      } else if (m.t === "pos") {
        if (String(m.id) === selfId) return;
        cb.onPos && cb.onPos(m);
      } else if (m.t === "join") {
        if (!welcomed) { pendingJoins.push(m); badge(); return; }
        if (String(m.id) === selfId) { onlineCount++; badge(); return; }
        onlineCount++;
        badge();
        cb.onJoin && cb.onJoin(m);
      } else if (m.t === "leave") {
        onlineCount = Math.max(1, onlineCount - 1);
        badge();
        cb.onLeave && cb.onLeave(m);
      } else if (m.t === "chat") {
        cb.onChat && cb.onChat(m);
      } else if (m.t === "heal") {
        cb.onHeal && cb.onHeal(m);
      } else if (m.t === "wand") {
        cb.onWand && cb.onWand(m);
      } else if (m.t === "down") {
        cb.onDown && cb.onDown(m);
      } else if (m.t === "up") {
        cb.onUp && cb.onUp(m);
      } else if (m.t === "revprog") {
        cb.onRevProg && cb.onRevProg(m);
      } else if (m.t === "revived") {
        cb.onRevived && cb.onRevived(m);
      } else if (m.t === "stats") {
        cb.onStats && cb.onStats(m);
      } else if (m.t === "ready") {
        cb.onReady && cb.onReady(m);
      } else if (m.t === "gift") {
        cb.onGift && cb.onGift(m);
      } else if (m.t === "full") {
        online = false;
        clearJoinWatch();
        joinTarget = null;
        badge();
        cb.onNotice && cb.onNotice("Este lugar está lleno (" + onlineCount + "/" + roomMax + ") — your edits stay local");
        cb.onFull && cb.onFull(m.room);
      } else if (m.t === "denied") {
        online = false;
        welcomed = false;
        clearJoinWatch();
        joinTarget = null;
        badge();
        cb.onDenied && cb.onDenied(m.reason === "wrong-password" ? "wrong-password" : "no-room");
        if (!cb.onDenied) cb.onNotice && cb.onNotice(m.reason === "wrong-password" ? "🔒 Wrong room password" : "Esa sala ya no existe");
      }
    });

    const onClose = (ev) => {
      if (sock !== socket) return;
      socket = null;
      syncing = false; // never let a dropped snapshot silence live edits
      const wasOnline = online;
      online = false;
      badge();
      if (wasOnline) cb.onNotice && cb.onNotice("Desconectado — jugando sin conexión");
      const code = ev && ev.code;
      // 4403 = embedded off-site (permanent), 4429 = quarantined (wait it out)
      if (code === 4403 || code === 4429) {
        cb.onNotice && cb.onNotice(code === 4403 ? "Online play only works on perchance.org" : "Servidor ocupado — jugando sin conexión");
        return;
      }
      scheduleRetry();
    };
    sock.addEventListener("close", onClose);

    // guard: if open never fires, the close handler still runs eventually
    if (sock.opened) sock.opened.catch(() => { /* close handler covers retry */ });
    if (sock.closed) sock.closed.then(onClose).catch(() => {});
  }

  function scheduleRetry() {
    if (stopped) return;
    const wait = retryMs + Math.random() * 500;
    retryMs = Math.min(30000, retryMs * 2);
    setTimeout(() => { if (!stopped && !socket) openSocket(); }, wait);
  }

  async function pullSnapshot(sock) {
    if (!sock || syncing) return;
    syncing = true;
    try {
      let off = 0;
      for (let page = 0; page < 64; page++) {
        const raw = await sock.rpc.snapshot(snapArg(off));
        const snap = JSON.parse(typeof raw === "string" ? raw : new TextDecoder().decode(raw));
        for (const e of snap.edits) cb.onRemoteEdit && cb.onRemoteEdit(e[0], e[1], e[2], e[3]);
        if (snap.next < 0) break;
        off = snap.next;
      }
    } catch (e) { /* snapshot failed — live updates still apply */ }
    syncing = false;
  }

  function send(obj) {
    if (!socket) return false;
    try { socket.send(JSON.stringify(obj)); return true; }
    catch (e) { return false; }
  }

  function clearJoinWatch() { if (joinTimer) { clearTimeout(joinTimer); joinTimer = null; } }
  function armJoinWatch() {
    // a dropped hello (JOIN_MIN_MS spam guard) gets no answer at all — so a
    // switch with no welcome in 2.5s is re-helloed (the guard has passed by
    // then). After 3 tries we give up and fall back to the old place.
    clearJoinWatch();
    joinTimer = setTimeout(() => {
      joinTimer = null;
      const t = joinTarget;
      if (!t || welcomed) return;
      if (!socket) { armJoinWatch(); return; } // offline — reconnect resumes it
      t.tries++;
      if (t.tries <= 2) {
        send({ t: "hello", name: cb.getName(), room: t.id | 0, pass: String(t.pass == null ? "" : t.pass) });
        armJoinWatch();
        return;
      }
      joinTarget = null;
      if ((t.id | 0) !== curRoom().id) { cb.onJoinFailed && cb.onJoinFailed(); }
      else { cb.onNotice && cb.onNotice("Aún conectando — intenta de nuevo"); }
    }, 2500);
  }

  openSocket();
  badge();

  return {
    // buildings only exist on the home seed: elsewhere edits stay local
    sendEdit(x, y, z, b) { if (cb.canShare && !cb.canShare()) return; send({ t: "edit", x, y: y, z, b }); },
    sendPos(x, y, z, yaw) { send({ t: "pos", x, y, z, yaw }); },
    sendChat(text) { return send({ t: "chat", text }); },
    sendHeal(x, y, z) { return send({ t: "heal", x, y, z }); },
    sendWand(x, y, z) { return send({ t: "wand", x, y, z }); },
    sendDown(x, y, z, out) { return send({ t: "down", x, y, z, out: out ? 1 : 0 }); },
    sendUp() { return send({ t: "up" }); },
    sendRevProg(target, prog) { return send({ t: "revprog", target, prog }); },
    sendRevived(target) { return send({ t: "revived", target }); },
    sendStats(kills, coins, cls, dust) { const o = { t: "stats", kills: kills | 0, coins: coins | 0, cls: String(cls || "") }; if (Number.isFinite(Number(dust))) o.dust = Math.max(0, Number(dust) | 0); return send(o); },
    sendReady(ready, cls) { return send({ t: "ready", ready: ready ? 1 : 0, cls: String(cls || "") }); },
    sendGift(target, kind, gift, n) { return send({ t: "gift", target: String(target == null ? "" : target).slice(0, 64), kind: String(kind || ""), gift: String(gift == null ? "" : gift).slice(0, 48), n: n | 0 }); }, // 🎁 share with others: items / gold / dust / crystals for one room-mate
    myId() { return selfId; },
    ready() { return openedP || Promise.reject(new Error("offline")); },
    isOnline() { return online; },
    isSyncing() { return syncing; },
    resync() { if (socket && online) pullSnapshot(socket); },
    roomInfo() { const r = curRoom(); return { id: r.id, max: roomMax, members: onlineCount, online }; },
    async listRooms() {
      if (!socket) throw new Error("offline");
      const raw = await socket.rpc.rooms("");
      return JSON.parse(typeof raw === "string" ? raw : new TextDecoder().decode(raw));
    },
    async createRoom(name, pass, max) {
      if (!socket) throw new Error("offline");
      const raw = await socket.rpc.create(JSON.stringify({ name, pass, max }));
      return JSON.parse(typeof raw === "string" ? raw : new TextDecoder().decode(raw));
    },
    async removeRoom(id) {
      if (!socket) throw new Error("offline");
      const raw = await socket.rpc.remove(JSON.stringify({ id }));
      return JSON.parse(typeof raw === "string" ? raw : new TextDecoder().decode(raw));
    },
    joinRoom(id, pass) {
      // (re-)hello on the live socket — the server moves us to that room's
      // topic; its welcome flips us online and the snapshot resyncs. The
      // caller clears room-local rosters first (see onRoomSwitch).
      welcomed = false;
      online = false;
      pendingJoins = [];
      badge();
      const ok = send({ t: "hello", name: cb.getName(), room: id | 0, pass: String(pass == null ? "" : pass) });
      if (ok) {
        joinTarget = { id: id | 0, pass: String(pass == null ? "" : pass), tries: 0 };
        armJoinWatch();
        pullSnapshot(socket);
      }
      return ok;
    },
    disconnect() { stopped = true; clearJoinWatch(); joinTarget = null; try { socket && socket.close(1000); } catch (e) {} socket = null; },
  };
}
