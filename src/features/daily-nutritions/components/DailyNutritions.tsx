import { LoadingSkeleton } from '../../../components/LoadingSkeleton'
import { NutritionSummary } from '../../../components/NutritionSummary'
import { useLoadingStateStore, useNutritionNumbersStore } from '../../../stores'
import { useDailyMealRecordStore } from '../../daily-meal-form/stores'

export function DailyNutritions() {
  const isDataLoading = useLoadingStateStore((state) => state.isDataLoading)
  const loadStatus = useDailyMealRecordStore((state) => state.loadStatus)
  const dailyCalories = useNutritionNumbersStore((state) => state.dailyCalories)
  const dailyProtein = useNutritionNumbersStore((state) => state.dailyProtein)
  const dailyFat = useNutritionNumbersStore((state) => state.dailyFat)
  const dailyCarbohydrates = useNutritionNumbersStore(
    (state) => state.dailyCarbohydrates,
  )

  // Not an alert. the page already shows one for this fetch.
  if (loadStatus === 'error') {
    return null
  }

  if (isDataLoading || loadStatus !== 'ready') {
    return <LoadingSkeleton height={200} />
  }

  return (
    <NutritionSummary
      calories={dailyCalories}
      protein={dailyProtein}
      fat={dailyFat}
      carbohydrates={dailyCarbohydrates}
    />
  )
}
