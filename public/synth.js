// A small synthesizer. Every sound in the game is calculated, so there are no
// audio files to download or license. It runs in a worker and in the tests,
// and knows nothing about the page.
const TAU = Math.PI * 2

// The same numbers every time, so a sound never changes between visits.
export function dice(seed) {
  let a = seed
  return () => {
    a = (a + 0x6d2b79f5) | 0
    let t = Math.imul(a ^ (a >>> 15), 1 | a)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

// A tape is a stereo recording with one extra track that feeds the echoes.
// On a loop, notes that pass the end continue at the start.
export function tape(seconds, sr, loop = false) {
  const n = Math.round(seconds * sr)
  return {
    n,
    sr,
    loop,
    l: new Float32Array(n),
    r: new Float32Array(n),
    send: new Float32Array(n),
  }
}

// Rounds the corner of a saw or square wave. Without it, high notes hiss.
function corner(p, step) {
  if (p < step) {
    const k = p / step
    return k + k - k * k - 1
  }
  if (p > 1 - step) {
    const k = (p - 1) / step
    return k * k + k + k + 1
  }
  return 0
}
const waves = {
  sine: (p) => Math.sin(p * TAU),
  tri: (p) => 1 - 4 * Math.abs(p - 0.5),
  saw: (p, step) => 2 * p - 1 - corner(p, step),
  square: (p, step) =>
    (p < 0.5 ? 1 : -1) + corner(p, step) - corner((p + 0.5) % 1, step),
  pulse: (p, step) =>
    (p < 0.25 ? 1 : -1) + 0.5 + corner(p, step) - corner((p + 0.75) % 1, step),
}

// One note, or one burst of noise.
//   f, to        pitch in Hz, sliding over `glide` seconds
//   decay        time for the sound to fade to about a third
//   cut, cutTo   filter frequency at the start and at the end
//   fm, ratio    a second wave that makes bells and metal
//   send         how much goes to the echoes
export function voice(out, o) {
  const {
    at = 0,
    len = 0.2,
    f = 440,
    to = f,
    glide = len,
    wave = 'sine',
    gain = 0.5,
    attack = 0.003,
    decay = 0,
    release = Math.min(0.03, len / 2),
    cut = 0,
    cutTo = cut,
    sweep = len,
    q = 0.8,
    pass = 'low',
    fm = 0,
    ratio = 2,
    fmDecay = decay || len,
    vibrato = 0,
    speed = 5.5,
    late = 0,
    tremolo = 0,
    beat = 20,
    pan = 0,
    send = 0,
    unison = 1,
    spread = 12,
    seed = 7,
  } = o
  const { sr, n, l, r, send: echo } = out
  const first = Math.round(at * sr),
    count = Math.round(len * sr)
  const noise = wave === 'noise' && dice(seed)
  const shape = waves[wave]
  const slide = Math.log(to / f)
  const left = gain * Math.cos(((pan + 1) * Math.PI) / 4) * Math.SQRT2,
    right = gain * Math.sin(((pan + 1) * Math.PI) / 4) * Math.SQRT2
  const tunes = Array.from({ length: unison }, (_, i) =>
    unison > 1 ? 2 ** (((i / (unison - 1) - 0.5) * 2 * spread) / 1200) : 1,
  )
  const phases = tunes.map((_, i) => (i * 0.37) % 1)
  let mod = 0,
    low = 0,
    band = 0,
    g = 0,
    a1 = 0,
    a2 = 0,
    a3 = 0,
    pitch = f
  for (let i = 0; i < count; i++) {
    let spot = first + i
    if (spot >= n) {
      if (!out.loop) break
      spot %= n
    }
    const t = i / sr
    // Pitch and filter move slowly enough to update every 16 samples.
    if (i % 16 === 0) {
      pitch = f * Math.exp(slide * Math.min(1, t / glide))
      if (vibrato && t > late)
        pitch *= 1 + vibrato * Math.sin((t - late) * speed * TAU)
      if (cut) {
        const k = Math.min(1, t / sweep)
        const hz = Math.min(cut * Math.pow(cutTo / cut, k), sr * 0.45)
        g = Math.tan((Math.PI * hz) / sr)
        a1 = 1 / (1 + g * (g + 1 / q))
        a2 = g * a1
        a3 = g * a2
      }
    }
    let v = 0
    if (noise) v = noise() * 2 - 1
    else {
      let bend = 0
      if (fm) {
        mod = (mod + (pitch * ratio) / sr) % 1
        bend = (fm * Math.exp(-t / fmDecay) * Math.sin(mod * TAU)) / TAU
      }
      for (let j = 0; j < unison; j++) {
        const step = (pitch * tunes[j]) / sr
        phases[j] = (phases[j] + step) % 1
        v += shape(fm ? (((phases[j] + bend) % 1) + 1) % 1 : phases[j], step)
      }
      if (unison > 1) v /= Math.sqrt(unison)
    }
    if (cut) {
      const v3 = v - low,
        v1 = a1 * band + a2 * v3,
        v2 = low + a2 * band + a3 * v3
      band = 2 * v1 - band
      low = 2 * v2 - low
      v = pass === 'low' ? v2 : pass === 'band' ? v1 / q : v - v1 / q - v2
    }
    let level = t < attack ? t / attack : 1
    if (decay && t > attack) level *= Math.exp(-(t - attack) / decay)
    const rest = len - t
    if (rest < release) level *= rest / release
    if (tremolo) level *= 1 - tremolo * (0.5 + 0.5 * Math.sin(t * beat * TAU))
    v *= level
    l[spot] += v * left
    r[spot] += v * right
    if (send) echo[spot] += v * gain * send
  }
}

// Several waves whose pitches do not form a chord sound like struck metal.
export function metal(out, { f, parts, decay, gain, ...more }) {
  parts.forEach((ratio, i) =>
    voice(out, {
      ...more,
      f: f * ratio,
      gain: gain / (1 + i * 0.55),
      decay: decay / (1 + i * 0.5),
      len: decay * 4,
    }),
  )
}

// Echoes and a room. A loop runs twice, so its end rings into its start.
export function echoes(out, { time, feedback = 0.35, level = 0.5 }) {
  const { n, sr, send, l, r } = out
  const size = Math.round(time * sr)
  const a = new Float32Array(size),
    b = new Float32Array(size)
  let soft = 0
  for (let pass = out.loop ? 0 : 1; pass < 2; pass++)
    for (let i = 0; i < n; i++) {
      const k = (i + pass * n) % size
      const x = a[k],
        y = b[k]
      soft += (y - soft) * 0.45
      a[k] = send[i] + soft * feedback
      b[k] = x
      if (pass) {
        l[i] += x * level
        r[i] += y * level
      }
    }
}
export function room(out, { level = 0.3, decay = 0.8, damp = 0.35 }) {
  const { n, sr, send, l, r } = out
  for (const [side, shift] of [
    [l, 0],
    [r, 0.0007],
  ]) {
    const combs = [0.0297, 0.0371, 0.0411, 0.0437].map((s) => ({
      line: new Float32Array(Math.round((s + shift) * sr)),
      back: 10 ** ((-3 * (s + shift)) / decay),
      at: 0,
      soft: 0,
    }))
    const blur = [0.005, 0.0017].map((s) => ({
      line: new Float32Array(Math.round((s + shift) * sr)),
      at: 0,
    }))
    for (let pass = out.loop ? 0 : 1; pass < 2; pass++)
      for (let i = 0; i < n; i++) {
        let v = 0
        for (const c of combs) {
          const x = c.line[c.at]
          c.soft += (x - c.soft) * (1 - damp)
          c.line[c.at] = send[i] + c.soft * c.back
          c.at = (c.at + 1) % c.line.length
          v += x
        }
        v *= 0.25
        for (const b of blur) {
          const x = b.line[b.at]
          b.line[b.at] = v + x * 0.6
          b.at = (b.at + 1) % b.line.length
          v = x - v * 0.6
        }
        if (pass) side[i] += v * level
      }
  }
}

// Loud peaks are rounded off instead of cut.
export function finish(out, { gain = 1, peak = 0, stereo = true }) {
  const { n, l, r } = out
  let k = gain
  if (peak) {
    let top = 1e-9
    for (let i = 0; i < n; i++)
      top = Math.max(
        top,
        stereo ? Math.abs(l[i]) : Math.abs(l[i] + r[i]) / 2,
        stereo ? Math.abs(r[i]) : 0,
      )
    k = peak / top
  }
  const shape = peak ? (v) => v * k : (v) => Math.tanh(v * k) * 0.92
  if (!stereo) {
    const mono = new Float32Array(n)
    for (let i = 0; i < n; i++) mono[i] = shape((l[i] + r[i]) / 2)
    return [mono]
  }
  for (let i = 0; i < n; i++) {
    l[i] = shape(l[i])
    r[i] = shape(r[i])
  }
  return [l, r]
}

const letters = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 }
export function hz(name) {
  const [, letter, sharp, octave] = /^([A-G])([#b]?)(\d)$/.exec(name)
  const step =
    letters[letter] + (sharp === '#' ? 1 : sharp ? -1 : 0) + octave * 12
  return 440 * 2 ** ((step - 57) / 12)
}
// 'A4:3 r:1' is A for three sixteenths and a rest for one.
export function notes(line) {
  let at = 0
  const list = []
  for (const word of line.trim().split(/\s+/)) {
    const [name, len] = word.split(':')
    if (name !== 'r') list.push({ at, len: +len, f: hz(name) })
    at += +len
  }
  return Object.assign(list, { total: at })
}
