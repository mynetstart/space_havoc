import { clamp } from './game.js'

// A stride is measured in world units. The stepping foot follows the actual
// distance travelled, even if network updates arrive in uneven intervals.
const strides = [120, 111, 128, 139, 123, 126, 110, 148, 156]
const blend = (a, b, rate, dt) => a + (b - a) * (1 - Math.exp(-rate * dt))
export function advancePose(r, p, seconds, motion) {
  const dt = clamp(seconds, 0, 0.1)
  const x = p.x - (r.x ?? p.x),
    y = p.y - (r.y ?? p.y)
  const travel = Math.hypot(x, y)
  const distance = travel < 110 ? Math.min(travel, dt * 450) : 0
  const speed = distance / Math.max(dt, 0.001)
  const amount = clamp(speed / 280, 0, 1)
  r.x = p.x
  r.y = p.y
  r.run = blend(r.run ?? 0, amount, amount > r.run ? 17 : 12, dt)
  r.phase =
    ((r.phase ?? 0) + (Math.PI * 2 * distance) / strides[p.alien]) %
    (Math.PI * 2)
  r.dashPose = blend(r.dashPose ?? 0, p.boost ? 1 : 0, p.boost ? 24 : 12, dt)
  r.receive = Math.max(0, (r.receive ?? 0) - dt / 0.29)
  if (p.disc && r.cast > 0.82) r.throwAngle = p.disc.angle
  r.cast = Math.max(0, (r.cast ?? 0) - dt / 0.36)
  const aim = r.cast * r.cast
  const dir = Math.cos(r.throwAngle ?? 0)
  const dx = travel > 0.01 ? x / travel : 0
  r.lean = blend(r.lean ?? 0, dx * amount, 14, dt)
  r.yaw = blend(r.yaw ?? 0, p.dx * 0.65 * (1 - aim) + dir * 0.82 * aim, 13, dt)
  const returning =
    p.disc &&
    p.disc.age > 0.1 &&
    (p.disc.x - p.x) * Math.cos(p.disc.angle) +
      (p.disc.y - p.y) * Math.sin(p.disc.angle) <
      0
  const ready = returning
    ? clamp(1 - Math.hypot(p.disc.x - p.x, p.disc.y - p.y) / 205, 0, 1)
    : 0
  return {
    run: r.run * (motion ? 1 : 0.52),
    phase: r.phase,
    yaw: r.yaw,
    look: p.dx * 3,
    pitch: 0.095 + p.dy * 0.11,
    stun: p.stun,
    lean: motion ? r.lean : 0,
    dash: motion ? r.dashPose : 0,
    cast: motion ? r.cast : r.cast * 0.45,
    aim: r.throwAngle,
    reach: motion ? ready : 0,
    receive: motion ? r.receive : 0,
    calm: !motion,
  }
}

// The turntable cycles between a playful toss, a catch and a short run.
// Sample from local time so a new selection always opens at rest.
export function previewMotion(id, seconds, active) {
  if (!active) return { calm: true }
  const t = Math.max(0, seconds) % 6.6
  const run = clamp(Math.min(t - 3.1, 5.5 - t) * 3, 0, 1)
  const u = clamp((t - 1.25) / 0.78, 0, 1)
  const toss = 4 * u * (1 - u)
  const dip = Math.sin(Math.PI * clamp((t - 1) / 0.25, 0, 1))
  return {
    run,
    phase: (t * 300 * Math.PI * 2) / strides[id],
    lean: run * 0.42,
    toss,
    dip,
    look: toss * 9,
    receive: t < 2.03 ? 0 : clamp(1 - (t - 2.03) / 0.36, 0, 1),
  }
}

// Keep flight and collisions authoritative. Only the first and last few
// rendered centimetres blend into the glove instead of the player's feet.
export function handoff(p, r) {
  const d = p.disc
  const u = Math.max(0, d.age)
  const dist = Math.hypot(p.x - d.x, p.y - d.y)
  const back =
    (d.x - p.x) * Math.cos(d.angle) + (d.y - p.y) * Math.sin(d.angle) < 0
  const k =
    back && u > 0.08
      ? clamp((92 - dist) / 65, 0, 1)
      : clamp(1 - u / 0.083, 0, 1)
  if (!k || !r.grip) return d
  const f = k * k * (3 - 2 * k)
  return {
    ...d,
    x: d.x + (p.x + r.grip.x - d.x) * f,
    y: d.y + (p.y + r.grip.y - d.y) * f,
  }
}
