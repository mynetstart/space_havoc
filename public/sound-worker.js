// Calculates sounds away from the page, so the picture never waits for them.
import { effect, effectNames, effectRate } from './effects.js'
import { tune, musicRate } from './tunes.js'

function reply(name, channels, rate) {
  postMessage(
    { name, channels, rate },
    channels.map((data) => data.buffer),
  )
}
onmessage = ({ data }) => {
  if (data === 'effects')
    for (const name of effectNames) reply(name, effect(name), effectRate)
  else reply(data, tune(data), musicRate)
}
