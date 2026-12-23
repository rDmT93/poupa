import { describe, expect, it } from 'vitest'
import { birdSoundFile } from './bird-sound'

describe('birdSoundFile', () => {
  it('has a call for the three expense birds', () => {
    expect(birdSoundFile('sparrow')).toBe('sparrow.mp3')
    expect(birdSoundFile('kingfisher')).toBe('kingfisher.mp3')
    expect(birdSoundFile('magpie')).toBe('magpie.mp3')
  })

  it('has the hen for an income', () => {
    expect(birdSoundFile('hen')).toBe('hen.mp3')
  })

  it('is silent for the hoopoe', () => {
    expect(birdSoundFile('hoopoe')).toBeNull()
  })
})
