import { clips, file } from './clips.js'

// Plays the effects and the music. Browsers allow sound only after a tap or a
// key, so everything here also works while there is no audio yet.
const volume = { effects: 0.85, music: 0.5 }
// The last part of a round is a little faster and higher.
const hurry = 2 ** (1 / 12)

export function createSound(user) {
  const buffers = {},
    asked = new Set(),
    lastPlayed = {},
    lastTake = {}
  let ctx, effects, music, dip, worker, recordings
  let delay = 0
  let song = null, // The music that belongs to the current screen
    playing = null, // and what is heard now.
    calm = 1,
    touched = -1e9
  try {
    // Let music from other apps continue, and respect the silent switch.
    if (navigator.audioSession) navigator.audioSession.type = 'ambient'
  } catch {}

  function store({ name, channels, rate }) {
    const buffer = new AudioBuffer({
      length: channels[0].length,
      numberOfChannels: channels.length,
      sampleRate: rate,
    })
    channels.forEach((data, i) => buffer.copyToChannel(data, i))
    buffers[name] = buffer
    if (song?.parts.includes(name)) perform()
  }
  // All effects are in one file of recordings. See tools/sounds.py.
  async function record() {
    try {
      const data = await (await fetch(file)).arrayBuffer()
      // Decoding needs no tap, unlike playing.
      const all = await new OfflineAudioContext(1, 1, 32000).decodeAudioData(
        data,
      )
      // Decoders add a little silence. The click at the start shows how much.
      const begin = all.getChannelData(0).subarray(0, 8000)
      delay = begin.findIndex((v) => Math.abs(v) > 0.3) / all.sampleRate
      recordings = all
    } catch {
      asked.delete('effects')
    }
  }
  function need(...names) {
    for (const name of names) {
      if (asked.has(name)) continue
      asked.add(name)
      if (name === 'effects') {
        record()
        continue
      }
      // Browsers without module workers play the effects without music.
      try {
        if (!worker) {
          worker = new Worker('/sound-worker.js', { type: 'module' })
          worker.onmessage = (e) => store(e.data)
        }
        worker.postMessage(name)
      } catch {}
    }
  }
  function prepare() {
    if (user.sound) need('effects')
    if (user.music && song) need(...song.parts)
  }

  function open() {
    ctx = new AudioContext()
    const limiter = ctx.createDynamicsCompressor()
    limiter.threshold.value = -10
    limiter.ratio.value = 8
    limiter.attack.value = 0.002
    limiter.release.value = 0.15
    limiter.connect(ctx.destination)
    effects = ctx.createGain()
    effects.gain.value = volume.effects
    effects.connect(limiter)
    dip = ctx.createGain()
    dip.connect(limiter)
    music = ctx.createGain()
    music.gain.value = volume.music * calm
    music.connect(dip)
  }
  function wake() {
    if (!user.sound && !user.music) return
    touched = performance.now()
    try {
      if (!ctx) {
        open()
        prepare()
        perform()
      }
      if (ctx.state !== 'running') ctx.resume().catch(() => {})
    } catch {}
  }
  for (const type of ['pointerup', 'touchend', 'click', 'keydown'])
    window.addEventListener(type, wake, { capture: true, passive: true })
  // Nothing plays while the game is in the background.
  document.addEventListener('visibilitychange', () => {
    if (!ctx) return
    if (document.hidden) ctx.suspend().catch(() => {})
    else if (user.sound || user.music) ctx.resume().catch(() => {})
  })
  // Sounds that start on a sleeping device would all be heard at once later.
  const awake = () =>
    ctx && (ctx.state === 'running' || performance.now() - touched < 400)

  // Nobody throws the same way twice. Take another recording every time, a
  // little faster or slower, and louder or softer.
  function pick(name) {
    const count = clips[name].length
    let take = Math.floor(Math.random() * count)
    if (take === lastTake[name]) take = (take + 1) % count
    lastTake[name] = take
    return clips[name][take]
  }
  function play(name, { gain = 1, pan = 0, rate = 1, wait = 0 } = {}) {
    if (!user.sound || !awake() || gain < 0.02) return
    // A download that failed gets another chance.
    if (!recordings) return need('effects')
    const at = ctx.currentTime + wait
    if (Math.abs(at - (lastPlayed[name] ?? -1)) < 0.035) return
    lastPlayed[name] = at
    const source = ctx.createBufferSource(),
      level = ctx.createGain(),
      [start, length] = pick(name)
    source.buffer = recordings
    source.playbackRate.value = rate * (0.96 + Math.random() * 0.08)
    level.gain.value = gain * (0.86 + Math.random() * 0.14)
    source.connect(level)
    if (pan && ctx.createStereoPanner) {
      const side = ctx.createStereoPanner()
      side.pan.value = pan
      level.connect(side)
      side.connect(effects)
    } else level.connect(effects)
    source.start(at, start + delay, length)
  }

  const place = (p, at) => p.from + (at - p.at) * p.rate
  function hush(p, seconds) {
    if (!p) return
    const at = ctx.currentTime
    p.out.gain.cancelScheduledValues(at)
    p.out.gain.setTargetAtTime(0, at, seconds / 4)
    for (const { source } of p.parts.values()) source.stop(at + seconds)
  }
  // Bring what is heard in line with what belongs to the screen.
  function perform() {
    if (!ctx) return
    if (!song || !user.music) {
      hush(playing, 0.4)
      playing = null
      return
    }
    if (playing?.song !== song) {
      const ready = song.parts.find((name) => buffers[name])
      if (!ready) {
        // Keep the old music until the new one can start, but not in a match.
        if (song.key !== 'menu') {
          hush(playing, 0.4)
          playing = null
        }
        return
      }
      hush(playing, song.key === 'menu' ? 1.2 : 0.5)
      const wait = Math.max(0, song.due - performance.now() / 1000)
      const out = ctx.createGain()
      out.connect(music)
      const at = ctx.currentTime + wait + 0.03
      // A match keeps its beat when the music is late. A menu starts at one.
      const late =
        song.key === 'menu'
          ? 0
          : Math.max(0, performance.now() / 1000 - song.due)
      out.gain.setValueAtTime(0.0001, at)
      out.gain.linearRampToValueAtTime(1, at + 0.25)
      playing = {
        song,
        out,
        at,
        rate: 1,
        from: buffers[ready].duration - song.lead + late + 0.03,
        parts: new Map(),
      }
    }
    for (const name of song.parts) {
      const buffer = buffers[name]
      if (!buffer || playing.parts.has(name)) continue
      const source = ctx.createBufferSource(),
        level = ctx.createGain()
      source.buffer = buffer
      source.loop = true
      source.playbackRate.value = playing.rate
      level.gain.value = name === 'rush' && !song.rush ? 0 : 1
      source.connect(level)
      level.connect(playing.out)
      const at = Math.max(ctx.currentTime + 0.03, playing.at)
      source.start(at, place(playing, at) % buffer.duration)
      playing.parts.set(name, { source, level })
    }
    if (song.rush && playing.rate === 1) {
      const at = ctx.currentTime + 0.05
      playing.from = place(playing, at)
      playing.at = at
      playing.rate = hurry
      for (const { source } of playing.parts.values())
        source.playbackRate.setValueAtTime(hurry, at)
      playing.parts.get('rush')?.level.gain.setTargetAtTime(1, at, 0.4)
    }
  }
  // `lead` is the time until the first beat of the first bar.
  function change(key, parts, { lead = 0, wait = 0 } = {}) {
    song = { key, parts, lead, due: performance.now() / 1000 + wait }
    if (user.music && ctx) need(...parts)
    perform()
  }

  return {
    play,
    prepare,
    menu(wait) {
      if (song?.key !== 'menu') change('menu', ['menu'], { wait })
      this.calm(1)
    },
    battle(key, arena, lead) {
      if (song?.key === key) return
      // Each arena has its own melody. Forget the ones that are not in use.
      for (const name of Object.keys(buffers))
        if (name.startsWith('lead') && name !== 'lead' + arena) {
          delete buffers[name]
          asked.delete(name)
        }
      change(key, ['band', 'lead' + arena, 'rush'], { lead })
      this.calm(1)
    },
    // Calculate the music of a coming match in advance.
    expect(arena) {
      if (!user.music || !ctx) return
      need('band', 'rush')
      if (arena >= 0) need('lead' + arena)
    },
    rush() {
      if (!song || song.rush) return
      song.rush = true
      perform()
    },
    // Softer music behind menus, banners and after a knockout.
    calm(level) {
      if (level === calm) return
      calm = level
      music?.gain.setTargetAtTime(volume.music * calm, ctx.currentTime, 0.12)
    },
    // Make room for one important moment.
    duck(seconds = 0.5) {
      if (!ctx) return
      const at = ctx.currentTime
      dip.gain.cancelScheduledValues(at)
      dip.gain.setTargetAtTime(0.3, at, 0.02)
      dip.gain.setTargetAtTime(1, at + seconds, 0.25)
    },
    // After a switch in the settings.
    refresh() {
      wake()
      prepare()
      perform()
      if (!user.sound && !user.music) ctx?.suspend().catch(() => {})
    },
  }
}
