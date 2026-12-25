/**
 * Plays one of the short sounds in public/sounds once, unless the user turned the sounds off in Settings
 * (`always` is for a tap that asks to hear that very sound, like the play buttons of the birds screen).
 * Callers run it from a tap, so the browser allows the sound. A new sound stops the one still playing.
 */

import { readSound } from '../data/settings'

const VOLUME = 0.7

let current: HTMLAudioElement | null = null

export async function playSound(file: string, options: { always?: boolean } = {}): Promise<void> {
  if (!options.always && !(await readSound())) return
  current?.pause()
  const audio = new Audio(`${import.meta.env.BASE_URL}sounds/${file}`)
  audio.volume = VOLUME
  audio.loop = false
  current = audio
  await audio.play().catch(() => {})
}
