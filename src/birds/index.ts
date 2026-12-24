import type { BirdId } from '../calc/budget'
import hoopoe from './hoopoe.svg'
import sparrow from './sparrow.svg'
import kingfisher from './kingfisher.svg'
import magpie from './magpie.svg'
import hen from './hen.svg'

export const birdImages: Record<BirdId, string> = { hoopoe, sparrow, kingfisher, magpie, hen }

import beeEater from './bee-eater.svg'
import jay from './jay.svg'
import owl from './owl.svg'
import eagle from './eagle.svg'
import cuckoo from './cuckoo.svg'
import type { GoalBirdId } from '../calc/goals'

export const goalBirdImages: Record<GoalBirdId, string> = { 'bee-eater': beeEater, jay, kingfisher, sparrow, owl, eagle, cuckoo }
