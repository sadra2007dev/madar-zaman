import { AnimatePresence, motion } from 'framer-motion'
import {
  ArrowDownToLine,
  CalendarArrowUp,
  Check,
  History,
  Trash2,
  X,
} from 'lucide-react'
import { useState } from 'react'
import { ACCENT_COLORS } from '../constants/colors'
import { useBodyScrollLock } from '../hooks/useBodyScrollLock'
import type { TaskItem } from '../types'
import { formatJalaliDisplay } from '../utils/jalali'
import {
  formatDurationPersian,
  formatTimeFromMinutes,
  toPersianDigits,
} from '../utils/persian'

interface RolloverReviewModalProps {
  isOpen: boolean
  tasks: TaskItem[]
  onClose: () => void
  onMoveToToday: (taskIds: string[]) => void
  onMoveToTomorrow: (taskIds: string[]) => void
  onDeleteTasks: (taskIds: string[]) => void
  onDismissAll: () => void
}

const SPRING = { type: 'spring' as const, stiffness: 320, damping: 28 }

function RolloverReviewSheet({
  tasks,
  onClose,
  onMoveToToday,
  onMoveToTomorrow,
  onDeleteTasks,
  onDismissAll,
}: Omit<RolloverReviewModalProps, 'isOpen'>) {
  const [selectedIds, setSelectedIds] = useState<string[]>(() => tasks.map((t) => t.id))

  const activeSelected = selectedIds.filter((id) => tasks.some((t) => t.id === id))

  const toggleId = (id: string) => {
    setSelectedIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id],
    )
  }

  const toggleAll = () => {
    if (activeSelected.length === tasks.length) {
      setSelectedIds([])
    } else {
      setSelectedIds(tasks.map((t) => t.id))
    }
  }

  return (
    <motion.div
      initial={{ y: '100%', opacity: 0.4 }}
      animate={{ y: 0, opacity: 1 }}
      exit={{ y: '100%', opacity: 0 }}
      transition={SPRING}
      className="relative z-10 w-full max-w-md liquid-glass-strong rounded-t-[34px] sm:rounded-[34px] p-5 pb-safe space-y-4 max-h-[90dvh] overflow-y-auto modal-scroll no-scrollbar"
    >
      <div className="w-10 h-1 rounded-full bg-white/20 mx-auto sm:hidden" />

      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <History className="w-4 h-4 text-amber-300" />
          <h2 className="text-base font-bold text-white">بازنگری تسک‌های گذشته</h2>
        </div>
        <button
          type="button"
          onClick={onClose}
          className="w-8 h-8 rounded-full bg-white/[0.08] border border-white/15 flex items-center justify-center text-white/75 cursor-pointer"
          aria-label="بستن"
        >
          <X className="w-4 h-4" />
        </button>
      </div>

      {/* Select All Bar */}
      <div className="flex items-center justify-between px-1">
        <button
          type="button"
          onClick={toggleAll}
          className="text-xs font-medium text-cyan-300 hover:text-cyan-200 cursor-pointer"
        >
          {activeSelected.length === tasks.length ? 'لغو انتخاب همه' : 'انتخاب همه'} (
          {toPersianDigits(activeSelected.length)} از {toPersianDigits(tasks.length)})
        </button>
        <button
          type="button"
          onClick={() => {
            onDismissAll()
            onClose()
          }}
          className="text-xs text-white/50 hover:text-white/80 cursor-pointer"
        >
          نادیده گرفتن همه
        </button>
      </div>

      {/* Task Rows */}
      <div className="space-y-2.5">
        {tasks.map((task) => {
          const checked = activeSelected.includes(task.id)
          const theme = ACCENT_COLORS[task.color]
          const duration = Math.max(15, task.endMinutes - task.startMinutes)

          return (
            <div
              key={task.id}
              className="rounded-3xl bg-white/[0.05] border border-white/10 p-3.5 space-y-2.5"
            >
              <div className="flex items-start gap-3">
                <button
                  type="button"
                  onClick={() => toggleId(task.id)}
                  className="mt-0.5 w-5 h-5 rounded-lg border flex items-center justify-center flex-shrink-0 transition cursor-pointer"
                  style={{
                    backgroundColor: checked ? theme.hex : 'rgba(255,255,255,0.05)',
                    borderColor: checked ? theme.hex : 'rgba(255,255,255,0.3)',
                  }}
                  aria-label="انتخاب تسک"
                >
                  {checked && <Check className="w-3.5 h-3.5 text-white stroke-[3]" />}
                </button>

                <div className="flex-1 min-w-0">
                  <p className="text-sm font-semibold text-white leading-snug">{task.title}</p>
                  <div className="flex items-center flex-wrap gap-2 mt-1 text-[11px] text-white/55">
                    <span>{formatJalaliDisplay(task.date)}</span>
                    <span>•</span>
                    <span>
                      {formatTimeFromMinutes(task.startMinutes)} ({formatDurationPersian(duration)})
                    </span>
                    <span
                      className="px-2 py-0.5 rounded-full text-[10px]"
                      style={{ backgroundColor: theme.badgeBg, color: theme.text }}
                    >
                      {task.categoryLabel}
                    </span>
                  </div>
                </div>
              </div>

              {/* Per-task instant actions */}
              <div className="flex items-center gap-1.5 pt-1">
                <button
                  type="button"
                  onClick={() => onMoveToToday([task.id])}
                  className="flex-1 py-1.5 rounded-xl bg-blue-500/18 border border-blue-400/35 text-[11px] font-semibold text-blue-200 hover:bg-blue-500/28 transition cursor-pointer"
                >
                  به امروز
                </button>
                <button
                  type="button"
                  onClick={() => onMoveToTomorrow([task.id])}
                  className="flex-1 py-1.5 rounded-xl bg-amber-500/18 border border-amber-400/35 text-[11px] font-semibold text-amber-200 hover:bg-amber-500/28 transition cursor-pointer"
                >
                  به فردا
                </button>
                <button
                  type="button"
                  onClick={() => onDeleteTasks([task.id])}
                  className="px-3 py-1.5 rounded-xl bg-rose-500/15 border border-rose-400/30 text-[11px] font-semibold text-rose-300 hover:bg-rose-500/25 transition cursor-pointer"
                  aria-label="حذف یا بایگانی"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          )
        })}
      </div>

      {/* Batch Actions for Selected Items */}
      {activeSelected.length > 0 && (
        <div className="pt-2 border-t border-white/10 grid grid-cols-3 gap-2">
          <button
            type="button"
            onClick={() => {
              onMoveToToday(activeSelected)
              onClose()
            }}
            className="py-2.5 px-2 rounded-2xl bg-blue-600/30 border border-blue-400/50 text-xs font-bold text-blue-100 flex items-center justify-center gap-1 active:scale-95 transition cursor-pointer"
          >
            <ArrowDownToLine className="w-3.5 h-3.5" />
            <span>امروز</span>
          </button>

          <button
            type="button"
            onClick={() => {
              onMoveToTomorrow(activeSelected)
              onClose()
            }}
            className="py-2.5 px-2 rounded-2xl bg-amber-500/25 border border-amber-400/45 text-xs font-bold text-amber-100 flex items-center justify-center gap-1 active:scale-95 transition cursor-pointer"
          >
            <CalendarArrowUp className="w-3.5 h-3.5" />
            <span>فردا</span>
          </button>

          <button
            type="button"
            onClick={() => {
              onDeleteTasks(activeSelected)
              onClose()
            }}
            className="py-2.5 px-2 rounded-2xl bg-rose-500/20 border border-rose-400/40 text-xs font-bold text-rose-200 flex items-center justify-center gap-1 active:scale-95 transition cursor-pointer"
          >
            <Trash2 className="w-3.5 h-3.5" />
            <span>حذف</span>
          </button>
        </div>
      )}
    </motion.div>
  )
}

export function RolloverReviewModal(props: RolloverReviewModalProps) {
  useBodyScrollLock(props.isOpen && props.tasks.length > 0)

  return (
    <AnimatePresence>
      {props.isOpen && props.tasks.length > 0 && (
        <div className="fixed inset-0 z-50 flex items-end justify-center sm:items-center">
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={props.onClose}
            className="absolute inset-0 bg-black/75 backdrop-blur-md touch-none"
          />

          <RolloverReviewSheet
            key={props.tasks.map((t) => t.id).join(',')}
            tasks={props.tasks}
            onClose={props.onClose}
            onMoveToToday={props.onMoveToToday}
            onMoveToTomorrow={props.onMoveToTomorrow}
            onDeleteTasks={props.onDeleteTasks}
            onDismissAll={props.onDismissAll}
          />
        </div>
      )}
    </AnimatePresence>
  )
}
