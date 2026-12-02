import { AnimatePresence, motion } from 'framer-motion'
import { ArrowLeft, CalendarClock, ChevronDown } from 'lucide-react'
import { useMemo, useState } from 'react'
import { ACCENT_COLORS } from '../constants/colors'
import type { TaskItem } from '../types'
import { formatJalaliDisplay } from '../utils/jalali'
import {
  formatHoursDecimalPersian,
  formatTimeFromMinutes,
  toPersianDigits,
} from '../utils/persian'

interface TomorrowOverviewProps {
  tomorrowDate: string
  tomorrowTasks: TaskItem[]
  onJumpToTomorrow: () => void
}

const SPRING = { type: 'spring' as const, stiffness: 320, damping: 28 }

export function TomorrowOverview({
  tomorrowDate,
  tomorrowTasks,
  onJumpToTomorrow,
}: TomorrowOverviewProps) {
  const [expanded, setExpanded] = useState(true)

  const sortedTasks = useMemo(
    () => [...tomorrowTasks].sort((a, b) => a.startMinutes - b.startMinutes),
    [tomorrowTasks],
  )

  const totalMinutes = useMemo(
    () => sortedTasks.reduce((sum, t) => sum + Math.max(0, t.endMinutes - t.startMinutes), 0),
    [sortedTasks],
  )

  return (
    <section className="liquid-glass rounded-[28px] p-4 overflow-hidden">
      <div className="flex items-center justify-between gap-2">
        <button
          type="button"
          onClick={() => setExpanded((e) => !e)}
          className="flex items-center gap-2.5 text-right cursor-pointer"
        >
          <div className="w-9 h-9 rounded-2xl bg-amber-500/15 border border-amber-400/30 flex items-center justify-center text-amber-300">
            <CalendarClock className="w-4 h-4" />
          </div>
          <div>
            <div className="flex items-center gap-1.5">
              <h3 className="text-sm font-bold text-white">دید کلی از فردا</h3>
              <motion.span
                animate={{ rotate: expanded ? 180 : 0 }}
                transition={SPRING}
                className="text-white/50"
              >
                <ChevronDown className="w-4 h-4" />
              </motion.span>
            </div>
            <p className="text-[11px] text-white/55">
              {formatJalaliDisplay(tomorrowDate, { withWeekday: true })} •{' '}
              {formatHoursDecimalPersian(totalMinutes)} ساعت برنامه‌ریزی‌شده
            </p>
          </div>
        </button>

        <button
          type="button"
          onClick={onJumpToTomorrow}
          className="flex items-center gap-1 px-3 py-1.5 rounded-full text-[11px] font-medium bg-white/[0.07] border border-white/15 text-white/85 hover:bg-white/12 active:scale-95 transition cursor-pointer"
        >
          <span>برنامه فردا</span>
          <ArrowLeft className="w-3 h-3" />
        </button>
      </div>

      <AnimatePresence initial={false}>
        {expanded && (
          <motion.div
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: 'auto' }}
            exit={{ opacity: 0, height: 0 }}
            transition={SPRING}
            className="overflow-hidden"
          >
            {sortedTasks.length === 0 ? (
              <div className="mt-3 pt-3 border-t border-white/10 text-xs text-white/45 text-center py-2">
                برای فردا هنوز کاری ثبت نشده است.
              </div>
            ) : (
              <div className="mt-3 pt-3 border-t border-white/10 space-y-2">
                {sortedTasks.map((task) => {
                  const theme = ACCENT_COLORS[task.color]
                  return (
                    <div
                      key={task.id}
                      className="flex items-center justify-between gap-3 rounded-2xl bg-white/[0.04] border border-white/[0.07] px-3 py-2"
                    >
                      <div className="flex items-center gap-2.5 min-w-0">
                        <span
                          className="w-2 h-2 rounded-full flex-shrink-0"
                          style={{
                            backgroundColor: theme.hex,
                            boxShadow: `0 0 8px ${theme.hex}`,
                          }}
                        />
                        <span className="text-xs font-medium text-white/85 truncate">
                          {task.title}
                        </span>
                      </div>
                      <span className="text-[11px] text-white/50 flex-shrink-0">
                        {formatTimeFromMinutes(task.startMinutes)} -{' '}
                        {formatTimeFromMinutes(task.endMinutes)}
                      </span>
                    </div>
                  )
                })}
                <p className="text-[10px] text-white/40 text-left px-1">
                  مجموع {toPersianDigits(sortedTasks.length)} کار در پیش است
                </p>
              </div>
            )}
          </motion.div>
        )}
      </AnimatePresence>
    </section>
  )
}
