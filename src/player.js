// First-person player: physics, collision, fly/swim.
import { B, isSolid, blockAABBs, planetFrame, PLANET_GRAV, PLANET_TERM, RED_GRAV, RED_TERM, RED_MOVE_MUL, RED_JUMP_MUL, WHITE_GRAV, WHITE_TERM, WHITE_MOVE_MUL, WHITE_JUMP_MUL, FLAT_GRAV, DIG_JUMP_MUL, inDigRegion } from "./world.js";

export class Player {
  constructor(world, spawn) {
    this.world = world;
    this.pos = spawn.clone(); // feet position (THREE.Vector3-like {x,y,z})
    this.vel = { x: 0, y: 0, z: 0 };
    this.yaw = Math.PI * 0.25;
    this.pitch = -0.1;
    this.onGround = false;
    this.fly = false;
    this.inWater = false;
    this.headInWater = false;
    this.inLava = false;
    // ground speeds (BetterMovement-style: user-configurable via Options)
    this.walkSpeed = 6.4;
    this.sprintSpeed = 8.0;
  }

  eyeY() { return 1.62; }

  collidesAt(px, py, pz) {
    // AABB: width 0.6 (r=0.3), height 1.8
    const r = 0.3, h = 1.8;
    const x0 = Math.floor(px - r), x1 = Math.floor(px + r);
    const y0 = Math.floor(py), y1 = Math.floor(py + h - 0.01);
    const z0 = Math.floor(pz - r), z1 = Math.floor(pz + r);
    for (let x = x0; x <= x1; x++)
      for (let y = y0; y <= y1; y++)
        for (let z = z0; z <= z1; z++) {
          const id = this.world.getBlock(x, y, z);
          if (!isSolid(id)) continue;
          const boxes = blockAABBs(id);
          if (!boxes) {
            // full cube fast path
            const bx0 = x, bx1 = x + 1, by0 = y, by1 = y + 1, bz0 = z, bz1 = z + 1;
            if (px + r > bx0 && px - r < bx1 && py + h > by0 && py < by1 && pz + r > bz0 && pz - r < bz1)
              return true;
            continue;
          }
          // partial-height step blocks: test each solid box
          for (const [ox0, oy0, oz0, ox1, oy1, oz1] of boxes) {
            const bx0 = x + ox0, bx1 = x + ox1, by0 = y + oy0, by1 = y + oy1, bz0 = z + oz0, bz1 = z + oz1;
            if (px + r > bx0 && px - r < bx1 && py + h > by0 && py < by1 && pz + r > bz0 && pz - r < bz1)
              return true;
          }
        }
    return false;
  }

  isWaterAt(px, py, pz) {
    const id = this.world.getBlock(Math.floor(px), Math.floor(py + 0.4), Math.floor(pz));
    return id === B.WATER;
  }

  isLavaAt(px, py, pz) {
    const id = this.world.getBlock(Math.floor(px), Math.floor(py + 0.4), Math.floor(pz));
    return id === B.LAVA;
  }

  moveAxis(axis, amount) {
    const p = { x: this.pos.x, y: this.pos.y, z: this.pos.z };
    p[axis] += amount;
    if (!this.collidesAt(p.x, p.y, p.z)) {
      this.pos[axis] = p[axis];
      return true;
    }
    // step-up: try moving along up (for walking over 1-block bumps handled
    // by jump anyway; allow auto-step of 0.6 when on ground for smoother
    // walking). On the planet "up" is radial, so the step follows U too.
    if (axis !== "y" && this.onGround) {
      const U = this.planetUp || { x: 0, y: 1, z: 0 };
      if (!this.collidesAt(p.x + U.x * 0.6, p.y + U.y * 0.6, p.z + U.z * 0.6) && !this.collidesAt(p.x + U.x * 1.01, p.y + U.y * 1.01, p.z + U.z * 1.01)) {
        // only step if destination headroom free and target block is <=1 above feet
        this.pos[axis] = p[axis];
        this.pos.x += U.x * 0.6; this.pos.y += U.y * 0.6; this.pos.z += U.z * 0.6;
        // snap down after via gravity; prevent floating by checking ground below
        return true;
      }
    }
    return false;
  }

  groundProbe() {
    // feet probe along down (Y on flat ground, radial on the planet)
    const U = this.planetUp || { x: 0, y: 1, z: 0 };
    return { x: this.pos.x - U.x * 0.04, y: this.pos.y - U.y * 0.04, z: this.pos.z - U.z * 0.04 };
  }

  update(dt, input) {
    dt = Math.min(dt, 0.05);
    const w = this.world;
    // radial up on the walkable planet (plain {x,y,z}), plain Y-up elsewhere
    const U = this.planetUp || { x: 0, y: 1, z: 0 };
    this.inWater = this.isWaterAt(this.pos.x, this.pos.y, this.pos.z);
    this.inLava = this.isLavaAt(this.pos.x, this.pos.y, this.pos.z);
    const headId = w.getBlock(Math.floor(this.pos.x), Math.floor(this.pos.y + 1.62), Math.floor(this.pos.z));
    this.headInWater = headId === B.WATER;

    // BetterMovement-style: configurable ground speeds (the sprint key genuinely switches now)
    // lava swims like water (slow + floaty) — the burn itself is handled in the main tick
    const wet = this.inWater || this.inLava;
    const red = !!this.planetRed; // heavy twin: 2x Earth g, short hop only, 55% slower (user spec)
    const white = !!this.planetWhite; // pale twin: 2x Earth g, short low hop, 5% slower (user spec)
    const baseSpeed = (this.fly ? 11 : (wet ? 4.2 : (input.sprint ? this.sprintSpeed : this.walkSpeed))) * (red ? RED_MOVE_MUL : white ? WHITE_MOVE_MUL : 1);

    // wish dir in world space, projected onto the tangent plane (flat: identity).
    // planetFrame gives F (projected flat-forward) and R = F x U so you can
    // walk all the way around the planet with the same yaw convention.
    let fx = 0, fz = 0;
    if (input.forward) fz -= 1;
    if (input.back) fz += 1;
    if (input.left) fx -= 1;
    if (input.right) fx += 1;
    const ilen = Math.hypot(fx, fz) || 1;
    fx /= ilen; fz /= ilen;
    const { F, R } = planetFrame(this.yaw, U);
    const Fx = F.x, Fy = F.y, Fz = F.z, Rx = R.x, Ry = R.y, Rz = R.z;
    const mx = Fx * (-fz) + Rx * fx;
    const my = Fy * (-fz) + Ry * fx;
    const mz = Fz * (-fz) + Rz * fx;

    if (this.fly) {
      let mu = 0;
      if (input.jump) mu += 1;
      if (input.sneak) mu -= 1;
      // vertical follows pitch when moving forward while flying (like creative)
      if (input.forward && !input.jump && !input.sneak) {
        mu += -Math.sin(this.pitch) * 1.2;
      }
      // fly target: tangent wish + climb along up; all three axes ease toward it
      const accel = 1 - Math.pow(0.0001, dt);
      const tx = mx * baseSpeed + U.x * mu * baseSpeed * 0.9;
      const ty = my * baseSpeed + U.y * mu * baseSpeed * 0.9;
      const tz = mz * baseSpeed + U.z * mu * baseSpeed * 0.9;
      this.vel.x += (tx - this.vel.x) * accel;
      this.vel.y += (ty - this.vel.y) * accel;
      this.vel.z += (tz - this.vel.z) * accel;
      this.moveAxis("x", this.vel.x * dt);
      this.moveAxis("y", this.vel.y * dt);
      this.moveAxis("z", this.vel.z * dt);
      this.onGround = false;
      return;
    }

    // ground accel: ease the TANGENT velocity toward the wish (the up
    // component belongs to gravity/jump). Flat: identical to the old x/z ease.
    const accel = this.onGround ? 14 : (wet ? 6 : 4);
    const k = Math.min(1, accel * dt);
    {
      const vu = this.vel.x * U.x + this.vel.y * U.y + this.vel.z * U.z;
      const tx = this.vel.x - U.x * vu, ty = this.vel.y - U.y * vu, tz = this.vel.z - U.z * vu;
      this.vel.x = tx + (mx * baseSpeed - tx) * k + U.x * vu;
      this.vel.y = ty + (my * baseSpeed - ty) * k + U.y * vu;
      this.vel.z = tz + (mz * baseSpeed - tz) * k + U.z * vu;
    }

    if (wet) {
      this.vel.x -= U.x * 8 * dt; this.vel.y -= U.y * 8 * dt; this.vel.z -= U.z * 8 * dt;
      this.vel.x *= (1 - Math.min(1, 2.2 * dt)); this.vel.y *= (1 - Math.min(1, 2.2 * dt)); this.vel.z *= (1 - Math.min(1, 2.2 * dt));
      if (input.jump) {
        const vu = this.vel.x * U.x + this.vel.y * U.y + this.vel.z * U.z;
        const add = Math.min(30 * dt, 3.6 - vu);
        if (add > 0) { this.vel.x += U.x * add; this.vel.y += U.y * add; this.vel.z += U.z * add; }
      }
      const vu2 = this.vel.x * U.x + this.vel.y * U.y + this.vel.z * U.z;
      if (vu2 < -3.5) { this.vel.x -= U.x * (vu2 + 3.5); this.vel.y -= U.y * (vu2 + 3.5); this.vel.z -= U.z * (vu2 + 3.5); }
    } else {
      // dry land: both heavy twins pull at 2x Earth — jumps need extra
      // muscle just to clear 1 block (short snappy hop), the main planet
      // at 2x Moon stays high and floaty, flat ground pulls half-g
      // moon-like (floaty falls, doubled ~3-block leap).
      const G = red ? RED_GRAV : white ? WHITE_GRAV : (this.planetUp ? PLANET_GRAV : FLAT_GRAV);
      const TERM = red ? RED_TERM : white ? WHITE_TERM : (this.planetUp ? PLANET_TERM : 22);
      this.vel.x -= U.x * G * dt; this.vel.y -= U.y * G * dt; this.vel.z -= U.z * G * dt;
      const vu = this.vel.x * U.x + this.vel.y * U.y + this.vel.z * U.z;
      if (vu < -TERM) { this.vel.x -= U.x * (vu + TERM); this.vel.y -= U.y * (vu + TERM); this.vel.z -= U.z * (vu + TERM); }
      if (input.jump && this.onGround) {
        const digTube = inDigRegion(this.pos.x, this.pos.z);
        const jv = white ? 9.2 * WHITE_JUMP_MUL : red ? 9.2 * RED_JUMP_MUL : 9.2 * (digTube ? Math.sqrt(DIG_JUMP_MUL) : 1); // ⛏ dig tube: 8x jump height (~24 blocks off the doubled leap) to climb the shaft (height scales with v^2, so velocity x sqrt(8))
        this.vel.x += U.x * jv; this.vel.y += U.y * jv; this.vel.z += U.z * jv;
        this.onGround = false;
      }
    }

    // integrate axis-separated (returns false when blocked)
    const movedX = this.moveAxis("x", this.vel.x * dt);
    void movedX;
    const movedY = this.moveAxis("y", this.vel.y * dt);
    const gp = this.groundProbe();
    if (!movedY) {
      const vu = this.vel.x * U.x + this.vel.y * U.y + this.vel.z * U.z;
      if (vu < 0) { this.vel.x -= U.x * vu; this.vel.y -= U.y * vu; this.vel.z -= U.z * vu; this.onGround = true; }
      else if (vu > 0) { this.vel.x -= U.x * vu; this.vel.y -= U.y * vu; this.vel.z -= U.z * vu; this.onGround = false; }
      else this.onGround = this.collidesAt(gp.x, gp.y, gp.z);
    } else {
      const vu = this.vel.x * U.x + this.vel.y * U.y + this.vel.z * U.z;
      this.onGround = vu <= 0.01 && this.collidesAt(gp.x, gp.y, gp.z);
    }
    const movedZ = this.moveAxis("z", this.vel.z * dt);
    void movedZ;
  }
}
