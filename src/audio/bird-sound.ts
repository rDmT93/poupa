import type { BirdId } from '../calc/budget'
import { playSound } from './play'

/** The sound file of each bird that has one: the three an expense can show, and the hen of an income. The hoopoe stays silent. */
const SOUND_FILES: Partial<Record<BirdId, string>> = {
  sparrow: 'sparrow.mp3',
  kingfisher: 'kingfisher.mp3',
  magpie: 'magpie.mp3',
  hen: 'hen.mp3',
}

export function birdSoundFile(bird: BirdId): string | null {
  return SOUND_FILES[bird] ?? null
}

/** Plays the call of the bird a movement just earned (the one shown while typing it), if that bird has one. */
export async function playBirdSound(bird: BirdId): Promise<void> {
  const file = birdSoundFile(bird)
  if (file) await playSound(file)
}
