const PERSIAN_DIGITS = ['۰', '۱', '۲', '۳', '۴', '۵', '۶', '۷', '۸', '۹'] as const

export function toPersianDigits(input: string | number): string {
  return String(input).replace(/\d/g, (d) => PERSIAN_DIGITS[Number(d)])
}

export function formatTimeFromMinutes(totalMinutes: number): string {
  const clamped = Math.max(0, Math.min(1440, Math.round(totalMinutes)))
  const hours = Math.floor(clamped / 60)
  const mins = clamped % 60
  const hh = String(hours).padStart(2, '0')
  const mm = String(mins).padStart(2, '0')
  return toPersianDigits(`${hh}:${mm}`)
}

export function formatDurationPersian(minutes: number): string {
  if (minutes <= 0) return '۰ دقیقه'
  const h = Math.floor(minutes / 60)
  const m = minutes % 60
  if (h === 0) return `${toPersianDigits(m)} دقیقه`
  if (m === 0) return `${toPersianDigits(h)} ساعت`
  if (m === 30) return `${toPersianDigits(h)}.۵ ساعت`
  return `${toPersianDigits(h)} ساعت و ${toPersianDigits(m)} دقیقه`
}

export function formatHoursDecimalPersian(minutes: number): string {
  const hours = minutes / 60
  const rounded = Math.round(hours * 10) / 10
  const str = Number.isInteger(rounded) ? String(rounded) : rounded.toFixed(1)
  return toPersianDigits(str)
}

export function formatCountdownPersian(totalSeconds: number): string {
  const clamped = Math.max(0, Math.floor(totalSeconds))
  const hours = Math.floor(clamped / 3600)
  const mins = Math.floor((clamped % 3600) / 60)
  const secs = clamped % 60
  const mm = String(mins).padStart(2, '0')
  const ss = String(secs).padStart(2, '0')
  if (hours > 0) {
    const hh = String(hours).padStart(2, '0')
    return toPersianDigits(`${hh}:${mm}:${ss}`)
  }
  return toPersianDigits(`${mm}:${ss}`)
}
