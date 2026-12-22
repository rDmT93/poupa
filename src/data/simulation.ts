import { setTimeShift } from '../calc/dates'
import { db } from './db'

/**
 * Time simulation: lets the user move "today" forward to see how the app behaves. A device preference (kept
 * in `settings`, not in the backup). While it is on, every `todayISO()` is shifted by `days`.
 */
export interface Simulation {
  enabled: boolean
  days: number // days ahead of the real date; 0 = the real day
}

let state: Simulation = { enabled: true, days: 0 } // on by default, for now
const listeners = new Set<() => void>()

export const getSimulation = () => state

export function subscribeSimulation(listener: () => void): () => void {
  listeners.add(listener)
  return () => listeners.delete(listener)
}

function apply(next: Simulation): void {
  state = next
  setTimeShift(next.enabled ? next.days : 0)
  listeners.forEach((l) => l())
}

/** Reads the saved preference (call at start-up and after the data is wiped). */
export async function loadSimulation(): Promise<void> {
  const [enabled, days] = await Promise.all([db.settings.get('timeSimulation'), db.settings.get('timeShiftDays')])
  const shift = typeof days?.value === 'number' && Number.isInteger(days.value) && days.value >= 0 ? days.value : 0
  apply({ enabled: enabled?.value !== false, days: shift })
}

async function save(next: Simulation): Promise<void> {
  apply(next)
  await db.settings.bulkPut([
    { key: 'timeSimulation', value: next.enabled },
    { key: 'timeShiftDays', value: next.days },
  ])
}

/** Turns the simulator on or off. Turning it off returns to the real day. */
export const setSimulationEnabled = (enabled: boolean) => save({ enabled, days: 0 })

export const advanceDays = (n: number) => save({ ...state, days: state.days + n })

export const resetSimulation = () => save({ ...state, days: 0 })
