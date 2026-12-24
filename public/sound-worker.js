// Calculates the music away from the page, so the picture never waits for it.
import { tune, musicRate } from './tunes.js'

onmessage = ({ data }) => {
  const channels = tune(data)
  postMessage(
    { name: data, channels, rate: musicRate },
    channels.map((channel) => channel.buffer),
  )
}
