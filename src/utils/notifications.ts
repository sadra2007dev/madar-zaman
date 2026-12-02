import { Capacitor } from '@capacitor/core'
import { LocalNotifications, type LocalNotificationSchema } from '@capacitor/local-notifications'
import { jalaaliToDateObject } from 'jalaali-js'
import type { TaskItem } from '../types'
import { addDaysToJalaliKey, getTodayJalaliKey, parseJalaliKey } from './jalali'
import { formatTimeFromMinutes, toPersianDigits } from './persian'
import { doesTaskOccurOnDate, isTaskCompletedOnDate } from './tasks'

export const REMINDER_CHANNEL_ID = 'madar-zaman-reminders'
const TEST_NOTIFICATION_ID = 900_000_001

let channelInitialized = false
const webTimeouts = new Map<number, number>()

function hashToNotificationId(input: string): number {
  let hash = 2166136261
  for (let i = 0; i < input.length; i++) {
    hash ^= input.charCodeAt(i)
    hash = Math.imul(hash, 16777619)
  }
  // Keep within positive signed 32-bit int range (1000..899,999,999)
  return 1000 + (Math.abs(hash) % 899_000_000)
}

async function ensureNativeReady(): Promise<boolean> {
  if (!Capacitor.isNativePlatform()) return false
  try {
    const perm = await LocalNotifications.checkPermissions()
    if (perm.display !== 'granted') {
      const requested = await LocalNotifications.requestPermissions()
      if (requested.display !== 'granted') return false
    }

    if (!channelInitialized) {
      await LocalNotifications.createChannel({
        id: REMINDER_CHANNEL_ID,
        name: 'یادآورهای مدار زمان',
        description: 'اعلان زمان شروع کارها و برنامه‌های روزانه',
        importance: 5,
        visibility: 1,
        vibration: true,
        lights: true,
        lightColor: '#06B6D4',
      })
      channelInitialized = true
    }
    return true
  } catch {
    return false
  }
}

function buildOccurrenceDate(dateKey: string, startMinutes: number, offsetMinutes: number): Date {
  const { jy, jm, jd } = parseJalaliKey(dateKey)
  const hours = Math.floor(startMinutes / 60)
  const minutes = startMinutes % 60
  const baseDate = jalaaliToDateObject(jy, jm, jd, hours, minutes, 0, 0)
  return new Date(baseDate.getTime() - offsetMinutes * 60_000)
}

function buildNotificationsForTask(task: TaskItem, todayKey: string): LocalNotificationSchema[] {
  const offset = task.reminderOffsetMinutes
  if (offset === null || offset === undefined) return []

  const nowMs = Date.now()
  const items: LocalNotificationSchema[] = []
  const bodyPrefix =
    offset === 0
      ? `زمان شروع: ${formatTimeFromMinutes(task.startMinutes)}`
      : `${toPersianDigits(offset)} دقیقه تا شروع (${formatTimeFromMinutes(task.startMinutes)})`

  if (task.recurrence === 'none') {
    if (task.completed) return []
    const fireAt = buildOccurrenceDate(task.date, task.startMinutes, offset)
    if (fireAt.getTime() > nowMs + 1000) {
      items.push({
        id: hashToNotificationId(`${task.id}:${task.date}`),
        title: `یادآور: ${task.title}`,
        body: `${bodyPrefix} • ${task.categoryLabel}`,
        channelId: REMINDER_CHANNEL_ID,
        schedule: { at: fireAt, allowWhileIdle: true },
        extra: { source: 'madar-zaman-task', taskId: task.id, dateKey: task.date },
      })
    }
    return items
  }

  // Recurring tasks: schedule up to the next 7 valid upcoming occurrences within 21 days
  for (let dayOffset = 0; dayOffset < 21 && items.length < 7; dayOffset++) {
    const candidateKey = addDaysToJalaliKey(todayKey, dayOffset)
    if (!doesTaskOccurOnDate(task, candidateKey)) continue
    if (isTaskCompletedOnDate(task, candidateKey)) continue

    const fireAt = buildOccurrenceDate(candidateKey, task.startMinutes, offset)
    if (fireAt.getTime() > nowMs + 1000) {
      items.push({
        id: hashToNotificationId(`${task.id}:${candidateKey}`),
        title: `یادآور تکرارشونده: ${task.title}`,
        body: `${bodyPrefix} • ${task.categoryLabel}`,
        channelId: REMINDER_CHANNEL_ID,
        schedule: { at: fireAt, allowWhileIdle: true },
        extra: { source: 'madar-zaman-task', taskId: task.id, dateKey: candidateKey },
      })
    }
  }

  return items
}

function clearWebTimeouts(): void {
  for (const timerId of webTimeouts.values()) {
    window.clearTimeout(timerId)
  }
  webTimeouts.clear()
}

function scheduleWebFallback(notifications: LocalNotificationSchema[]): void {
  clearWebTimeouts()
  if (typeof window === 'undefined' || typeof Notification === 'undefined') return
  if (Notification.permission !== 'granted') return

  const nowMs = Date.now()
  // Only schedule web timeouts within the next 12 hours to stay lightweight
  const maxDelay = 12 * 60 * 60 * 1000
  for (const item of notifications) {
    const fireAt = item.schedule?.at
    if (!(fireAt instanceof Date)) continue
    const delay = fireAt.getTime() - nowMs
    if (delay > 500 && delay <= maxDelay) {
      const id = window.setTimeout(() => {
        try {
          new Notification(item.title, { body: item.body })
        } catch {
          // Fail gracefully in restricted browser contexts
        }
      }, delay)
      webTimeouts.set(item.id, id)
    }
  }
}

export async function syncAllTaskNotifications(tasks: TaskItem[]): Promise<void> {
  const todayKey = getTodayJalaliKey()
  const planned = tasks.flatMap((t) => buildNotificationsForTask(t, todayKey))

  if (Capacitor.isNativePlatform()) {
    try {
      const ready = await ensureNativeReady()
      if (!ready) return

      const pending = await LocalNotifications.getPending()
      const toCancel = pending.notifications
        .filter((n) => n.id !== TEST_NOTIFICATION_ID)
        .map((n) => ({ id: n.id }))

      if (toCancel.length > 0) {
        await LocalNotifications.cancel({ notifications: toCancel })
      }
      if (planned.length > 0) {
        await LocalNotifications.schedule({ notifications: planned })
      }
    } catch {
      // Fail gracefully on native errors
    }
    return
  }

  scheduleWebFallback(planned)
}

export async function scheduleTaskNotification(task: TaskItem): Promise<void> {
  if (!Capacitor.isNativePlatform()) return
  const todayKey = getTodayJalaliKey()
  const items = buildNotificationsForTask(task, todayKey)
  if (items.length === 0) return
  try {
    const ready = await ensureNativeReady()
    if (!ready) return
    await LocalNotifications.schedule({ notifications: items })
  } catch {
    // Ignore gracefully
  }
}

export async function cancelTaskNotification(taskId: string): Promise<void> {
  if (!Capacitor.isNativePlatform()) return
  try {
    const pending = await LocalNotifications.getPending()
    const matching = pending.notifications
      .filter((n) => {
        const extra = n.extra as Record<string, unknown> | undefined
        return extra?.taskId === taskId
      })
      .map((n) => ({ id: n.id }))
    if (matching.length > 0) {
      await LocalNotifications.cancel({ notifications: matching })
    }
  } catch {
    // Ignore gracefully
  }
}

export async function scheduleTestNotification(): Promise<{
  ok: boolean
  message: string
}> {
  const fireAt = new Date(Date.now() + 5000)

  if (Capacitor.isNativePlatform()) {
    try {
      const ready = await ensureNativeReady()
      if (!ready) {
        return {
          ok: false,
          message: 'دسترسی اعلان‌ها در تنظیمات گوشی مسدود است.',
        }
      }
      await LocalNotifications.cancel({ notifications: [{ id: TEST_NOTIFICATION_ID }] })
      await LocalNotifications.schedule({
        notifications: [
          {
            id: TEST_NOTIFICATION_ID,
            title: 'یادآور آزمایشی مدار زمان',
            body: 'سیستم اعلان آفلاین اندروید با موفقیت فعال است.',
            channelId: REMINDER_CHANNEL_ID,
            schedule: { at: fireAt, allowWhileIdle: true },
          },
        ],
      })
      return {
        ok: true,
        message: 'یادآور آزمایشی تنظیم شد؛ ۵ ثانیه دیگر نمایش داده می‌شود.',
      }
    } catch {
      return {
        ok: false,
        message: 'خطا در زمان‌بندی اعلان بومی.',
      }
    }
  }

  // Standard web browser fallback
  if (typeof Notification === 'undefined') {
    return {
      ok: true,
      message: 'مرورگر از اعلان پشتیبانی نمی‌کند، اما در نسخه APK اندروید کاملاً فعال است.',
    }
  }

  try {
    let permission = Notification.permission
    if (permission === 'default') {
      permission = await Notification.requestPermission()
    }
    if (permission === 'granted') {
      window.setTimeout(() => {
        try {
          new Notification('یادآور آزمایشی مدار زمان', {
            body: 'سیستم یادآور محلی با موفقیت آزمایش شد.',
          })
        } catch {
          // Some mobile browsers require ServiceWorkerRegistration.showNotification
        }
      }, 5000)
      return {
        ok: true,
        message: 'یادآور آزمایشی وب تنظیم شد؛ ۵ ثانیه دیگر ارسال می‌شود.',
      }
    }
    return {
      ok: false,
      message: 'دسترسی اعلان مرورگر تایید نشد (در نسخه APK به‌صورت آفلاین کار می‌کند).',
    }
  } catch {
    return {
      ok: true,
      message: 'حالت شبیه‌سازی وب: یادآور در نسخه APK اندروید زمان‌بندی خواهد شد.',
    }
  }
}
