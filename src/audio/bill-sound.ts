import { playSound } from './play'

/** The white stork's bill clattering, played once when a new fixed bill is created (credits in Settings > Credits). */
export function playBillSound(): Promise<void> {
  return playSound('stork.mp3')
}
