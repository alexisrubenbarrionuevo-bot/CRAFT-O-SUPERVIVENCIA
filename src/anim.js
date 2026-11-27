// Procedural character animation (player-animation-lib spirit, no keyframes needed):
// pivoted box limbs + walk-phase helpers shared by avatars and mobs.
import * as THREE from "https://esm.sh/three@0.160.0";

// limb: a pivot Group at the joint (px,py,pz) with the box mesh hanging below it,
// so rotation.x swings the limb around the joint instead of its center.
export function limb(w, h, d, mat, px, py, pz) {
  const pivot = new THREE.Group();
  pivot.position.set(px, py, pz);
  const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
  m.position.y = -h / 2;
  pivot.add(m);
  return pivot;
}

// advance a walk phase by distance moved (radians per block ≈ stride)
export function stepPhase(phase, dist, stride = 4.2) {
  return phase + dist * stride;
}
export function limbSwing(phase, amp = 0.55) {
  return Math.sin(phase) * amp;
}
// punch envelope 0→1→0 over t in [0,1] (matches the first-person hand swing curve)
export function punch(t) {
  const k = Math.max(0, Math.min(1, t));
  return Math.sin(k * Math.PI);
}

// Minecraft Steve look: every humanoid avatar wears this, always.
// cyan tee, bare skin arms, blue jeans, skin head + dark-brown Steve hair.
export const STEVE_LOOK = { shirt: 0x00aaaa, sleeves: 0xe8b98a, pants: 0x2b2bd2, head: 0xe8b98a };
export const STEVE_HAIR = 0x3a2a18;
// A full player-shaped rig (multiplayer avatars): torso, head, shoulder-pivot
// arms, hip-pivot legs. All characters are Steve from Minecraft — colorHex
// and look are accepted for compatibility but ignored; the rig always builds
// (and repaints) as Steve. rig.mats holds the live materials so
// paintAvatarRig can re-assert Steve later (class change, mode switch).
export function buildAvatarRig(colorHex, look) {
  void colorHex; void look;
  const group = new THREE.Group();
  const headM = new THREE.MeshLambertMaterial({ color: STEVE_LOOK.head });
  const shirt = new THREE.MeshLambertMaterial({ color: STEVE_LOOK.shirt });
  const sleeve = new THREE.MeshLambertMaterial({ color: STEVE_LOOK.sleeves });
  const pants = new THREE.MeshLambertMaterial({ color: STEVE_LOOK.pants });
  const hairM = new THREE.MeshLambertMaterial({ color: STEVE_HAIR });
  const torso = new THREE.Mesh(new THREE.BoxGeometry(0.55, 0.8, 0.3), shirt);
  torso.position.y = 0.85; // spans 0.45..1.25
  const head = new THREE.Mesh(new THREE.BoxGeometry(0.45, 0.45, 0.45), headM);
  head.position.y = 1.5;
  const hairTop = new THREE.Mesh(new THREE.BoxGeometry(0.47, 0.12, 0.47), hairM);
  hairTop.position.y = 0.17; // Steve hair cap on top of the head
  head.add(hairTop);
  const hairBack = new THREE.Mesh(new THREE.BoxGeometry(0.47, 0.3, 0.08), hairM);
  hairBack.position.set(0, 0.02, -0.21); // Steve hair down the back of the head
  head.add(hairBack);
  const armL = limb(0.18, 0.65, 0.18, sleeve, -0.37, 1.22, 0);
  const armR = limb(0.18, 0.65, 0.18, sleeve, 0.37, 1.22, 0);
  const legL = limb(0.22, 0.7, 0.22, pants, -0.13, 0.45, 0);
  const legR = limb(0.22, 0.7, 0.22, pants, 0.13, 0.45, 0);
  group.add(torso, head, armL, armR, legL, legR);
  return { group, torso, head, armL, armR, legL, legR, phase: 0, swing: 0, mats: { head: headM, shirt, sleeve, pants } };
}

// recolor a live rig in place — always re-asserts Steve (any passed look is ignored)
export function paintAvatarRig(rig, look) {
  void look;
  if (!rig || !rig.mats) return;
  rig.mats.head.color.setHex(STEVE_LOOK.head);
  rig.mats.shirt.color.setHex(STEVE_LOOK.shirt);
  rig.mats.sleeve.color.setHex(STEVE_LOOK.sleeves);
  rig.mats.pants.color.setHex(STEVE_LOOK.pants);
}

// pose an avatar rig: speed (blocks/sec) drives the walk phase; when still the
// limbs ease back to rest and the torso breathes a little (idle layer)
export function poseAvatar(rig, dt, speed, now) {
  rig.phase = stepPhase(rig.phase, speed * dt);
  const target = Math.min(0.65, speed * 0.22);
  rig.swing += (target - rig.swing) * Math.min(1, dt * 8);
  const s = Math.sin(rig.phase) * rig.swing;
  rig.legL.rotation.x = s; rig.legR.rotation.x = -s;
  rig.armL.rotation.x = -s * 0.8; rig.armR.rotation.x = s * 0.8;
  rig.torso.position.y = 0.85 + (rig.swing < 0.05 ? Math.sin(now * 0.002) * 0.008 : 0);
}
