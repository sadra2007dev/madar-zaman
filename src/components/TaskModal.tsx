import { AnimatePresence, motion } from 'framer-motion'
import {
  AlertTriangle,
  Bell,
  Calendar,
  ChevronLeft,
  ChevronRight,
  Clock,
  Minus,
  Plus,
  Repeat,
  X,
} from 'lucide-react'
import { useMemo, useState } from 'react'
import { ACCENT_COLOR_LIST, ACCENT_COLORS } from '../constants/colors'
import { useBodyScrollLock } from '../hooks/useBodyScrollLock'
import type {
  AccentColor,
  ReminderOffsetMinutes,
  TaskItem,
  TaskRecurrence,
} from '../types'
import {
  addDaysToJalaliKey,
  formatJalaliDisplay,
  getWeekdayIndex,
  PERSIAN_WEEKDAYS_SHORT,
} from '../utils/jalali'
import {
  formatDurationPersian,
  formatTimeFromMinutes,
  toPersianDigits,
} from '../utils/persian'
import { findOverlappingTasks } from '../utils/tasks'

export interface TaskModalDraft {
  editingTaskId?: string
  title: string
  date: string
  startMinutes: number
  endMinutes: number
  color: AccentColor
  categoryLabel: string
  recurrence: TaskRecurrence
  recurrenceDays: number[]
  reminderOffsetMinutes: ReminderOffsetMinutes
  sourceIdeaId?: string
}

interface TaskModalProps {
  isOpen: boolean
  draft: TaskModalDraft | null
  todayDate: string
  existingTasks: TaskItem[]
  onClose: () => void
  onSave: (draft: TaskModalDraft) => void
}

const SPRING = { type: 'spring' as const, stiffness: 320, damping: 28 }

const DURATION_PRESETS = [
  { label: '۳۰ دقیقه', minutes: 30 },
  { label: '۱ ساعت', minutes: 60 },
  { label: '۲ ساعت', minutes: 120 },
] as const

const RECURRENCE_OPTIONS: { id: TaskRecurrence; label: string }[] = [
  { id: 'none', label: 'بدون تکرار' },
  { id: 'daily', label: 'هر روز' },
  { id: 'weekly', label: 'روزهای هفته' },
]

const REMINDER_OPTIONS: { value: ReminderOffsetMinutes; label: string }[] = [
  { value: null, label: 'بدون یادآور' },
  { value: 0, label: 'راس ساعت شروع' },
  { value: 5, label: '۵ دقیقه قبل' },
  { value: 10, label: '۱۰ دقیقه قبل' },
  { value: 15, label: '۱۵ دقیقه قبل' },
]

interface TaskModalSheetProps {
  draft: TaskModalDraft
  todayDate: string
  existingTasks: TaskItem[]
  onClose: () => void
  onSave: (draft: TaskModalDraft) => void
}

function TaskModalSheet({
  draft,
  todayDate,
  existingTasks,
  onClose,
  onSave,
}: TaskModalSheetProps) {
  const [title, setTitle] = useState(draft.title)
  const [date, setDate] = useState(draft.date)
  const [startMinutes, setStartMinutes] = useState(draft.startMinutes)
  const [endMinutes, setEndMinutes] = useState(draft.endMinutes)
  const [color, setColor] = useState<AccentColor>(draft.color)
  const [categoryLabel, setCategoryLabel] = useState(
    draft.categoryLabel || ACCENT_COLORS[draft.color].defaultCategory,
  )
  const [recurrence, setRecurrence] = useState<TaskRecurrence>(draft.recurrence)
  const [recurrenceDays, setRecurrenceDays] = useState<number[]>(draft.recurrenceDays)
  const [reminderOffsetMinutes, setReminderOffsetMinutes] = useState<ReminderOffsetMinutes>(
    draft.reminderOffsetMinutes,
  )

  const tomorrowDate = useMemo(() => addDaysToJalaliKey(todayDate, 1), [todayDate])
  const duration = Math.max(15, endMinutes - startMinutes)

  const overlaps = useMemo(
    () => findOverlappingTasks(existingTasks, date, startMinutes, endMinutes, draft.editingTaskId),
    [existingTasks, date, startMinutes, endMinutes, draft.editingTaskId],
  )

  const adjustStart = (delta: number) => {
    const next = Math.max(0, Math.min(1425, startMinutes + delta))
    const curDur = Math.max(15, endMinutes - startMinutes)
    setStartMinutes(next)
    setEndMinutes(Math.min(1440, next + curDur))
  }

  const adjustEnd = (delta: number) => {
    setEndMinutes((prev) => Math.max(startMinutes + 15, Math.min(1440, prev + delta)))
  }

  const applyDuration = (mins: number) => {
    if (startMinutes + mins <= 1440) {
      setEndMinutes(startMinutes + mins)
    } else {
      const shiftedStart = Math.max(0, 1440 - mins)
      setStartMinutes(shiftedStart)
      setEndMinutes(1440)
    }
  }

  const handleColorSelect = (nextColor: AccentColor) => {
    const prevDefault = ACCENT_COLORS[color].defaultCategory
    setColor(nextColor)
    if (!categoryLabel.trim() || categoryLabel === prevDefault) {
      setCategoryLabel(ACCENT_COLORS[nextColor].defaultCategory)
    }
  }

  const handleRecurrenceChange = (next: TaskRecurrence) => {
    setRecurrence(next)
    if (next === 'weekly' && recurrenceDays.length === 0) {
      setRecurrenceDays([getWeekdayIndex(date)])
    }
  }

  const toggleWeekday = (dayIdx: number) => {
    setRecurrenceDays((prev) => {
      if (prev.includes(dayIdx)) {
        return prev.length > 1 ? prev.filter((d) => d !== dayIdx) : prev
      }
      return [...prev, dayIdx].sort((a, b) => a - b)
    })
  }

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    if (!title.trim()) return
    const finalDays =
      recurrence === 'weekly'
        ? recurrenceDays.length > 0
          ? recurrenceDays
          : [getWeekdayIndex(date)]
        : []

    onSave({
      editingTaskId: draft.editingTaskId,
      title: title.trim(),
      date,
      startMinutes,
      endMinutes,
      color,
      categoryLabel: categoryLabel.trim() || ACCENT_COLORS[color].defaultCategory,
      recurrence,
      recurrenceDays: finalDays,
      reminderOffsetMinutes,
      sourceIdeaId: draft.sourceIdeaId,
    })
  }

  const handleMoveAfterOverlap = () => {
    if (overlaps.length === 0) return
    const maxEnd = Math.max(...overlaps.map((t) => t.endMinutes))
    const newStart = Math.min(1440 - duration, maxEnd)
    setStartMinutes(newStart)
    setEndMinutes(Math.min(1440, newStart + duration))
  }

  return (
    <motion.div
      initial={{ y: '100%', opacity: 0.4 }}
      animate={{ y: 0, opacity: 1 }}
      exit={{ y: '100%', opacity: 0 }}
      transition={SPRING}
      className="relative z-10 w-full max-w-md liquid-glass-strong rounded-t-[34px] sm:rounded-[34px] p-5 pb-safe max-h-[90dvh] overflow-y-auto modal-scroll no-scrollbar"
    >
      <div className="w-10 h-1 rounded-full bg-white/20 mx-auto mb-4 sm:hidden" />

      <div className="flex items-center justify-between mb-4">
        <h2 className="text-base font-bold text-white">
          {draft.editingTaskId ? 'ویرایش کار زمان‌بندی‌شده' : 'افزودن کار جدید'}
        </h2>
        <button
          type="button"
          onClick={onClose}
          className="w-8 h-8 rounded-full bg-white/[0.08] border border-white/15 flex items-center justify-center text-white/70 hover:text-white transition cursor-pointer"
          aria-label="بستن"
        >
          <X className="w-4 h-4" />
        </button>
      </div>

      <form onSubmit={handleSubmit} className="space-y-4">
        <div>
          <label className="block text-xs font-medium text-white/65 mb-1.5">عنوان کار</label>
          <input
            type="text"
            required
            autoFocus
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="مثلاً: طراحی صفحه داشبورد..."
            className="w-full rounded-2xl bg-white/[0.06] border border-white/15 px-4 py-3 text-sm text-white placeholder:text-white/35 focus:outline-none focus:border-blue-400/70 transition"
          />
        </div>

        <div>
          <label className="block text-xs font-medium text-white/65 mb-1.5">تاریخ شروع (شمسی)</label>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setDate(todayDate)}
              className={`px-3 py-2 rounded-2xl text-xs font-medium border transition cursor-pointer ${
                date === todayDate
                  ? 'bg-blue-500/25 border-blue-400/50 text-blue-200'
                  : 'bg-white/[0.05] border-white/10 text-white/70'
              }`}
            >
              امروز
            </button>
            <button
              type="button"
              onClick={() => setDate(tomorrowDate)}
              className={`px-3 py-2 rounded-2xl text-xs font-medium border transition cursor-pointer ${
                date === tomorrowDate
                  ? 'bg-blue-500/25 border-blue-400/50 text-blue-200'
                  : 'bg-white/[0.05] border-white/10 text-white/70'
              }`}
            >
              فردا
            </button>

            <div className="flex-1 flex items-center justify-between rounded-2xl bg-white/[0.05] border border-white/12 px-2 py-1.5">
              <button
                type="button"
                onClick={() => setDate((d) => addDaysToJalaliKey(d, -1))}
                className="w-7 h-7 rounded-xl hover:bg-white/10 flex items-center justify-center text-white/75 cursor-pointer"
                aria-label="روز قبل"
              >
                <ChevronRight className="w-4 h-4" />
              </button>
              <span className="text-xs font-semibold text-white flex items-center gap-1.5">
                <Calendar className="w-3.5 h-3.5 text-cyan-300" />
                {formatJalaliDisplay(date)}
              </span>
              <button
                type="button"
                onClick={() => setDate((d) => addDaysToJalaliKey(d, 1))}
                className="w-7 h-7 rounded-xl hover:bg-white/10 flex items-center justify-center text-white/75 cursor-pointer"
                aria-label="روز بعد"
              >
                <ChevronLeft className="w-4 h-4" />
              </button>
            </div>
          </div>
        </div>

        {/* Time Range */}
        <div className="rounded-3xl bg-white/[0.04] border border-white/10 p-3.5 space-y-3">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-white/70 flex items-center gap-1.5">
              <Clock className="w-3.5 h-3.5 text-cyan-300" />
              بازه زمانی
            </span>
            <span className="text-[11px] font-semibold text-cyan-300">
              مدت: {formatDurationPersian(duration)}
            </span>
          </div>

          <div className="grid grid-cols-2 gap-2.5">
            <div className="rounded-2xl bg-black/50 border border-white/10 p-2.5 text-center">
              <span className="text-[10px] text-white/45 block mb-1.5">شروع</span>
              <div className="flex items-center justify-between gap-1">
                <button
                  type="button"
                  onClick={() => adjustStart(-15)}
                  className="w-8 h-8 rounded-xl bg-white/[0.07] hover:bg-white/15 active:scale-90 flex items-center justify-center text-white transition cursor-pointer"
                  aria-label="۱۵ دقیقه زودتر"
                >
                  <Minus className="w-3.5 h-3.5" />
                </button>
                <span className="text-base font-bold text-white tabular-nums">
                  {formatTimeFromMinutes(startMinutes)}
                </span>
                <button
                  type="button"
                  onClick={() => adjustStart(15)}
                  className="w-8 h-8 rounded-xl bg-white/[0.07] hover:bg-white/15 active:scale-90 flex items-center justify-center text-white transition cursor-pointer"
                  aria-label="۱۵ دقیقه دیرتر"
                >
                  <Plus className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>

            <div className="rounded-2xl bg-black/50 border border-white/10 p-2.5 text-center">
              <span className="text-[10px] text-white/45 block mb-1.5">پایان</span>
              <div className="flex items-center justify-between gap-1">
                <button
                  type="button"
                  onClick={() => adjustEnd(-15)}
                  className="w-8 h-8 rounded-xl bg-white/[0.07] hover:bg-white/15 active:scale-90 flex items-center justify-center text-white transition cursor-pointer"
                  aria-label="۱۵ دقیقه کمتر"
                >
                  <Minus className="w-3.5 h-3.5" />
                </button>
                <span className="text-base font-bold text-white tabular-nums">
                  {formatTimeFromMinutes(endMinutes)}
                </span>
                <button
                  type="button"
                  onClick={() => adjustEnd(15)}
                  className="w-8 h-8 rounded-xl bg-white/[0.07] hover:bg-white/15 active:scale-90 flex items-center justify-center text-white transition cursor-pointer"
                  aria-label="۱۵ دقیقه بیشتر"
                >
                  <Plus className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <span className="text-[11px] text-white/45">مدت سریع:</span>
            {DURATION_PRESETS.map((preset) => {
              const active = duration === preset.minutes
              return (
                <button
                  key={preset.minutes}
                  type="button"
                  onClick={() => applyDuration(preset.minutes)}
                  className={`flex-1 py-1.5 rounded-xl text-[11px] font-medium border transition active:scale-95 cursor-pointer ${
                    active
                      ? 'bg-cyan-500/25 border-cyan-400/50 text-cyan-200'
                      : 'bg-white/[0.05] border-white/10 text-white/70 hover:bg-white/10'
                  }`}
                >
                  {preset.label}
                </button>
              )
            })}
          </div>
        </div>

        {/* Time Overlap Warning */}
        <AnimatePresence>
          {overlaps.length > 0 && (
            <motion.div
              initial={{ opacity: 0, y: -6, scale: 0.98 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: -6, scale: 0.98 }}
              transition={SPRING}
              className="rounded-2xl bg-amber-500/15 border border-amber-400/40 p-3 flex items-start gap-2.5"
            >
              <AlertTriangle className="w-4 h-4 text-amber-400 flex-shrink-0 mt-0.5" />
              <div className="flex-1 min-w-0">
                <p className="text-xs font-semibold text-amber-200">
                  تداخل زمانی با {toPersianDigits(overlaps.length)} کار دیگر در این روز!
                </p>
                <p className="text-[11px] text-amber-200/75 mt-0.5 truncate">
                  {overlaps[0].title} ({formatTimeFromMinutes(overlaps[0].startMinutes)} تا{' '}
                  {formatTimeFromMinutes(overlaps[0].endMinutes)})
                </p>
                <button
                  type="button"
                  onClick={handleMoveAfterOverlap}
                  className="mt-2 text-[11px] font-semibold px-2.5 py-1 rounded-full bg-amber-400/20 border border-amber-300/40 text-amber-100 hover:bg-amber-400/30 transition cursor-pointer"
                >
                  انتقال خودکار به زمان آزاد بعدی
                </button>
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Recurrence Selector */}
        <div className="rounded-3xl bg-white/[0.04] border border-white/10 p-3.5 space-y-2.5">
          <span className="text-xs font-medium text-white/70 flex items-center gap-1.5">
            <Repeat className="w-3.5 h-3.5 text-cyan-300" />
            تکرار کار
          </span>

          <div className="grid grid-cols-3 gap-1.5">
            {RECURRENCE_OPTIONS.map((opt) => {
              const active = recurrence === opt.id
              return (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => handleRecurrenceChange(opt.id)}
                  className={`py-2 rounded-2xl text-[11px] font-semibold border transition cursor-pointer ${
                    active
                      ? 'bg-cyan-500/22 border-cyan-400/50 text-cyan-100'
                      : 'bg-white/[0.04] border-white/10 text-white/65 hover:bg-white/[0.08]'
                  }`}
                >
                  {opt.label}
                </button>
              )
            })}
          </div>

          <AnimatePresence initial={false}>
            {recurrence === 'weekly' && (
              <motion.div
                initial={{ opacity: 0, height: 0 }}
                animate={{ opacity: 1, height: 'auto' }}
                exit={{ opacity: 0, height: 0 }}
                transition={SPRING}
                className="overflow-hidden"
              >
                <div className="pt-2 flex items-center justify-between gap-1">
                  {PERSIAN_WEEKDAYS_SHORT.map((label, idx) => {
                    const selected = recurrenceDays.includes(idx)
                    return (
                      <button
                        key={label}
                        type="button"
                        onClick={() => toggleWeekday(idx)}
                        className={`w-9 h-9 rounded-full text-xs font-bold border transition active:scale-90 cursor-pointer ${
                          selected
                            ? 'bg-blue-500/35 border-blue-400/70 text-white shadow-[0_0_12px_rgba(37,99,235,0.45)]'
                            : 'bg-white/[0.05] border-white/12 text-white/55 hover:bg-white/10'
                        }`}
                      >
                        {label}
                      </button>
                    )
                  })}
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </div>

        {/* Offline Local Reminder Selector */}
        <div className="rounded-3xl bg-white/[0.04] border border-white/10 p-3.5 space-y-2.5">
          <span className="text-xs font-medium text-white/70 flex items-center gap-1.5">
            <Bell className="w-3.5 h-3.5 text-amber-300" />
            یادآور اعلان
          </span>
          <div className="flex flex-wrap gap-1.5">
            {REMINDER_OPTIONS.map((opt) => {
              const active = reminderOffsetMinutes === opt.value
              return (
                <button
                  key={String(opt.value)}
                  type="button"
                  onClick={() => setReminderOffsetMinutes(opt.value)}
                  className={`px-3 py-1.5 rounded-full text-[11px] font-medium border transition active:scale-95 cursor-pointer ${
                    active
                      ? 'bg-amber-500/22 border-amber-400/55 text-amber-100'
                      : 'bg-white/[0.04] border-white/10 text-white/65 hover:bg-white/[0.08]'
                  }`}
                >
                  {opt.label}
                </button>
              )
            })}
          </div>
        </div>

        {/* Color & Category Selector */}
        <div>
          <div className="flex items-center justify-between mb-2">
            <label className="text-xs font-medium text-white/65">دسته‌بندی و رنگ</label>
            <input
              type="text"
              value={categoryLabel}
              onChange={(e) => setCategoryLabel(e.target.value)}
              placeholder="نام دسته"
              className="w-32 text-left text-[11px] rounded-xl bg-white/[0.05] border border-white/10 px-2.5 py-1 text-white/85 focus:outline-none focus:border-white/30"
            />
          </div>
          <div className="grid grid-cols-5 gap-2">
            {ACCENT_COLOR_LIST.map((token) => {
              const selected = color === token.id
              return (
                <button
                  key={token.id}
                  type="button"
                  onClick={() => handleColorSelect(token.id)}
                  className={`flex flex-col items-center gap-1.5 py-2 rounded-2xl border transition cursor-pointer ${
                    selected
                      ? 'bg-white/[0.12] border-white/35 scale-[1.03]'
                      : 'bg-white/[0.04] border-white/10 hover:bg-white/[0.08]'
                  }`}
                >
                  <span
                    className="w-4 h-4 rounded-full"
                    style={{
                      backgroundColor: token.hex,
                      boxShadow: selected ? `0 0 12px ${token.hex}` : 'none',
                    }}
                  />
                  <span className="text-[9px] text-white/70 truncate max-w-full px-1">
                    {token.defaultCategory.split(' ')[0]}
                  </span>
                </button>
              )
            })}
          </div>
        </div>

        <button
          type="submit"
          className="w-full py-3.5 rounded-2xl text-sm font-bold text-white transition active:scale-[0.98] cursor-pointer"
          style={{
            background: `linear-gradient(135deg, ${ACCENT_COLORS[color].hex}, rgba(255,255,255,0.22))`,
            boxShadow: `0 10px 28px -6px ${ACCENT_COLORS[color].glowRgba}`,
          }}
        >
          {draft.editingTaskId ? 'ذخیره تغییرات' : 'ثبت در برنامه روزانه'}
        </button>
      </form>
    </motion.div>
  )
}

export function TaskModal({
  isOpen,
  draft,
  todayDate,
  existingTasks,
  onClose,
  onSave,
}: TaskModalProps) {
  useBodyScrollLock(isOpen && Boolean(draft))

  return (
    <AnimatePresence>
      {isOpen && draft && (
        <div className="fixed inset-0 z-50 flex items-end justify-center sm:items-center">
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
            className="absolute inset-0 bg-black/75 backdrop-blur-md touch-none"
          />

          <TaskModalSheet
            key={`${draft.editingTaskId ?? 'new'}-${draft.date}-${draft.title}-${draft.startMinutes}`}
            draft={draft}
            todayDate={todayDate}
            existingTasks={existingTasks}
            onClose={onClose}
            onSave={onSave}
          />
        </div>
      )}
    </AnimatePresence>
  )
}
