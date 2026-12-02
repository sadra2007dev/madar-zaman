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
