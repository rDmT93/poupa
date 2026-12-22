/**
 * Plays a single hoopoe call once per app launch
 * (public/sounds/hoopoe.mp3, credits in public/sounds/CREDITS.md and in Settings),
unless the user turned it off in Settings.
 * Browsers block sound until the user interacts, so if playback is refused
 * it waits for the first tap or key press.
 */

import { readStartupSound } from '../data/settings'

const SOUND_URL = `${import.meta.env.BASE_URL}sounds/hoopoe.mp3`
const VOLUME = 0.7

let started = false

export async function playStartupSound(): Promise<void> {
  if (started) return
  started = true
  if (!(await readStartupSound())) return

  const audio = new Audio(SOUND_URL)
  audio.volume = VOLUME
  audio.loop = false

  audio.play().catch(() => {
    const events = ['pointerdown', 'keydown'] as const
    const onInteraction = () => {
      events.forEach((e) => window.removeEventListener(e, onInteraction))
      void audio.play().catch(() => {})
    }
    events.forEach((e) => window.addEventListener(e, onInteraction))
  })
}
