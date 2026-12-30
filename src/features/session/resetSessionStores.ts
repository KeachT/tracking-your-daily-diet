import type { StoreApi } from 'zustand'

import {
  useDailyGoalStore,
  useNutritionNumbersStore,
  usePresetNutritionNumbersStore,
  useUserMealPresetStore,
  useWeeklyDailyMealRecordsStore,
} from '@/stores'
import { discardDailyGoalLoad } from '@/utils'

import { useDailyMealRecordStore } from '../daily-meal-form/stores'

const resetToInitial = <T>(store: StoreApi<T>): void =>
  store.setState(store.getInitialState())

/**
 * Returns every store that holds the current user's data to its initial state,
 * so nothing carries over to whoever uses this tab next.
 */
export function resetSessionStores(): void {
  discardDailyGoalLoad()

  // Not each store's reset(): that marks the data as 'ready', which would let
  // the next user save before their own data has loaded.
  resetToInitial(useDailyGoalStore)
  resetToInitial(useDailyMealRecordStore)
  resetToInitial(useNutritionNumbersStore)
  resetToInitial(usePresetNutritionNumbersStore)
  resetToInitial(useUserMealPresetStore)
  resetToInitial(useWeeklyDailyMealRecordsStore)
}
