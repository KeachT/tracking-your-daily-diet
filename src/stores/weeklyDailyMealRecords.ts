import { create } from 'zustand'

import { DailyMealRecord } from '../API'
import { FetchStatus } from '../constants'

export type WeeklyDailyMealRecordsState = {
  weeklyDailyMealRecords: DailyMealRecord[]
  loadStatus: FetchStatus
  setWeeklyDailyMealRecords: (weeklyDailyMealRecords: DailyMealRecord[]) => void
  setLoadStatus: (loadStatus: FetchStatus) => void
  reset: () => void
}

export const useWeeklyDailyMealRecordsStore =
  create<WeeklyDailyMealRecordsState>((set) => ({
    weeklyDailyMealRecords: [],
    loadStatus: 'idle',
    setWeeklyDailyMealRecords: (newWeeklyDailyMealRecords) =>
      set({ weeklyDailyMealRecords: newWeeklyDailyMealRecords }),
    setLoadStatus: (loadStatus) => set({ loadStatus }),
    reset: () => set({ weeklyDailyMealRecords: [], loadStatus: 'ready' }),
  }))
