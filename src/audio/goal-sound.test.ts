import { describe, expect, it } from 'vitest'
import { goalSoundFile } from './goal-sound'

describe('goalSoundFile', () => {
  it('has a call for each kind of goal and for the budget owl', () => {
    expect(goalSoundFile('jay')).toBe('jay.mp3')
    expect(goalSoundFile('cuckoo')).toBe('cuckoo.mp3')
    expect(goalSoundFile('eagle')).toBe('eagle.mp3')
    expect(goalSoundFile('owl')).toBe('owl.mp3')
  })

  it('is silent for the birds goals no longer use', () => {
    expect(goalSoundFile('bee-eater')).toBeNull()
    expect(goalSoundFile('kingfisher')).toBeNull()
  })
})
