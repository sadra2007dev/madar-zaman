import {
  d2j,
  isLeapJalaaliYear,
  j2d,
  jalaaliMonthLength,
  jalaaliWeek,
  toGregorian,
  toJalaali,
} from 'jalaali-js'
import { toPersianDigits } from './persian'

export interface JalaliParts {
  jy: number
  jm: number
  jd: number
}

export const PERSIAN_MONTHS = [
  'فروردین',
  'اردیبهشت',
  'خرداد',
  'تیر',
  'مرداد',
  'شهریور',
  'مهر',
  'آبان',
  'آذر',
  'دی',
  'بهمن',
  'اسفند',
] as const

export const PERSIAN_WEEKDAYS_SHORT = ['ش', 'ی', 'د', 'س', 'چ', 'پ', 'ج'] as const

export const PERSIAN_WEEKDAYS_FULL = [
  'شنبه',
  'یکشنبه',
  'دوشنبه',
  'سه‌شنبه',
  'چهارشنبه',
  'پنجشنبه',
  'جمعه',
] as const

export function formatJalaliKey(jy: number, jm: number, jd: number): string {
  const y = String(jy).padStart(4, '0')
  const m = String(jm).padStart(2, '0')
  const d = String(jd).padStart(2, '0')
  return `${y}-${m}-${d}`
}

export function parseJalaliKey(key: string): JalaliParts {
  const [y, m, d] = key.split('-').map(Number)
  return { jy: y, jm: m, jd: d }
}

export function getTodayJalaliKey(): string {
  const now = new Date()
  const { jy, jm, jd } = toJalaali(now.getFullYear(), now.getMonth() + 1, now.getDate())
  return formatJalaliKey(jy, jm, jd)
}

export function addDaysToJalaliKey(key: string, offsetDays: number): string {
  const { jy, jm, jd } = parseJalaliKey(key)
  const jdn = j2d(jy, jm, jd) + offsetDays
  const next = d2j(jdn)
  return formatJalaliKey(next.jy, next.jm, next.jd)
}

export function getWeekdayIndex(key: string): number {
  const { jy, jm, jd } = parseJalaliKey(key)
  const { gy, gm, gd } = toGregorian(jy, jm, jd)
  const jsDay = new Date(gy, gm - 1, gd).getDay() // 0=Sun..6=Sat
  // Map JS day to Persian week index: 0=Saturday .. 6=Friday
  return (jsDay + 1) % 7
}

export function getJalaliWeekDays(anchorKey: string): string[] {
  const { jy, jm, jd } = parseJalaliKey(anchorKey)
  const { saturday } = jalaaliWeek(jy, jm, jd)
  const startKey = formatJalaliKey(saturday.jy, saturday.jm, saturday.jd)
  return Array.from({ length: 7 }, (_, i) => addDaysToJalaliKey(startKey, i))
}

export function getJalaliMonthDays(jy: number, jm: number): {
  leadingEmpty: number
  days: string[]
  monthLength: number
  isLeap: boolean
} {
  const firstKey = formatJalaliKey(jy, jm, 1)
  const leadingEmpty = getWeekdayIndex(firstKey)
  const monthLength = jalaaliMonthLength(jy, jm)
  const days = Array.from({ length: monthLength }, (_, idx) => formatJalaliKey(jy, jm, idx + 1))
  return {
    leadingEmpty,
    days,
    monthLength,
    isLeap: isLeapJalaaliYear(jy),
  }
}

export function shiftJalaliMonth(jy: number, jm: number, delta: number): { jy: number; jm: number } {
  const totalMonths = jy * 12 + (jm - 1) + delta
  const nextYear = Math.floor(totalMonths / 12)
  const nextMonth = (totalMonths % 12) + 1
  return { jy: nextYear, jm: nextMonth }
}

export function formatJalaliDisplay(key: string, options?: { withWeekday?: boolean; withYear?: boolean }): string {
  const { jy, jm, jd } = parseJalaliKey(key)
  const monthName = PERSIAN_MONTHS[jm - 1] ?? ''
  const dayStr = toPersianDigits(jd)
  const yearStr = toPersianDigits(jy)
  const weekday = PERSIAN_WEEKDAYS_FULL[getWeekdayIndex(key)]

  const base = options?.withYear ? `${dayStr} ${monthName} ${yearStr}` : `${dayStr} ${monthName}`
  return options?.withWeekday ? `${weekday}، ${base}` : base
}
