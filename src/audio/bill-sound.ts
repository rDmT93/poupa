/**
 * The white stork's bill clattering, played once when a new fixed bill is created
 * (public/sounds/stork.mp3, credits in public/sounds/CREDITS.md and in Settings),
 * unless the user turned it off in Settings. It runs from a tap, so the browser allows the sound.
 */

import { readBillSound } from '../data/settings'

const SOUND_URL = `${import.meta.env.BASE_URL}sounds/stork.mp3`
const VOLUME = 0.7

export async function playBillSound(): Promise<void> {
  if (!(await readBillSound())) return
  const audio = new Audio(SOUND_URL)
  audio.volume = VOLUME
  audio.loop = false
  await audio.play().catch(() => {})
}
