import { tape, voice, echoes, room, finish, notes, hz, dice } from './synth.js'

// The music. Every tune is a loop of 16 bars. A battle has three parts of the
// same length that play together: `band` always, one `lead` for each arena,
// and `rush` once the ring starts to close.
export const musicRate = 24000
const bars = 16

const chords = {
  Am: ['A3', 'C4', 'E4'],
  Am7: ['A3', 'C4', 'E4', 'G4'],
  B: ['B3', 'D#4', 'F#4'],
  C: ['C4', 'E4', 'G4'],
  Cmaj: ['C4', 'E4', 'G4', 'B4'],
  D: ['D4', 'F#4', 'A4'],
  Dm7: ['D4', 'F4', 'A4', 'C5'],
  Em: ['E4', 'G4', 'B4'],
  Em7: ['E4', 'G4', 'B4', 'D5'],
  Fmaj: ['F3', 'A3', 'C4', 'E4'],
  G: ['G3', 'B3', 'D4'],
}
const roots = { A: 'A1', B: 'B1', C: 'C2', D: 'D2', E: 'E1', F: 'F1', G: 'G1' }
const root = (chord) => hz(roots[chord[0]])

function song(tempo, stereo = true) {
  const sixteenth = 60 / tempo / 4
  const t = tape(sixteenth * 16 * bars, musicRate, true)
  return {
    t,
    stereo,
    step: sixteenth,
    at: (bar, n = 0) => (bar * 16 + n) * sixteenth,
  }
}
const kick = (t, at, gain = 0.9) => {
  voice(t, {
    at,
    f: 720,
    to: 190,
    glide: 0.025,
    len: 0.05,
    decay: 0.014,
    wave: 'tri',
    gain: gain * 0.5,
  })
  voice(t, { at, f: 165, to: 46, glide: 0.07, len: 0.26, decay: 0.09, gain })
  voice(t, {
    at,
    wave: 'noise',
    len: 0.012,
    cut: 3000,
    gain: gain * 0.25,
    decay: 0.004,
  })
}
const snare = (t, at, gain = 0.5) => {
  voice(t, {
    at,
    wave: 'noise',
    len: 0.2,
    cut: 1700,
    pass: 'high',
    gain,
    decay: 0.055,
    send: 0.12,
  })
  voice(t, {
    at,
    f: 230,
    to: 160,
    len: 0.12,
    decay: 0.04,
    wave: 'tri',
    gain: gain * 0.9,
  })
}
const hat = (t, at, gain = 0.16, decay = 0.02, pan = 0) =>
  voice(t, {
    at,
    wave: 'noise',
    len: decay * 4,
    cut: 7200,
    pass: 'high',
    gain,
    decay,
    pan,
  })
const tom = (t, at, f, gain = 0.6) =>
  voice(t, { at, f, to: f * 0.55, glide: 0.12, len: 0.24, decay: 0.08, gain })

// Play a melody, one line for each bar.
function sing(s, lines, play) {
  lines.forEach((line, bar) => {
    for (const n of notes(line)) play(s.at(bar, n.at), n.len * s.step, n.f, bar)
  })
}

// Menus: slow and friendly.
const menuChords =
  'Fmaj G Em7 Am7 Fmaj G Cmaj Cmaj Dm7 Em7 Fmaj G Fmaj G Am7 G'.split(' ')
export const menuTune = [
  'A4:3 C5:3 E5:2 D5:4 C5:4',
  'B4:3 D5:3 G5:2 D5:8',
  'G4:3 B4:3 D5:2 E5:4 B4:4',
  'C5:6 A4:2 E4:4 r:4',
  'A4:3 C5:3 E5:2 F5:4 E5:4',
  'D5:3 B4:3 G4:2 A4:4 B4:4',
  'C5:6 G4:2 E4:4 G4:4',
  'C5:8 r:8',
  'F5:4 E5:2 D5:2 A4:4 D5:4',
  'E5:4 D5:2 B4:2 G4:4 B4:4',
  'C5:4 A4:2 C5:2 F5:4 E5:4',
  'D5:8 r:4 D5:2 E5:2',
  'F5:3 E5:3 C5:2 A4:4 C5:4',
  'D5:3 E5:3 D5:2 B4:4 G4:4',
  'A4:6 C5:2 E5:4 D5:4',
  'D5:4 B4:4 G4:4 r:4',
]
function menu() {
  const s = song(100)
  const { t, at, step } = s
  const swing = step * 0.16
  menuChords.forEach((name, bar) => {
    const chord = chords[name].map(hz)
    chord.forEach((f, i) =>
      voice(t, {
        at: at(bar),
        f,
        len: step * 16.6,
        wave: 'saw',
        unison: 2,
        spread: 8,
        cut: 520,
        cutTo: 1050,
        gain: 0.075,
        attack: 0.35,
        release: 0.45,
        pan: i % 2 ? 0.5 : -0.5,
        send: 0.4,
      }),
    )
    for (const [n, len, lift] of [
      [0, 3, 2],
      [6, 2, 2],
      [8, 3, 2],
      [11, 2, 3],
      [14, 2, 4],
    ])
      voice(t, {
        at: at(bar, n),
        f: root(name) * lift,
        len: len * step,
        wave: 'tri',
        gain: 0.3,
        decay: 0.28,
        release: 0.04,
        fm: 1.2,
        ratio: 2,
        fmDecay: 0.12,
      })
    // Bubbles over the chord
    for (let n = 0; n < 16; n += 2) {
      const f = chord[(n / 2 + bar) % chord.length] * (n % 4 ? 4 : 2)
      voice(t, {
        at: at(bar, n) + (n % 4 ? swing : 0),
        f,
        len: 0.16,
        decay: 0.04,
        gain: 0.07,
        pan: Math.sin(n + bar) * 0.7,
        send: 0.7,
      })
    }
    kick(t, at(bar), 0.5)
    kick(t, at(bar, 10), 0.36)
    for (const n of [4, 12]) snare(t, at(bar, n), 0.24)
    for (let n = 0; n < 16; n++)
      hat(
        t,
        at(bar, n) + (n % 2 ? swing : 0),
        n % 4 === 2 ? 0.13 : 0.06,
        0.014,
        n % 2 ? 0.3 : -0.2,
      )
  })
  sing(s, menuTune, (start, len, f) => {
    voice(t, {
      at: start,
      f,
      len: Math.max(len, 0.3),
      wave: 'tri',
      gain: 0.24,
      decay: 0.3,
      attack: 0.005,
      send: 0.5,
    })
    voice(t, {
      at: start,
      f: f * 2,
      len: 0.2,
      decay: 0.06,
      gain: 0.08,
      fm: 1.5,
      ratio: 2,
      send: 0.3,
    })
  })
  echoes(t, { time: step * 3, feedback: 0.36, level: 0.3 })
  room(t, { level: 0.3, decay: 1.6 })
  return s
}

// Battles
const battleTempo = 132
const battleChords = 'Em Em C D Em Em C B Am Em C D Am Em C B'.split(' ')
function band() {
  const s = song(battleTempo, false)
  const { t, at, step } = s
  battleChords.forEach((name, bar) => {
    const low = root(name) * (name[0] === 'E' ? 2 : 1)
    // The bass leaves the beat to the drum and jumps an octave after it.
    for (let n = 0; n < 16; n++) {
      if (n % 4 === 0) continue
      const f = low * (n % 4 === 2 ? 2 : 1) * (n === 15 ? 1.4983 : 1)
      voice(t, {
        at: at(bar, n),
        f,
        len: step * 0.92,
        wave: 'saw',
        unison: 2,
        spread: 6,
        cut: n % 4 === 2 ? 3400 : 2300,
        cutTo: 520,
        q: 1.5,
        gain: n % 4 === 2 ? 0.34 : 0.29,
        release: 0.012,
      })
      voice(t, {
        at: at(bar, n),
        f: low,
        len: step * 0.92,
        gain: 0.13,
        release: 0.012,
      })
    }
    const fill = bar % 8 === 7
    for (const n of fill ? [0, 4, 8] : [0, 4, 8, 12]) kick(t, at(bar, n), 0.75)
    if (bar % 2 && !fill) kick(t, at(bar, 14), 0.5)
    for (const n of [4, 12]) snare(t, at(bar, n), 0.62)
    for (let n = 0; n < 16; n++)
      n % 4 === 2 ? hat(t, at(bar, n), 0.27, 0.05) : hat(t, at(bar, n), 0.1)
    if (fill) {
      for (const [n, f] of [
        [8, 210],
        [9, 210],
        [10, 165],
        [11, 165],
        [13, 125],
        [14, 125],
        [15, 95],
      ])
        tom(t, at(bar, n), f, 0.5)
      snare(t, at(bar, 14), 0.3)
    }
  })
  for (const bar of [0, 8])
    voice(t, {
      at: at(bar),
      wave: 'noise',
      len: 1.5,
      cut: 5200,
      pass: 'high',
      gain: 0.2,
      decay: 0.4,
    })
  room(t, { level: 0.35, decay: 0.7 })
  return s
}
function rush() {
  const s = song(battleTempo, false)
  const { t, at, step } = s
  const roll = dice(2)
  battleChords.forEach((name, bar) => {
    const chord = chords[name].map(hz)
    for (let n = 0; n < 16; n++) {
      const f = chord[[0, 1, 2, 1][n % 4]] * (n % 8 < 4 ? 2 : 4)
      voice(t, {
        at: at(bar, n),
        f,
        len: step * 0.8,
        wave: 'pulse',
        cut: 2600,
        gain: 0.13,
        decay: 0.05,
        send: 0.25,
      })
      hat(t, at(bar, n), 0.05 + roll() * 0.05, 0.012)
      if (n % 2)
        voice(t, {
          at: at(bar, n),
          wave: 'noise',
          len: 0.05,
          cut: 2400,
          q: 1.5,
          pass: 'band',
          gain: 0.17,
          decay: 0.014,
        })
    }
    voice(t, {
      at: at(bar),
      f: root(name) * 4,
      len: step * 15.5,
      wave: 'saw',
      unison: 3,
      spread: 18,
      cut: 500,
      cutTo: 1700,
      gain: 0.13,
      attack: 0.05,
      release: 0.1,
      tremolo: 0.5,
      beat: 1 / (step * 2),
    })
  })
  echoes(t, { time: step * 3, feedback: 0.3, level: 0.35 })
  return s
}

const hero = [
  'E5:3 G5:3 B5:2 A5:4 G5:4',
  'E5:3 D5:3 E5:2 B4:8',
  'C5:3 E5:3 G5:2 F#5:4 E5:4',
  'D5:3 F#5:3 A5:2 F#5:8',
  'E5:3 G5:3 B5:2 D6:4 B5:4',
  'A5:3 G5:3 E5:2 G5:8',
  'E5:3 G5:3 C6:2 B5:4 G5:4',
  'F#5:4 D#5:4 B4:4 r:4',
  'C6:6 B5:2 A5:4 E5:4',
  'B5:6 A5:2 G5:4 E5:4',
  'G5:3 E5:3 C5:2 G5:4 A5:4',
  'A5:6 F#5:2 D5:8',
  'A5:3 C6:3 E6:2 D6:4 C6:4',
  'B5:3 G5:3 E5:2 B5:8',
  'C6:4 B5:4 G5:4 E5:4',
  'D#5:4 F#5:4 B5:6 r:2',
]
const riff = {
  Em: 'E3:2 E3:1 r:1 G3:2 E3:2 A3:2 G3:2 E3:2 D3:2',
  C: 'C3:2 C3:1 r:1 E3:2 C3:2 G3:2 E3:2 D3:2 C3:2',
  D: 'D3:2 D3:1 r:1 F#3:2 D3:2 A3:2 F#3:2 E3:2 D3:2',
  B: 'B2:2 B2:1 r:1 D#3:2 B2:2 F#3:2 D#3:2 F#3:2 A3:2',
  Am: 'A2:2 A2:1 r:1 C3:2 A2:2 E3:2 D3:2 C3:2 A2:2',
}
const horn = [
  'r:16',
  'r:16',
  'r:16',
  'r:16',
  'E4:12 G4:4',
  'B4:12 A4:4',
  'G4:8 E4:8',
  'F#4:16',
  'E5:8 C5:8',
  'B4:16',
  'C5:8 E5:8',
  'D5:16',
  'C5:8 A4:8',
  'G4:16',
  'E4:8 G4:8',
  'F#4:16',
]
const bells = [
  'B4:6 E5:6 F#5:4',
  'G5:12 F#5:4',
  'E5:6 G5:6 B5:4',
  'A5:12 F#5:4',
  'B5:6 G5:6 E5:4',
  'F#5:12 E5:4',
  'D5:6 E5:6 G5:4',
  'F#5:8 D#5:8',
  'C5:6 E5:6 B5:4',
  'G5:12 E5:4',
  'E5:6 D5:6 C5:4',
  'A4:8 D5:8',
  'E5:6 C5:6 A4:4',
  'B4:8 G4:8',
  'G4:6 C5:6 E5:4',
  'D#5:8 F#5:8',
]
const saucer = [
  'B4:4 E5:12',
  'D5:4 B4:12',
  'G4:4 C5:8 E5:4',
  'F#5:4 A5:12',
  'G5:4 B5:12',
  'A5:4 G5:4 E5:8',
  'E5:4 G5:4 C6:8',
  'B5:4 A5:4 F#5:8',
  'E5:4 A5:12',
  'G5:4 B5:4 G5:8',
  'E5:4 G5:12',
  'F#5:4 D5:12',
  'C5:4 E5:4 A5:8',
  'G5:4 E5:12',
  'C5:4 E5:4 G5:8',
  'F#5:4 D#5:4 B4:8',
]
export const leadTunes = [hero, horn, bells, saucer]
export const battleHarmony = battleChords.map((name) => chords[name])
export const menuHarmony = menuChords.map((name) => chords[name])

const stab = (s, bar, n, chord, gain) =>
  chord.forEach((f, i) =>
    voice(s.t, {
      at: s.at(bar, n),
      f: f * 2,
      len: s.step * 1.4,
      wave: 'saw',
      cut: 2600,
      cutTo: 700,
      gain,
      pan: (i - 1) * 0.6,
      release: 0.03,
      send: 0.3,
    }),
  )
const leads = [
  // Orbit Station: a bright hero
  (s) => {
    battleChords.forEach((name, bar) => {
      for (const n of [2, 6, 10, 13])
        stab(s, bar, n, chords[name].map(hz), 0.075)
    })
    sing(s, hero, (at, len, f) =>
      voice(s.t, {
        at,
        f,
        len: len * 0.94,
        wave: 'pulse',
        unison: 2,
        spread: 7,
        cut: 4200,
        cutTo: 2200,
        gain: 0.23,
        attack: 0.006,
        release: 0.05,
        vibrato: len > 0.5 ? 0.008 : 0,
        late: 0.22,
        send: 0.4,
      }),
    )
    echoes(s.t, { time: s.step * 3, feedback: 0.34, level: 0.34 })
  },
  // Asteroid Belt: heavy and low
  (s) => {
    sing(
      s,
      battleChords.map((name) => riff[name]),
      (at, len, f) => {
        for (const [k, gain, pan] of [
          [1, 0.24, -0.35],
          [1.4983, 0.17, 0.35],
          [2, 0.12, 0],
        ])
          voice(s.t, {
            at,
            f: f * k,
            len: len * 0.86,
            wave: 'saw',
            unison: 2,
            spread: 11,
            cut: 2400,
            cutTo: 800,
            q: 1.3,
            gain,
            pan,
            release: 0.02,
            send: 0.12,
          })
      },
    )
    sing(s, horn, (at, len, f) =>
      voice(s.t, {
        at,
        f,
        len: len * 0.96,
        wave: 'saw',
        unison: 3,
        spread: 10,
        cut: 700,
        cutTo: 2600,
        sweep: 0.2,
        gain: 0.23,
        attack: 0.03,
        release: 0.1,
        vibrato: 0.006,
        late: 0.35,
        send: 0.4,
      }),
    )
    room(s.t, { level: 0.5, decay: 1 })
  },
  // Black Hole Rim: far away
  (s) => {
    battleChords.forEach((name, bar) => {
      for (const [i, n] of chords[name].entries())
        voice(s.t, {
          at: s.at(bar),
          f: hz(n),
          len: s.step * 16.8,
          wave: 'saw',
          unison: 3,
          spread: 14,
          cut: 420,
          cutTo: 1300,
          gain: 0.1,
          attack: 0.25,
          release: 0.35,
          pan: (i - 1) * 0.8,
          send: 0.35,
        })
      for (const n of [3, 6, 11, 14])
        stab(s, bar, n, [hz(chords[name][0]), hz(chords[name][2])], 0.045)
    })
    sing(s, bells, (at, len, f) => {
      voice(s.t, {
        at,
        f,
        len: Math.max(0.9, len),
        decay: 0.4,
        fm: 3,
        ratio: 3.5,
        fmDecay: 0.2,
        gain: 0.25,
        send: 0.7,
      })
      voice(s.t, {
        at,
        f: f / 2,
        len: Math.max(0.6, len),
        decay: 0.35,
        gain: 0.12,
        send: 0.3,
      })
    })
    echoes(s.t, { time: s.step * 6, feedback: 0.45, level: 0.42 })
    room(s.t, { level: 0.35, decay: 2 })
  },
  // UFO Hangar: a wobbling saucer
  (s) => {
    battleChords.forEach((name, bar) => {
      const chord = chords[name].map(hz)
      for (let n = 0; n < 16; n += 4) {
        voice(s.t, {
          at: s.at(bar, n + 2),
          f: chord[(n / 4) % 3] * 2,
          len: s.step * 0.8,
          wave: 'square',
          cut: 2100,
          gain: 0.12,
          decay: 0.05,
          pan: n % 8 ? 0.5 : -0.5,
          send: 0.2,
        })
        voice(s.t, {
          at: s.at(bar, n + 3),
          f: chord[(n / 4 + 1) % 3] * 2,
          len: s.step * 0.6,
          wave: 'square',
          cut: 1700,
          gain: 0.08,
          decay: 0.04,
          pan: n % 8 ? -0.5 : 0.5,
        })
      }
    })
    let before
    sing(s, saucer, (at, len, f) => {
      const from = before ?? f
      before = f
      for (const [k, gain] of [
        [1, 0.3],
        [2, 0.06],
        [3, 0.025],
      ])
        voice(s.t, {
          at,
          f: from * k,
          to: f * k,
          glide: 0.11,
          len: len + 0.03,
          gain,
          attack: 0.03,
          release: 0.05,
          vibrato: 0.022,
          speed: 6.2,
          late: 0.1,
          send: 0.45,
        })
    })
    echoes(s.t, { time: s.step * 3, feedback: 0.3, level: 0.3 })
    room(s.t, { level: 0.3, decay: 1.4 })
  },
]
export const tuneNames = [
  'menu',
  'band',
  'rush',
  'lead0',
  'lead1',
  'lead2',
  'lead3',
]
const levels = {
  menu: 0.95,
  band: 0.85,
  rush: 1.5,
  lead0: 0.62,
  lead1: 0.68,
  lead2: 0.85,
  lead3: 0.48,
}
export function tune(name) {
  let s
  if (name === 'menu') s = menu()
  else if (name === 'band') s = band()
  else if (name === 'rush') s = rush()
  else leads[+name.slice(4)]((s = song(battleTempo)))
  return finish(s.t, { gain: levels[name], stereo: s.stereo })
}
export const battleLoop = (60 / battleTempo) * 4 * bars
