import { Alert, Button, Stack } from '@mantine/core'
import { IconAlertTriangle, IconRefresh } from '@tabler/icons-react'

import { useCurrentDateStore } from '../../../stores'
import { createWeekDateString, loadWeeklyDailyMealRecords } from '../utils'

export function WeeklyNutritionsLoadError() {
  const currentDate = useCurrentDateStore((state) => state.currentDate)
  const { currentDateString, prevWeekDateString } =
    createWeekDateString(currentDate)

  const handleRetry = () =>
    loadWeeklyDailyMealRecords(currentDateString, prevWeekDateString)

  return (
    <Alert
      color="red"
      icon={<IconAlertTriangle size={16} />}
      title="週間の記録を読み込めませんでした"
    >
      <Stack align="flex-start">
        <Button
          variant="default"
          leftSection={<IconRefresh size={16} />}
          onClick={handleRetry}
        >
          再読み込み
        </Button>
      </Stack>
    </Alert>
  )
}
