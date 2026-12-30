import { fetchDailyGoal } from '../api/daily-goal'
import { useDailyGoalStore } from '../stores'

let inFlight: Promise<void> | null = null
let sessionId = 0

const runLoad = async () => {
  const { setDailyGoal, setLoadStatus, reset } = useDailyGoalStore.getState()
  const startedIn = sessionId

  setLoadStatus('loading')

  try {
    const dailyGoal = await fetchDailyGoal()
    if (startedIn !== sessionId) return

    if (dailyGoal) {
      setDailyGoal(dailyGoal)
      setLoadStatus('ready')
    } else {
      // No record yet (new user or guest) is a success, not an error.
      reset()
    }
  } catch {
    if (startedIn !== sessionId) return
    setLoadStatus('error')
  }
}

/**
 * Makes any load still in flight drop its result, and lets the next call to
 * loadDailyGoal start a new fetch.
 */
export const discardDailyGoalLoad = (): void => {
  sessionId += 1
  inFlight = null
}

/**
 * Loads the daily goal from the server and sets it in the state.
 *
 * The status is what lets the UI tell "not fetched yet" apart from "the goal is
 * actually zero", so it is always moved out of 'loading' — including on failure.
 *
 * @returns A promise that resolves when the daily goal has been loaded.
 */
export const loadDailyGoal = (): Promise<void> => {
  if (!inFlight) {
    const load = runLoad().finally(() => {
      if (inFlight === load) {
        inFlight = null
      }
    })
    inFlight = load
  }

  return inFlight
}
