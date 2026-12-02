import { AnimatePresence, motion } from 'framer-motion'
import { CalendarDays, ChevronDown, ChevronLeft, ChevronRight, RotateCcw } from 'lucide-react'
import { useMemo, useState } from 'react'
import { ACCENT_COLORS } from '../constants/colors'
import type { TaskItem } from '../types'
import {
  formatJalaliDisplay,
  formatJalaliKey,
  getJalaliMonthDays,
  getJalaliWeekDays,
  parseJalaliKey,
  PERSIAN_MONTHS,
  PERSIAN_WEEKDAYS_SHORT,
  shiftJalaliMonth,
} from '../utils/jalali'
import { toPersianDigits } from '../utils/persian'
import { doesTaskOccurOnDate } from '../utils/tasks'

interface JalaliCalendarProps {
  selectedDate: string
  todayDate: string
  tasks: TaskItem[]
  onSelectDate: (date: string) => void
}

const SPRING = { type: 'spring' as const, stiffness: 320, damping: 28 }

export function JalaliCalendar({
  selectedDate,
  todayDate,
  tasks,
  onSelectDate,
}: JalaliCalendarProps) {
  const [drawerOpen, setDrawerOpen] = useState(false)
  const selectedParts = useMemo(() => parseJalaliKey(selectedDate), [selectedDate])
  const selectedMonthKey = `${selectedParts.jy}-${selectedParts.jm}`
  const [manualMonth, setManualMonth] = useState<{
    anchorKey: string
    jy: number
    jm: number
  } | null>(null)

  const viewMonth =
    manualMonth && manualMonth.anchorKey === selectedMonthKey
      ? { jy: manualMonth.jy, jm: manualMonth.jm }
      : { jy: selectedParts.jy, jm: selectedParts.jm }

  const weekDays = useMemo(() => getJalaliWeekDays(selectedDate), [selectedDate])
  const monthInfo = useMemo(
    () => getJalaliMonthDays(viewMonth.jy, viewMonth.jm),
    [viewMonth.jy, viewMonth.jm],
  )

  // Compute unique task colors for all visible dates (week strip + monthly drawer)
  const taskDotsByDate = useMemo(() => {
    const visibleDates = new Set([...weekDays, ...monthInfo.days])
    const map = new Map<string, string[]>()
    for (const dayKey of visibleDates) {
      const dots: string[] = []
      for (const task of tasks) {
        if (!doesTaskOccurOnDate(task, dayKey)) continue
        const hex = ACCENT_COLORS[task.color].hex
        if (!dots.includes(hex)) {
          dots.push(hex)
          if (dots.length >= 3) break
        }
      }
      if (dots.length > 0) {
        map.set(dayKey, dots)
      }
    }
    return map
  }, [tasks, weekDays, monthInfo.days])

  const isTodaySelected = selectedDate === todayDate

  return (
    <section className="liquid-glass rounded-[28px] p-3.5 touch-pan-y">
      {/* Header Row */}
      <div className="flex items-center justify-between gap-2 mb-3 px-1">
        <button
          type="button"
          onClick={() => setDrawerOpen((o) => !o)}
          className="flex items-center gap-2 text-right group cursor-pointer"
        >
          <div className="w-8 h-8 rounded-2xl bg-white/[0.07] border border-white/15 flex items-center justify-center text-cyan-300 group-hover:bg-white/12 transition">
            <CalendarDays className="w-4 h-4" />
          </div>
          <div>
            <div className="flex items-center gap-1.5">
              <span className="text-sm font-bold text-white">
                {formatJalaliDisplay(selectedDate, { withWeekday: true })}
              </span>
              <motion.span
                animate={{ rotate: drawerOpen ? 180 : 0 }}
                transition={SPRING}
                className="text-white/50"
              >
                <ChevronDown className="w-4 h-4" />
              </motion.span>
            </div>
            <span className="text-[11px] text-white/45 block">
              {PERSIAN_MONTHS[selectedParts.jm - 1]} {toPersianDigits(selectedParts.jy)}
            </span>
          </div>
        </button>

        {!isTodaySelected && (
          <motion.button
            type="button"
            initial={{ opacity: 0, scale: 0.88 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 0.88 }}
            transition={SPRING}
            onClick={() => onSelectDate(todayDate)}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-full text-[11px] font-semibold bg-blue-500/20 text-blue-300 border border-blue-400/35 hover:bg-blue-500/30 active:scale-95 transition cursor-pointer"
          >
            <RotateCcw className="w-3 h-3" />
            <span>بازگشت به امروز</span>
          </motion.button>
        )}
      </div>

      {/* Compact Week Strip (شنبه تا جمعه) */}
      <div className="grid grid-cols-7 gap-1">
        {weekDays.map((dayKey, idx) => {
          const { jd } = parseJalaliKey(dayKey)
          const isSelected = dayKey === selectedDate
          const isToday = dayKey === todayDate
          const dots = taskDotsByDate.get(dayKey) ?? []

          return (
            <button
              key={dayKey}
              type="button"
              onClick={() => onSelectDate(dayKey)}
              className="relative flex flex-col items-center py-2 rounded-2xl transition cursor-pointer select-none"
            >
              {isSelected && (
                <motion.div
                  layoutId="selectedWeekDay"
                  transition={SPRING}
                  className="absolute inset-0 rounded-2xl bg-white/[0.14] border border-white/25 shadow-[0_0_20px_rgba(37,99,235,0.35)]"
                />
              )}
              {!isSelected && isToday && (
                <div className="absolute inset-0 rounded-2xl border border-cyan-400/40 bg-cyan-500/[0.06]" />
              )}

              <span
                className={`relative z-10 text-[10px] mb-1 ${
                  isSelected ? 'text-white/90 font-semibold' : 'text-white/45'
                }`}
              >
                {PERSIAN_WEEKDAYS_SHORT[idx]}
              </span>
              <span
                className={`relative z-10 text-sm font-bold ${
                  isSelected ? 'text-white' : isToday ? 'text-cyan-300' : 'text-white/80'
                }`}
              >
                {toPersianDigits(jd)}
              </span>

              {/* Dots indicating scheduled tasks */}
              <div className="relative z-10 flex items-center justify-center gap-0.5 h-2 mt-1">
                {dots.map((hex, dIdx) => (
                  <span
                    key={dIdx}
                    className="w-1.5 h-1.5 rounded-full"
                    style={{
                      backgroundColor: hex,
                      boxShadow: `0 0 6px ${hex}`,
                    }}
                  />
                ))}
              </div>
            </button>
          )
        })}
      </div>

      {/* Expandable Full Monthly Jalali Calendar Drawer */}
      <AnimatePresence initial={false}>
        {drawerOpen && (
          <motion.div
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: 'auto' }}
            exit={{ opacity: 0, height: 0 }}
            transition={SPRING}
            className="overflow-hidden"
          >
            <div className="mt-3 pt-3 border-t border-white/10">
              {/* Month Switcher */}
              <div className="flex items-center justify-between mb-3 px-1">
                <button
                  type="button"
                  onClick={() => {
                    const next = shiftJalaliMonth(viewMonth.jy, viewMonth.jm, -1)
                    setManualMonth({ anchorKey: selectedMonthKey, ...next })
                  }}
                  className="w-8 h-8 rounded-full bg-white/[0.06] border border-white/12 flex items-center justify-center text-white/80 hover:bg-white/12 active:scale-95 transition cursor-pointer"
                  aria-label="ماه قبل"
                >
                  <ChevronRight className="w-4 h-4" />
                </button>

                <div className="text-center">
                  <span className="text-sm font-bold text-white">
                    {PERSIAN_MONTHS[viewMonth.jm - 1]} {toPersianDigits(viewMonth.jy)}
                  </span>
                  {monthInfo.isLeap && (
                    <span className="mr-2 text-[10px] px-2 py-0.5 rounded-full bg-amber-500/15 text-amber-300 border border-amber-400/25">
                      سال کبیسه
                    </span>
                  )}
                </div>

                <button
                  type="button"
                  onClick={() => {
                    const next = shiftJalaliMonth(viewMonth.jy, viewMonth.jm, 1)
                    setManualMonth({ anchorKey: selectedMonthKey, ...next })
                  }}
                  className="w-8 h-8 rounded-full bg-white/[0.06] border border-white/12 flex items-center justify-center text-white/80 hover:bg-white/12 active:scale-95 transition cursor-pointer"
                  aria-label="ماه بعد"
                >
                  <ChevronLeft className="w-4 h-4" />
                </button>
              </div>

              {/* Weekday Headers */}
              <div className="grid grid-cols-7 gap-1 mb-1.5 text-center">
                {PERSIAN_WEEKDAYS_SHORT.map((w) => (
                  <span key={w} className="text-[10px] font-medium text-white/40 py-1">
                    {w}
                  </span>
                ))}
              </div>

              {/* Monthly Days Grid */}
              <div className="grid grid-cols-7 gap-1">
                {Array.from({ length: monthInfo.leadingEmpty }).map((_, idx) => (
                  <div key={`empty-${idx}`} className="h-10" />
                ))}
                {monthInfo.days.map((dayKey) => {
                  const { jd } = parseJalaliKey(dayKey)
                  const isSelected = dayKey === selectedDate
                  const isToday = dayKey === todayDate
                  const dots = taskDotsByDate.get(dayKey) ?? []

                  return (
                    <button
                      key={dayKey}
                      type="button"
                      onClick={() => {
                        onSelectDate(dayKey)
                        setDrawerOpen(false)
                      }}
                      className={`relative h-10 rounded-xl flex flex-col items-center justify-center transition cursor-pointer ${
                        isSelected
                          ? 'bg-blue-600/35 border border-blue-400/60 text-white shadow-[0_0_16px_rgba(37,99,235,0.4)]'
                          : isToday
                            ? 'bg-cyan-500/15 border border-cyan-400/40 text-cyan-200'
                            : 'hover:bg-white/[0.08] text-white/80'
                      }`}
                    >
                      <span className="text-xs font-semibold leading-none">
                        {toPersianDigits(jd)}
                      </span>
                      <div className="flex items-center gap-0.5 mt-1 h-1.5">
                        {dots.map((hex, i) => (
                          <span
                            key={i}
                            className="w-1 h-1 rounded-full"
                            style={{ backgroundColor: hex }}
                          />
                        ))}
                      </div>
                    </button>
                  )
                })}
              </div>

              {/* Quick jump to today inside drawer */}
              <div className="mt-3 flex justify-center">
                <button
                  type="button"
                  onClick={() => {
                    const tParts = parseJalaliKey(todayDate)
                    setManualMonth(null)
                    onSelectDate(formatJalaliKey(tParts.jy, tParts.jm, tParts.jd))
                    setDrawerOpen(false)
                  }}
                  className="text-[11px] text-cyan-300/90 hover:text-cyan-200 py-1 px-3 rounded-full bg-white/[0.04] border border-white/10 transition cursor-pointer"
                >
                  پرش به امروز ({formatJalaliDisplay(todayDate)})
                </button>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </section>
  )
}
