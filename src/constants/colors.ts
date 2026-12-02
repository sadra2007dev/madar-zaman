import type { AccentColor } from '../types'

export interface ColorThemeToken {
  id: AccentColor
  label: string
  defaultCategory: string
  hex: string
  softBg: string
  border: string
  text: string
  glowRgba: string
  badgeBg: string
}

export const ACCENT_COLORS: Record<AccentColor, ColorThemeToken> = {
  blue: {
    id: 'blue',
    label: 'آبی کبالت',
    defaultCategory: 'تمرکز عمیق',
    hex: '#2563EB',
    softBg: 'rgba(37, 99, 235, 0.14)',
    border: 'rgba(37, 99, 235, 0.42)',
    text: '#60A5FA',
    glowRgba: 'rgba(37, 99, 235, 0.48)',
    badgeBg: 'rgba(37, 99, 235, 0.18)',
  },
  cyan: {
    id: 'cyan',
    label: 'فیروزه‌ای نئون',
    defaultCategory: 'توسعه و کد',
    hex: '#06B6D4',
    softBg: 'rgba(6, 182, 212, 0.14)',
    border: 'rgba(6, 182, 212, 0.42)',
    text: '#22D3EE',
    glowRgba: 'rgba(6, 182, 212, 0.45)',
    badgeBg: 'rgba(6, 182, 212, 0.18)',
  },
  amber: {
    id: 'amber',
    label: 'طلایی کهربایی',
    defaultCategory: 'جلسه و ارتباط',
    hex: '#F59E0B',
    softBg: 'rgba(245, 158, 11, 0.14)',
    border: 'rgba(245, 158, 11, 0.42)',
    text: '#FBBF24',
    glowRgba: 'rgba(245, 158, 11, 0.45)',
    badgeBg: 'rgba(245, 158, 11, 0.18)',
  },
  magenta: {
    id: 'magenta',
    label: 'سرخابی نئون',
    defaultCategory: 'طراحی و خلاقیت',
    hex: '#EC4899',
    softBg: 'rgba(236, 72, 153, 0.14)',
    border: 'rgba(236, 72, 153, 0.42)',
    text: '#F472B6',
    glowRgba: 'rgba(236, 72, 153, 0.45)',
    badgeBg: 'rgba(236, 72, 153, 0.18)',
  },
  mint: {
    id: 'mint',
    label: 'سبز نعنایی',
    defaultCategory: 'رشد و سلامت',
    hex: '#10B981',
    softBg: 'rgba(16, 185, 129, 0.14)',
    border: 'rgba(16, 185, 129, 0.42)',
    text: '#34D399',
    glowRgba: 'rgba(16, 185, 129, 0.45)',
    badgeBg: 'rgba(16, 185, 129, 0.18)',
  },
}

export const ACCENT_COLOR_LIST: ColorThemeToken[] = [
  ACCENT_COLORS.blue,
  ACCENT_COLORS.cyan,
  ACCENT_COLORS.amber,
  ACCENT_COLORS.magenta,
  ACCENT_COLORS.mint,
]
