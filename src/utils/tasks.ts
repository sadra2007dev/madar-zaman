import type { TaskItem } from '../types'
import { getWeekdayIndex } from './jalali'

/**
 * Checks whether a task occurs on the given Jalali date key (`YYYY-MM-DD`).
 * Recurring tasks appear from their anchor `task.date` onward.
 */
export function doesTaskOccurOnDate(task: TaskItem, dateKey: string): boolean {
  if (task.recurrence === 'daily') {
    return dateKey >= task.date
  }
  if (task.recurrence === 'weekly') {
    if (dateKey < task.date) return false
    const weekday = getWeekdayIndex(dateKey)
    return (task.recurrenceDays ?? []).includes(weekday)
  }
  return task.date === dateKey
}

/**
 * Resolves whether a task is completed on a specific date.
 * For recurring tasks, completion is tracked per-date in `completedDates`.
 */
export function isTaskCompletedOnDate(task: TaskItem, dateKey: string): boolean {
  if (task.recurrence === 'none') {
    return task.completed
  }
  return (task.completedDates ?? []).includes(dateKey)
}

/**
 * Returns tasks scheduled on `dateKey` sorted chronologically,
 * with `completed` resolved accurately for that specific occurrence date.
 */
export function getTasksForDate(tasks: TaskItem[], dateKey: string): TaskItem[] {
  return tasks
    .filter((t) => doesTaskOccurOnDate(t, dateKey))
    .map((t) => ({
      ...t,
      completed: isTaskCompletedOnDate(t, dateKey),
    }))
    .sort((a, b) => a.startMinutes - b.startMinutes)
}

/**
 * Checks whether a candidate task interval overlaps with existing tasks occurring on `dateKey`.
 */
export function findOverlappingTasks(
  tasks: TaskItem[],
  dateKey: string,
  startMinutes: number,
  endMinutes: number,
  excludeTaskId?: string,
): TaskItem[] {
  return tasks.filter(
    (t) =>
      t.id !== excludeTaskId &&
      doesTaskOccurOnDate(t, dateKey) &&
      startMinutes < t.endMinutes &&
      endMinutes > t.startMinutes,
  )
}

/**
 * Finds a clean non-overlapping [startMinutes, endMinutes] slot on `targetDate`
 * preserving the task's original duration.
 */
export function resolveSlotForRollover(
  allTasks: TaskItem[],
  targetDate: string,
  preferredStart: number,
  durationMinutes: number,
  dayStartHour = 7,
): { startMinutes: number; endMinutes: number } {
  const duration = Math.max(15, Math.min(720, durationMinutes))
  const existing = getTasksForDate(allTasks, targetDate)

  const fits = (start: number) => {
    const end = start + duration
    if (end > 1440) return false
    return !existing.some((t) => start < t.endMinutes && end > t.startMinutes)
  }

  if (fits(preferredStart)) {
    return { startMinutes: preferredStart, endMinutes: preferredStart + duration }
  }

  // Scan forward from preferredStart, then from dayStartHour
  for (let start = Math.max(dayStartHour * 60, preferredStart); start + duration <= 1440; start += 15) {
    if (fits(start)) {
      return { startMinutes: start, endMinutes: start + duration }
    }
  }
  for (let start = dayStartHour * 60; start < preferredStart && start + duration <= 1440; start += 15) {
    if (fits(start)) {
      return { startMinutes: start, endMinutes: start + duration }
    }
  }

  const clampedStart = Math.max(0, Math.min(1440 - duration, preferredStart))
  return { startMinutes: clampedStart, endMinutes: clampedStart + duration }
}

export function minutesToHHMM(totalMinutes: number): string {
  const clamped = Math.max(0, Math.min(1439, Math.round(totalMinutes)))
  const hh = String(Math.floor(clamped / 60)).padStart(2, '0')
  const mm = String(clamped % 60).padStart(2, '0')
  return `${hh}:${mm}`
}

export function hhmmToMinutes(hhmm: string): number {
  const [hStr, mStr] = hhmm.split(':')
  const h = Number(hStr)
  const m = Number(mStr)
  if (!Number.isFinite(h) || !Number.isFinite(m)) return 9 * 60
  return Math.max(0, Math.min(1425, h * 60 + m))
}
