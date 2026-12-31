import { createId } from '@paralleldrive/cuid2'
import { sort, sum } from 'radash'

import { MealCategoryName } from '@/constants'

import {
  CreateDailyMealRecordInput,
  CreateDailyMealRecordMutationVariables,
  DailyMealRecord,
  FoodItem,
  ListDailyMealRecordsQueryVariables,
  UpdateDailyMealRecordInput,
  UpdateDailyMealRecordMutationVariables,
  UserMealPreset,
} from '../../API'
import {
  addDailyMealRecord,
  fetchDailyMealRecords,
  updDailyMealRecord,
} from '../../api/daily-meal-record'
import {
  DailyMealRecordState,
  useDailyMealRecordStore,
} from './stores/dailyMealRecord'
import { FormData, FormField, FormsType } from './types'

export { createFoodInitialValues } from '../../utils/createFoodInitialValues'

/**
 * Returns the default meal category based on the current hour of the day.
 *
 * - If the current hour is before 11 AM, it returns `MealCategoryName.BREAKFAST`.
 * - If the current hour is between 11 AM and 2 PM, it returns `MealCategoryName.LUNCH`.
 * - If the current hour is between 2 PM and 5 PM, it returns `MealCategoryName.SNACK`.
 * - If the current hour is after 5 PM, it returns `MealCategoryName.DINNER`.
 *
 * @returns The default meal category for the current time.
 */
export const getDefaultCategory = () => {
  const currentHour = new Date().getHours()
  if (currentHour < 11) {
    return MealCategoryName.BREAKFAST
  }
  if (currentHour < 14) {
    return MealCategoryName.LUNCH
  }
  if (currentHour < 17) {
    return MealCategoryName.SNACK
  }
  return MealCategoryName.DINNER
}

/**
 * Calculates the sum of nutritional values (calories, protein, fat, and carbohydrates)
 * from a given set of forms.
 *
 * @param forms - The forms containing food entries categorized by type.
 * @returns An object containing the summed nutritional values:
 * - `sumCalories`: Total calories from all food entries.
 * - `sumProtein`: Total protein from all food entries.
 * - `sumFat`: Total fat from all food entries.
 * - `sumCarbohydrates`: Total carbohydrates from all food entries.
 */
export const createSumNutritionValues = (forms: FormsType) => {
  const allFoods = Object.values(forms.values).flat()

  const sumCalories = sum(allFoods, (f) => Number(f.calories || 0))
  const sumProtein = sum(allFoods, (f) => Number(f.protein || 0))
  const sumFat = sum(allFoods, (f) => Number(f.fat || 0))
  const sumCarbohydrates = sum(allFoods, (f) => Number(f.carbohydrates || 0))

  return {
    sumCalories,
    sumProtein,
    sumFat,
    sumCarbohydrates,
  }
}

/**
 * Creates initial values for a DailyMealRecord form.
 *
 * @param dailyMealRecord - Optional existing daily meal record to populate values.
 * @returns The initial form values for DailyMealRecord.
 */
export const createDailyMealRecordInitialValues = (
  dailyMealRecord?: DailyMealRecord | null,
) => {
  const mealCategoryMapping = {
    [MealCategoryName.BREAKFAST]: 'breakfast',
    [MealCategoryName.LUNCH]: 'lunch',
    [MealCategoryName.DINNER]: 'dinner',
    [MealCategoryName.SNACK]: 'snack',
  }

  const initialFormValues = Object.values(MealCategoryName).reduce(
    (formValues, mealCategoryName) => {
      const categoryKey = mealCategoryMapping[mealCategoryName]
      const foods =
        (dailyMealRecord?.[
          categoryKey as keyof Pick<
            DailyMealRecord,
            'breakfast' | 'lunch' | 'dinner' | 'snack'
          >
        ] as FoodItem[]) || []
      const sortedFoods = sort([...foods], (f) => f?.calories || 0, true)
      return { ...formValues, [mealCategoryName]: sortedFoods }
    },
    {},
  )

  return initialFormValues
}

// Identifies the most recent load. Not a comparison of date strings, because
// going A -> B -> A would let the first, older response for A through.
let latestLoadId = 0

/**
 * Asynchronously loads daily meal record for a specific date
 * and updates the global dailyMealRecord store state.
 *
 * The record is cleared before fetching so that a failure can never leave the
 * previous date's record in the store.
 *
 * The status is what lets the UI tell "not fetched yet" apart from "no record
 * for this date", so it is always moved out of 'loading' — including on failure.
 *
 * Responses can arrive out of order when the date is switched quickly,
 * so an outdated one is dropped.
 *
 * @param currentDateString - The date string to filter daily meal records by.
 * @returns A Promise that resolves when the daily meal record has been loaded and state updated.
 */
export const loadDailyMealRecord = async (currentDateString: string) => {
  const { setDailyMealRecord, setLoadStatus } =
    useDailyMealRecordStore.getState()

  latestLoadId += 1
  const loadId = latestLoadId

  setLoadStatus('loading')
  setDailyMealRecord(null)

  const variables: ListDailyMealRecordsQueryVariables = {
    filter: {
      date: { eq: currentDateString },
    },
  }

  try {
    const dailyMealRecords = await fetchDailyMealRecords(variables)
    if (loadId !== latestLoadId) {
      return
    }
    setDailyMealRecord(dailyMealRecords[0] || null)
    setLoadStatus('ready')
  } catch {
    if (loadId !== latestLoadId) {
      return
    }
    setLoadStatus('error')
  }
}

/**
 * Saves and sets a DailyMealRecord based on the provided forms and current date string.
 *
 * Saving is refused unless the record was actually loaded.
 *
 * If another load starts while saving, the save still completes but the store
 * is left alone, because it now belongs to that newer load.
 *
 * @param forms - The forms containing the meal data to be saved.
 * @param currentDateString - The current date as a string.
 * @param dailyMealRecord - The existing daily meal record (if any).
 * @param setDailyMealRecord - The function to update the state of daily meal record.
 * @returns A promise that resolves when the daily meal record has been saved and the state has been updated.
 */
export const saveAndSetDailyMealRecord = async (
  forms: FormsType,
  currentDateString: string,
  dailyMealRecord: DailyMealRecord | null,
  setDailyMealRecord: DailyMealRecordState['setDailyMealRecord'],
) => {
  if (useDailyMealRecordStore.getState().loadStatus !== 'ready') {
    throw new Error('Cannot save a daily meal record that has not been loaded')
  }

  const loadId = latestLoadId
  const currentValues = forms.getValues()
  const normalizedFoods = normalizeDailyMealRecordFoods(currentValues)

  if (dailyMealRecord) {
    if (dailyMealRecord.date !== currentDateString) {
      throw new Error('Cannot save a daily meal record loaded for another date')
    }
    const updateDailyMealRecordInput: UpdateDailyMealRecordInput = {
      id: dailyMealRecord.id,
      date: dailyMealRecord.date,
      breakfast: normalizedFoods.breakfast,
      lunch: normalizedFoods.lunch,
      dinner: normalizedFoods.dinner,
      snack: normalizedFoods.snack,
    }
    const variables: UpdateDailyMealRecordMutationVariables = {
      input: updateDailyMealRecordInput,
    }
    const updatedDailyMealRecord = await updDailyMealRecord(variables)
    if (loadId !== latestLoadId) {
      return
    }
    setDailyMealRecord(updatedDailyMealRecord)
  } else {
    const createDailyMealRecordInput: CreateDailyMealRecordInput = {
      id: createId(),
      date: currentDateString,
      breakfast: normalizedFoods.breakfast,
      lunch: normalizedFoods.lunch,
      dinner: normalizedFoods.dinner,
      snack: normalizedFoods.snack,
    }
    const variables: CreateDailyMealRecordMutationVariables = {
      input: createDailyMealRecordInput,
    }
    const newDailyMealRecord = await addDailyMealRecord(variables)
    if (loadId !== latestLoadId) {
      return
    }
    setDailyMealRecord(newDailyMealRecord)
  }
}

/**
 * Normalizes the food items from all meal categories in the given form values.
 *
 * @param values - The form values object containing meal data.
 * @returns An object with normalized food arrays for each meal category.
 */
const normalizeDailyMealRecordFoods = (values: FormData) => {
  const normalizeCategory = (categoryName: string) => {
    const foods = values[categoryName] || []
    return foods.map((food) => {
      const { id, name, calories, protein, carbohydrates, fat } = food
      return {
        id,
        name,
        calories: Number(calories || 0),
        protein: Number(protein || 0),
        carbohydrates: Number(carbohydrates || 0),
        fat: Number(fat || 0),
      }
    })
  }

  return {
    breakfast: normalizeCategory(MealCategoryName.BREAKFAST),
    lunch: normalizeCategory(MealCategoryName.LUNCH),
    dinner: normalizeCategory(MealCategoryName.DINNER),
    snack: normalizeCategory(MealCategoryName.SNACK),
  }
}

/**
 * Converts preset food items to form field format.
 *
 * @param presetFoods - The preset food items to convert.
 * @returns The converted form field data.
 */
export const convertPresetToFormData = (
  presetFoods: FoodItem[],
): FormField[] => {
  return presetFoods.map((presetFood) => ({
    id: createId(),
    name: presetFood.name,
    calories: presetFood.calories?.toString() || '',
    protein: presetFood.protein?.toString() || '',
    carbohydrates: presetFood.carbohydrates?.toString() || '',
    fat: presetFood.fat?.toString() || '',
  }))
}

/**
 * Gets preset foods for a specific meal category.
 *
 * @param userMealPreset - The user meal preset object.
 * @param mealCategoryName - The meal category name.
 * @returns The preset foods for the category or empty array.
 */
export const getPresetFoodsForCategory = (
  userMealPreset: UserMealPreset | null,
  mealCategoryName: MealCategoryName,
): FoodItem[] => {
  if (!userMealPreset) {
    return []
  }

  const categoryKey = mealCategoryName.toLowerCase() as keyof Pick<
    UserMealPreset,
    'breakfast' | 'lunch' | 'dinner' | 'snack'
  >
  const presetFoods = userMealPreset[categoryKey] as FoodItem[] | null

  return presetFoods || []
}

/**
 * Creates form values that apply the preset foods to every meal category.
 * Existing values should be overwritten regardless of whether a category
 * has preset foods or not (empty categories become empty arrays).
 *
 * @param userMealPreset - The loaded preset data for the user.
 * @returns Form values for all categories, or null if no preset exists.
 */
export const createAppliedPresetValues = (
  userMealPreset: UserMealPreset | null,
): FormData | null => {
  if (!userMealPreset) {
    return null
  }

  const categoryNames = Object.values(MealCategoryName) as MealCategoryName[]
  const appliedValues: FormData = {}
  for (const category of categoryNames) {
    const presetFoods = getPresetFoodsForCategory(userMealPreset, category)
    const formData = convertPresetToFormData(presetFoods)
    appliedValues[category] = formData
  }

  return appliedValues
}
