import { tape, voice, metal, room, finish, dice, hz } from './synth.js'

// Every effect as a recipe: length in seconds, loudest level, and the parts.
export const effectRate = 32000

const bell = (t, f, at, gain, decay = 0.22, more) =>
  voice(t, {
    at,
    f,
    len: decay * 4,
    decay,
    gain,
    fm: 2.2,
    ratio: 3.01,
    fmDecay: decay * 0.4,
    ...more,
  })
const air = (t, o) => voice(t, { wave: 'noise', pass: 'band', ...o })
const thud = (t, f, at, gain, len = 0.2) =>
  voice(t, { at, f, to: f * 0.4, glide: len * 0.6, len, decay: len / 3, gain })
// A mouth: two filters over a buzzing voice. The vowel moves from a to b.
function mouth(t, { at = 0, len, f, to, a, b, gain = 0.5, vibrato = 0.02 }) {
  for (const [i, level] of [
    [0, 1],
    [1, 0.55],
  ])
    voice(t, {
      at,
      len,
      f,
      to,
      glide: len * 0.8,
      wave: 'saw',
      vibrato,
      speed: 11,
      cut: a[i],
      cutTo: b[i],
      q: 5,
      pass: 'band',
      attack: 0.012,
      release: len * 0.3,
      gain: gain * level,
    })
}

const recipes = {
  // Menus
  tap: [
    0.09,
    0.3,
    (t) =>
      voice(t, {
        f: 430,
        to: 800,
        glide: 0.04,
        len: 0.08,
        decay: 0.022,
        gain: 0.8,
      }),
  ],
  back: [
    0.1,
    0.28,
    (t) =>
      voice(t, {
        f: 700,
        to: 380,
        glide: 0.05,
        len: 0.09,
        decay: 0.025,
        gain: 0.8,
      }),
  ],
  error: [
    0.26,
    0.3,
    (t) => {
      for (const at of [0, 0.12])
        voice(t, {
          at,
          f: 196,
          to: 180,
          len: 0.1,
          wave: 'square',
          cut: 900,
          gain: 0.5,
        })
    },
  ],
  notice: [
    0.9,
    0.34,
    (t) => {
      bell(t, hz('G5'), 0, 0.5)
      bell(t, hz('D6'), 0.13, 0.5, 0.2, { send: 0.4 })
    },
  ],
  join: [
    0.4,
    0.34,
    (t) => {
      voice(t, {
        f: 300,
        to: 620,
        glide: 0.07,
        len: 0.12,
        decay: 0.05,
        gain: 0.7,
      })
      bell(t, hz('D5'), 0.04, 0.4, 0.09)
    },
  ],
  equip: [
    0.32,
    0.42,
    (t) => {
      air(t, { len: 0.03, cut: 2600, q: 2, gain: 0.8, decay: 0.01 })
      air(t, { at: 0.07, len: 0.04, cut: 1700, q: 2, gain: 1, decay: 0.014 })
      thud(t, 260, 0.07, 0.6, 0.12)
      bell(t, 1175, 0.08, 0.22, 0.06)
    },
  ],
  buy: [
    0.9,
    0.36,
    (t) => {
      bell(t, hz('B5'), 0, 0.5, 0.05)
      bell(t, hz('E6'), 0.075, 0.6, 0.18, { send: 0.3 })
      air(t, { at: 0.07, len: 0.18, cut: 8000, q: 1, gain: 0.12, decay: 0.05 })
    },
  ],
  reward: [
    1.5,
    0.38,
    (t) => {
      for (const [i, n] of ['C5', 'E5', 'G5', 'C6', 'E6'].entries())
        bell(t, hz(n), i * 0.085, 0.42, i === 4 ? 0.3 : 0.14, { send: 0.5 })
      air(t, {
        at: 0.3,
        len: 0.7,
        cut: 6000,
        cutTo: 9500,
        q: 1,
        gain: 0.1,
        attack: 0.1,
        decay: 0.2,
      })
    },
  ],
  coins: [
    0.9,
    0.3,
    (t) => {
      for (let i = 0; i < 7; i++)
        bell(t, 1500 * 1.075 ** i, i * 0.085, 0.4, 0.06, {
          pan: i % 2 ? 0.2 : -0.2,
        })
    },
  ],

  // The countdown and the round
  tick: [
    0.22,
    0.4,
    (t) => {
      voice(t, { f: 660, len: 0.18, decay: 0.045, wave: 'tri', gain: 0.8 })
      thud(t, 220, 0, 0.4, 0.09)
    },
  ],
  go: [
    0.8,
    0.46,
    (t) => {
      for (const [f, gain] of [
        [660, 0.4],
        [990, 0.4],
        [1320, 0.25],
      ])
        voice(t, {
          f,
          len: 0.55,
          decay: 0.16,
          wave: 'saw',
          cut: 5200,
          cutTo: 900,
          gain,
          send: 0.3,
        })
      thud(t, 180, 0, 0.8, 0.25)
      air(t, {
        len: 0.4,
        cut: 2500,
        cutTo: 7000,
        q: 0.8,
        gain: 0.3,
        decay: 0.12,
      })
    },
  ],
  start: [
    1,
    0.5,
    (t) => {
      air(t, {
        len: 0.75,
        cut: 260,
        cutTo: 3600,
        q: 1.4,
        gain: 0.7,
        attack: 0.5,
        release: 0.2,
      })
      voice(t, {
        f: 90,
        to: 360,
        len: 0.7,
        wave: 'saw',
        cut: 300,
        cutTo: 1800,
        gain: 0.3,
        attack: 0.4,
        release: 0.2,
      })
      thud(t, 130, 0.62, 0.9, 0.35)
    },
  ],
  clock: [
    0.12,
    0.26,
    (t) =>
      voice(t, {
        f: 1250,
        to: 1000,
        len: 0.1,
        decay: 0.018,
        wave: 'tri',
        gain: 0.8,
      }),
  ],
  alarm: [
    1.15,
    0.34,
    (t) => {
      for (const at of [0, 0.55])
        voice(t, {
          at,
          f: 392,
          to: 740,
          glide: 0.36,
          len: 0.46,
          wave: 'saw',
          unison: 2,
          cut: 2100,
          q: 1.2,
          attack: 0.03,
          release: 0.12,
          gain: 0.5,
          send: 0.3,
        })
    },
  ],
  warn: [
    0.16,
    0.26,
    (t) => {
      for (const at of [0, 0.075])
        voice(t, {
          at,
          f: 932,
          len: 0.05,
          wave: 'square',
          cut: 3000,
          gain: 0.5,
          release: 0.015,
        })
    },
  ],

  // Discs
  throw: [
    0.36,
    0.55,
    (t) => {
      air(t, {
        len: 0.24,
        cut: 700,
        cutTo: 3400,
        sweep: 0.12,
        q: 1.3,
        gain: 0.8,
        attack: 0.02,
        decay: 0.08,
      })
      voice(t, {
        f: 980,
        to: 290,
        glide: 0.2,
        len: 0.32,
        wave: 'saw',
        cut: 2600,
        cutTo: 700,
        q: 2,
        gain: 0.35,
        decay: 0.09,
        tremolo: 0.8,
        beat: 34,
      })
    },
  ],
  catch: [
    0.28,
    0.34,
    (t) => {
      metal(t, { f: 1240, parts: [1, 1.51, 2.62], decay: 0.055, gain: 0.5 })
      thud(t, 300, 0, 0.5, 0.09)
    },
  ],
  spark: [
    0.42,
    0.32,
    (t) => {
      metal(t, { f: 870, parts: [1, 2.76, 5.4], decay: 0.09, gain: 0.5 })
      air(t, { len: 0.06, cut: 5200, q: 0.9, gain: 0.5, decay: 0.015 })
      thud(t, 180, 0, 0.6, 0.11)
    },
  ],
  clash: [
    1,
    0.46,
    (t) => {
      metal(t, {
        f: 590,
        parts: [1, 1.48, 2.1, 2.76, 3.9, 5.3],
        decay: 0.2,
        gain: 0.5,
        send: 0.35,
      })
      air(t, {
        len: 0.1,
        cut: 6200,
        cutTo: 2600,
        q: 0.8,
        gain: 0.8,
        decay: 0.025,
      })
      thud(t, 210, 0, 0.8, 0.16)
    },
  ],
  dash: [
    0.34,
    0.52,
    (t) => {
      air(t, {
        len: 0.28,
        cut: 420,
        cutTo: 4200,
        sweep: 0.16,
        q: 1.1,
        gain: 0.8,
        attack: 0.03,
        decay: 0.09,
      })
      voice(t, {
        f: 130,
        to: 420,
        glide: 0.14,
        len: 0.22,
        wave: 'tri',
        gain: 0.5,
        decay: 0.08,
      })
    },
  ],
  dodge: [
    0.6,
    0.36,
    (t) => {
      voice(t, {
        f: 460,
        to: 1900,
        glide: 0.11,
        len: 0.15,
        gain: 0.5,
        attack: 0.01,
      })
      bell(t, hz('B6'), 0.1, 0.3, 0.1, { send: 0.4 })
      bell(t, hz('E7'), 0.16, 0.2, 0.09, { send: 0.4 })
    },
  ],
  block: [
    0.8,
    0.46,
    (t) => {
      voice(t, {
        f: 390,
        to: 170,
        glide: 0.3,
        len: 0.6,
        decay: 0.15,
        fm: 3,
        ratio: 1.5,
        gain: 0.7,
        send: 0.2,
      })
      metal(t, {
        f: 1500,
        parts: [1, 1.34, 1.77],
        decay: 0.12,
        gain: 0.25,
        send: 0.3,
      })
      thud(t, 140, 0, 0.8, 0.2)
    },
  ],

  // Power-ups
  spawn: [
    0.5,
    0.2,
    (t) => {
      bell(t, hz('E6'), 0, 0.3, 0.08)
      bell(t, hz('B6'), 0.07, 0.3, 0.1)
    },
  ],
  boost: [
    0.62,
    0.38,
    (t) => {
      for (const [i, n] of ['A4', 'D5', 'A5'].entries())
        voice(t, {
          at: i * 0.075,
          f: hz(n) * 0.9,
          to: hz(n),
          glide: 0.05,
          len: i === 2 ? 0.34 : 0.1,
          decay: i === 2 ? 0.11 : 0,
          wave: 'saw',
          cut: 3400,
          gain: 0.42,
          send: 0.25,
        })
    },
  ],
  guard: [
    0.85,
    0.38,
    (t) => {
      for (const n of ['D5', 'A5', 'E6'])
        voice(t, {
          f: hz(n),
          len: 0.75,
          attack: 0.07,
          decay: 0.2,
          tremolo: 0.55,
          beat: 15,
          gain: 0.35,
          send: 0.3,
        })
      air(t, {
        len: 0.4,
        cut: 3000,
        cutTo: 8000,
        q: 2,
        gain: 0.12,
        attack: 0.12,
      })
    },
  ],
  mega: [
    0.8,
    0.46,
    (t) => {
      voice(t, {
        f: 62,
        to: 247,
        glide: 0.42,
        len: 0.66,
        wave: 'saw',
        unison: 3,
        spread: 22,
        cut: 260,
        cutTo: 3000,
        q: 2,
        gain: 0.55,
        attack: 0.02,
        release: 0.22,
      })
      bell(t, hz('B4'), 0.4, 0.5, 0.12, { send: 0.3 })
    },
  ],

  // Knockouts
  slice: [
    1.35,
    0.8,
    (t) => {
      // The blade
      air(t, {
        len: 0.14,
        cut: 7600,
        cutTo: 2300,
        q: 1,
        gain: 1.3,
        attack: 0.004,
        decay: 0.05,
      })
      metal(t, {
        f: 2850,
        parts: [1, 1.42, 2.13],
        decay: 0.1,
        gain: 0.34,
        send: 0.25,
      })
      // The body opens
      for (const [at, cut, cutTo, gain, beat] of [
        [0.09, 2900, 520, 2.3, 27],
        [0.26, 1700, 420, 1.5, 21],
      ])
        air(t, {
          at,
          len: 0.32,
          cut,
          cutTo,
          q: 2.2,
          gain,
          attack: 0.008,
          decay: 0.1,
          tremolo: 0.8,
          beat,
          seed: beat,
        })
      voice(t, {
        at: 0.09,
        f: 420,
        to: 105,
        glide: 0.18,
        len: 0.3,
        wave: 'tri',
        decay: 0.09,
        gain: 0.5,
        tremolo: 0.5,
        beat: 19,
      })
      // Drops of goo
      const roll = dice(5)
      for (let i = 0; i < 12; i++) {
        const f = 420 + roll() * 640
        voice(t, {
          at: 0.24 + i * 0.05 + roll() * 0.04,
          f,
          to: f * 1.9,
          glide: 0.03,
          len: 0.045,
          decay: 0.015,
          gain: 0.42 - i * 0.018,
        })
      }
      // Both halves land
      for (const [at, gain] of [
        [0.72, 1],
        [0.88, 0.6],
      ]) {
        thud(t, 190, at, gain * 0.5, 0.17)
        air(t, {
          at,
          len: 0.18,
          cut: 2100,
          cutTo: 420,
          q: 1.3,
          gain: gain * 1.7,
          decay: 0.05,
          seed: 9,
        })
      }
    },
  ],
  yelp: [
    0.62,
    0.5,
    (t) => {
      mouth(t, {
        len: 0.11,
        f: 420,
        to: 860,
        a: [420, 1700],
        b: [820, 2100],
        gain: 0.7,
      })
      mouth(t, {
        at: 0.1,
        len: 0.42,
        f: 880,
        to: 250,
        a: [900, 1900],
        b: [380, 900],
        gain: 0.8,
        vibrato: 0.05,
      })
    },
  ],
  zap: [
    0.85,
    0.6,
    (t) => {
      air(t, {
        len: 0.6,
        cut: 3600,
        cutTo: 260,
        q: 1.2,
        gain: 1,
        decay: 0.2,
        tremolo: 0.8,
        beat: 41,
      })
      voice(t, {
        f: 420,
        to: 48,
        glide: 0.5,
        len: 0.6,
        wave: 'saw',
        cut: 1900,
        cutTo: 200,
        gain: 0.6,
        decay: 0.24,
      })
      thud(t, 120, 0.05, 0.8, 0.3)
    },
  ],
  score: [
    0.8,
    0.42,
    (t) => {
      for (const [i, n] of ['G5', 'D6'].entries()) {
        bell(t, hz(n), i * 0.09, 0.5, i ? 0.2 : 0.07, { send: 0.3 })
        voice(t, {
          at: i * 0.09,
          f: hz(n) / 2,
          len: 0.2,
          decay: 0.07,
          wave: 'square',
          cut: 2400,
          gain: 0.2,
        })
      }
    },
  ],
  doomed: [
    1,
    0.62,
    (t) => {
      voice(t, {
        f: 330,
        to: 70,
        glide: 0.75,
        len: 0.9,
        wave: 'tri',
        gain: 0.6,
        decay: 0.4,
        vibrato: 0.03,
        speed: 7,
      })
      thud(t, 95, 0, 0.9, 0.5)
    },
  ],

  // The arenas
  laser: [
    1,
    0.36,
    (t) => {
      voice(t, {
        f: 70,
        to: 210,
        glide: 0.5,
        len: 0.9,
        wave: 'saw',
        unison: 2,
        spread: 25,
        cut: 500,
        cutTo: 2600,
        q: 3,
        gain: 0.5,
        attack: 0.25,
        release: 0.3,
        tremolo: 0.5,
        beat: 50,
      })
      voice(t, {
        at: 0.35,
        f: 1500,
        to: 520,
        glide: 0.25,
        len: 0.4,
        gain: 0.25,
        decay: 0.12,
      })
    },
  ],
  fall: [
    0.85,
    0.15,
    (t) =>
      voice(t, {
        f: 1750,
        to: 480,
        len: 0.8,
        gain: 0.5,
        attack: 0.2,
        release: 0.06,
        vibrato: 0.012,
        speed: 13,
      }),
  ],
  impact: [
    1.1,
    0.75,
    (t) => {
      thud(t, 125, 0, 1.2, 0.6)
      air(t, {
        len: 0.8,
        cut: 1700,
        cutTo: 130,
        q: 0.7,
        pass: 'low',
        gain: 1,
        decay: 0.19,
      })
      const roll = dice(11)
      for (let i = 0; i < 8; i++)
        air(t, {
          at: 0.12 + roll() * 0.5,
          len: 0.04,
          cut: 1200 + roll() * 2600,
          q: 3,
          gain: 0.35,
          decay: 0.012,
          seed: i,
        })
    },
  ],
  beam: [
    1.2,
    0.18,
    (t) => {
      voice(t, {
        f: 420,
        to: 640,
        len: 1.1,
        vibrato: 0.16,
        speed: 7,
        gain: 0.5,
        attack: 0.15,
        release: 0.4,
        send: 0.3,
      })
      voice(t, {
        f: 844,
        to: 1286,
        len: 1.1,
        vibrato: 0.16,
        speed: 7,
        gain: 0.16,
        attack: 0.2,
        release: 0.4,
      })
    },
  ],
  stun: [
    0.5,
    0.38,
    (t) => {
      const roll = dice(3)
      for (let i = 0; i < 13; i++)
        voice(t, {
          at: i * 0.028,
          f: 160 + roll() * 1500,
          len: 0.03,
          wave: 'square',
          cut: 4200,
          gain: 0.45 - i * 0.025,
          release: 0.006,
        })
      air(t, {
        len: 0.4,
        cut: 4600,
        q: 1,
        gain: 0.4,
        decay: 0.12,
        tremolo: 1,
        beat: 48,
      })
    },
  ],
  emote: [
    0.36,
    0.36,
    (t) => {
      mouth(t, {
        len: 0.11,
        f: 390,
        to: 520,
        a: [380, 1500],
        b: [560, 1900],
        gain: 0.6,
      })
      mouth(t, {
        at: 0.13,
        len: 0.19,
        f: 560,
        to: 720,
        a: [420, 2100],
        b: [760, 1500],
        gain: 0.7,
      })
    },
  ],

  // Results
  roundWin: [
    1.5,
    0.44,
    (t) => {
      for (const [i, n] of ['D5', 'G5', 'B5', 'D6'].entries())
        bell(t, hz(n), i * 0.09, 0.42, i === 3 ? 0.3 : 0.12, { send: 0.45 })
      for (const n of ['G4', 'B4', 'D5'])
        voice(t, {
          at: 0.27,
          f: hz(n),
          len: 0.8,
          decay: 0.24,
          wave: 'saw',
          cut: 3000,
          cutTo: 700,
          gain: 0.2,
          send: 0.3,
        })
    },
  ],
  roundLose: [
    1.1,
    0.38,
    (t) => {
      for (const [i, n] of ['B4', 'G4', 'E4'].entries())
        voice(t, {
          at: i * 0.15,
          f: hz(n),
          len: i === 2 ? 0.7 : 0.17,
          decay: i === 2 ? 0.2 : 0,
          wave: 'tri',
          gain: 0.5,
          send: 0.4,
        })
    },
  ],
  victory: [
    3.4,
    0.56,
    (t) => {
      const brass = (n, at, len, gain = 0.3) =>
        voice(t, {
          at,
          f: hz(n),
          len,
          wave: 'saw',
          unison: 3,
          spread: 9,
          cut: 900,
          cutTo: 3600,
          sweep: 0.09,
          gain,
          attack: 0.012,
          release: 0.09,
          vibrato: len > 0.6 ? 0.007 : 0,
          late: 0.3,
          send: 0.35,
        })
      for (const [at, len, ...chord] of [
        [0, 0.12, 'G4', 'C5', 'E5'],
        [0.15, 0.12, 'G4', 'C5', 'E5'],
        [0.3, 0.12, 'G4', 'C5', 'E5'],
        [0.45, 0.4, 'A4', 'C5', 'F5'],
        [0.9, 0.4, 'B4', 'D5', 'G5'],
        [1.35, 1.35, 'C5', 'E5', 'G5', 'C6'],
      ])
        for (const n of chord) brass(n, at, len)
      for (const [f, at] of [
        [131, 0],
        [87, 0.45],
        [98, 0.9],
        [131, 1.35],
        [65, 1.35],
      ])
        thud(t, f * 1.6, at, 0.7, 0.35)
      for (let i = 0; i < 9; i++)
        bell(
          t,
          hz(['C6', 'E6', 'G6', 'C7'][i % 4]),
          1.4 + i * 0.1,
          0.16,
          0.12,
          { send: 0.5, pan: i % 2 ? 0.5 : -0.5 },
        )
    },
  ],
  defeat: [
    2.3,
    0.44,
    (t) => {
      for (const [i, n] of ['G4', 'F#4', 'F4', 'E4'].entries())
        voice(t, {
          at: i * 0.34,
          f: hz(n),
          len: i === 3 ? 0.95 : 0.3,
          wave: 'saw',
          cut: i === 3 ? 1500 : 500,
          cutTo: i === 3 ? 380 : 1500,
          sweep: i === 3 ? 0.8 : 0.2,
          q: 2.4,
          gain: 0.45,
          attack: 0.03,
          release: i === 3 ? 0.4 : 0.06,
          vibrato: i === 3 ? 0.02 : 0,
          send: 0.25,
        })
    },
  ],
}

export const effectNames = Object.keys(recipes)
export function effect(name) {
  const [seconds, peak, play] = recipes[name]
  const t = tape(seconds, effectRate)
  play(t)
  room(t, { level: 0.5, decay: 0.7 })
  // End in silence, so that nothing clicks.
  const fade = Math.round(effectRate * 0.03)
  for (const side of [t.l, t.r])
    for (let i = 0; i < fade; i++) side[t.n - 1 - i] *= i / fade
  return finish(t, { peak, stereo: false })
}
