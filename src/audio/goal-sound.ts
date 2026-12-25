import type { GoalBirdId } from '../calc/goals'
import { playSound } from './play'

/** The call played when a goal of that kind is created (a budget uses the owl). The kingfisher and the sparrow are not goal kinds any more. */
const SOUND_FILES: Partial<Record<GoalBirdId, string>> = {
  jay: 'jay.mp3', // a saving goal
  cuckoo: 'cuckoo.mp3', // a debt
  eagle: 'eagle.mp3', // an investment
  owl: 'owl.mp3', // a budget
}

export function goalSoundFile(bird: GoalBirdId): string | null {
  return SOUND_FILES[bird] ?? null
}

/** Plays the call of the bird of a goal that was just created. */
export async function playGoalSound(bird: GoalBirdId): Promise<void> {
  const file = goalSoundFile(bird)
  if (file) await playSound(file)
}

/** Plays the owl, when a budget is created. */
export async function playBudgetSound(): Promise<void> {
  await playGoalSound('owl')
}
