// Vibration for phones: on and off in turns, in milliseconds.
export const patterns = {
  tap: [12],
  back: [12],
  error: [25, 90, 25],
  buy: [14, 50, 24],
  equip: [12, 70, 18],
  reward: [16, 60, 16, 60, 45],
  notice: [30, 90, 30],
  join: [14],
  tick: [16],
  go: [50],
  alarm: [60, 60, 60, 60, 100],
  warn: [20, 140, 14],
  clock: [12],
  throw: [16],
  catch: [22],
  dash: [26],
  spark: [10],
  clash: [22, 30, 38],
  dodge: [14, 40, 14],
  block: [48, 35, 28],
  stun: [32, 28, 32, 28, 32],
  boost: [18, 45, 28],
  guard: [16, 180, 34],
  mega: [14, 60, 14, 520, 70],
  // The edge first, then the body.
  slice: [18, 45, 70],
  doomed: [90, 45, 170],
  impact: [55, 25, 30],
  roundWin: [26, 80, 26, 80, 60],
  roundLose: [110],
  // On the beats of the two tunes.
  victory: [40, 130, 40, 130, 40, 130, 130, 290, 130, 290, 320],
  defeat: [70, 190, 70, 190, 70, 190, 260],
}

export function createBuzz(wanted) {
  let end = 0,
    power = 0
  return (name, wait = 0) => {
    const pattern = patterns[name]
    if (!pattern || !wanted()) return
    if (navigator.userActivation?.hasBeenActive === false) return
    // A new pattern replaces the old one. Do not cut a strong one short for
    // something small.
    const strength = pattern.reduce((sum, ms, i) => (i % 2 ? sum : sum + ms), 0)
    const now = performance.now()
    if (now < end && strength <= power) return
    power = strength
    end = now + wait * 1000 + pattern.reduce((sum, ms) => sum + ms, 0)
    try {
      navigator.vibrate(wait ? [0, wait * 1000, ...pattern] : pattern)
    } catch {}
  }
}
