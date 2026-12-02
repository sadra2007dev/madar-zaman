import { Capacitor, registerPlugin } from '@capacitor/core'
import { Preferences } from '@capacitor/preferences'
import type { AppSettings, TaskItem } from '../types'
import { formatJalaliDisplay, getTodayJalaliKey } from './jalali'
import { formatDurationPersian, formatTimeFromMinutes } from './persian'
import { getTasksForDate } from './tasks'

export interface WidgetSummaryPayload {
  jalaliDate: string
  remainingCapacity: string
  completedCount: number
  totalCount: number
  nextTaskTitle: string
  nextTaskTime: string
}

interface WidgetBridgePlugin {
  updateWidget(options: { summaryJson: string }): Promise<void>
}

const WidgetBridge = registerPlugin<WidgetBridgePlugin>('WidgetBridge')

export function buildTodayWidgetSummary(
  tasks: TaskItem[],
  settings: AppSettings,
): WidgetSummaryPayload {
  const todayKey = getTodayJalaliKey()
  const todayTasks = getTasksForDate(tasks, todayKey)

  const totalCount = todayTasks.length
  const completedCount = todayTasks.filter((t) => t.completed).length
  const scheduledMinutes = todayTasks.reduce(
    (sum, t) => sum + Math.max(0, t.endMinutes - t.startMinutes),
    0,
  )
  const activeDayMinutes = settings.activeHoursPerDay * 60
  const remainingMinutes = Math.max(0, activeDayMinutes - scheduledMinutes)

  const remainingCapacity =
    remainingMinutes > 0
      ? `${formatDurationPersian(remainingMinutes)} آزاد`
      : 'ظرفیت امروز پر است'

  const now = new Date()
  const nowMinutes = now.getHours() * 60 + now.getMinutes()
  const incompleteTasks = todayTasks.filter((t) => !t.completed)
  const activeOrUpcoming =
    incompleteTasks.find((t) => t.endMinutes > nowMinutes) ?? incompleteTasks[0] ?? null

  const nextTaskTitle = activeOrUpcoming
    ? activeOrUpcoming.title
    : totalCount > 0
      ? 'همه کارهای امروز انجام شد ✨'
      : 'همه کارهای امروز انجام شد ✨'

  const nextTaskTime = activeOrUpcoming
    ? `از ${formatTimeFromMinutes(activeOrUpcoming.startMinutes)} تا ${formatTimeFromMinutes(activeOrUpcoming.endMinutes)}`
    : ''

  return {
    jalaliDate: formatJalaliDisplay(todayKey, { withWeekday: true }),
    remainingCapacity,
    completedCount,
    totalCount,
    nextTaskTitle,
    nextTaskTime,
  }
}

export async function syncWidgetSummary(
  tasks: TaskItem[],
  settings: AppSettings,
): Promise<void> {
  const summary = buildTodayWidgetSummary(tasks, settings)
  const summaryJson = JSON.stringify(summary)

  try {
    await Preferences.set({
      key: 'widget_summary',
      value: summaryJson,
    })
  } catch {
    // Fail gracefully if Preferences storage is unavailable
  }

  if (Capacitor.isNativePlatform()) {
    try {
      await WidgetBridge.updateWidget({ summaryJson })
    } catch {
      // Fail gracefully if native bridge is unavailable
    }
  }
}
