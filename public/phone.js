// Full screen, installing and the back gesture on phones.
const root = document.documentElement
const mode = (name) => window.matchMedia('(display-mode: ' + name + ')').matches
const installed =
  mode('fullscreen') || mode('standalone') || navigator.standalone === true
const phone = window.matchMedia('(pointer: coarse)').matches
// Only iPhones and iPads know this property. They have no install prompt.
const apple = 'standalone' in navigator

// iPhones do not offer vibration to web pages, so they show no switch for it.
export const canBuzz = phone && typeof navigator.vibrate === 'function'
export const canFill = phone && !installed && !!root.requestFullscreen
export async function fill() {
  if (!canFill) return
  try {
    if (!document.fullscreenElement)
      await root.requestFullscreen({ navigationUI: 'hide' })
    await screen.orientation.lock('landscape')
  } catch {}
}
export const leaveFill = () => document.exitFullscreen?.().catch(() => {})

let prompt
export const canInstall = () => !installed && (!!prompt || (phone && apple))
export function install(explain) {
  if (prompt) {
    prompt.prompt()
    prompt = null
  } else explain('Tap Share, then Add to Home Screen')
}
export function watchInstall(changed) {
  window.addEventListener('beforeinstallprompt', (e) => {
    // The offer is in Settings, not on top of a match.
    e.preventDefault()
    prompt = e
    changed()
  })
  window.addEventListener('appinstalled', () => {
    prompt = null
    changed()
  })
}

// The back gesture starts next to the joystick. It closes one screen of the
// game first instead of leaving the page in the middle of a match.
export function catchBack() {
  if (!history.state?.inside) history.pushState({ inside: true }, '')
}
export function onBack(action) {
  window.addEventListener('popstate', () => {
    if (!history.state?.inside) action()
  })
}
