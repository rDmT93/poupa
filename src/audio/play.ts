/**
 * Plays one of the short sounds in public/sounds once, unless the user turned the sounds off in Settings.
 * Callers run it from a tap, so the browser allows the sound.
 */

import { readSound } from '../data/settings'

const VOLUME = 0.7

export async function playSound(file: string): Promise<void> {
  if (!(await readSound())) return
  const audio = new Audio(`${import.meta.env.BASE_URL}sounds/${file}`)
  audio.volume = VOLUME
  audio.loop = false
  await audio.play().catch(() => {})
}
