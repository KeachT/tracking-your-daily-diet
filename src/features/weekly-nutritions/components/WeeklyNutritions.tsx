import { Badge, Stack } from '@mantine/core'
import { useEffect } from 'react'

import { LoadingSkeleton } from '../../../components/LoadingSkeleton'
import { NutritionSummary } from '../../../components/NutritionSummary'
import {
  useCurrentDateStore,
  useDailyGoalStore,
  useWeeklyDailyMealRecordsStore,
} from '../../../stores'
import {
  countWeeklyDateWithFoodsFromDailyMealRecords,
  createAvgWeekNutritionValuesFromDailyMealRecords,
  createWeekDateString,
  createWeeklyNutritionGoals,
  isSaturday,
  isWeeklyNutritionGoalAchieved,
  loadWeeklyDailyMealRecords,
} from '../utils'
import { WeeklyNutritionsLoadError } from './WeeklyNutritionsLoadError'

export function WeeklyNutritions() {
  const currentDate = useCurrentDateStore((state) => state.currentDate)
  const dailyGoal = useDailyGoalStore((state) => state.dailyGoal)
  const weeklyDailyMealRecords = useWeeklyDailyMealRecordsStore(
    (state) => state.weeklyDailyMealRecords,
  )
  const loadStatus = useWeeklyDailyMealRecordsStore((state) => state.loadStatus)

  const { currentDateString, prevWeekDateString } =
    createWeekDateString(currentDate)
  const weeklyDateWithFoodsCount = countWeeklyDateWithFoodsFromDailyMealRecords(
    weeklyDailyMealRecords,
  )
  const {
    avgWeeklyCalories,
    avgWeeklyProtein,
    avgWeeklyFat,
    avgWeeklyCarbohydrates,
  } = createAvgWeekNutritionValuesFromDailyMealRecords(
    weeklyDailyMealRecords,
    weeklyDateWithFoodsCount,
  )

  const nutritionGoals = createWeeklyNutritionGoals(
    avgWeeklyCalories,
    avgWeeklyProtein,
    avgWeeklyFat,
    avgWeeklyCarbohydrates,
    dailyGoal,
  )
  const isWeeklyGoalAchieved = isWeeklyNutritionGoalAchieved(nutritionGoals)
  const isSaturdayDay = isSaturday(currentDate)

  useEffect(() => {
    loadWeeklyDailyMealRecords(currentDateString, prevWeekDateString)
  }, [currentDateString, prevWeekDateString])

  if (loadStatus === 'error') {
    return <WeeklyNutritionsLoadError />
  }

  if (loadStatus !== 'ready') {
    return <LoadingSkeleton height={200} />
  }

  return (
    <Stack gap="sm">
      {isWeeklyGoalAchieved && isSaturdayDay ? (
        <Badge size="lg" variant="light" color="yellow" w="fit-content">
          🎉 週間の目標達成！
        </Badge>
      ) : null}

      <NutritionSummary
        calories={avgWeeklyCalories}
        protein={avgWeeklyProtein}
        fat={avgWeeklyFat}
        carbohydrates={avgWeeklyCarbohydrates}
      />
    </Stack>
  )
}
