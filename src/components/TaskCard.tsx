import { motion } from 'framer-motion'
import { Bell, Check, Clock, Pencil, Play, Repeat, Trash2 } from 'lucide-react'
import { useState } from 'react'
import { ACCENT_COLORS } from '../constants/colors'
import type { TaskItem } from '../types'
import { formatDurationPersian, formatTimeFromMinutes } from '../utils/persian'

interface TaskCardProps {
  task: TaskItem
  isFocused?: boolean
  onToggle: (id: string) => void
  onStartFocus: (task: TaskItem) => void
  onEdit: (task: TaskItem) => void
  onDelete: (id: string) => void
}

const SPRING = { type: 'spring' as const, stiffness: 320, damping: 28 }

export function TaskCard({
  task,
  isFocused = false,
  onToggle,
  onStartFocus,
  onEdit,
  onDelete,
}: TaskCardProps) {
  const [pulseKey, setPulseKey] = useState(0)
  const theme = ACCENT_COLORS[task.color]
  const duration = Math.max(0, task.endMinutes - task.startMinutes)
  const isRecurring = task.recurrence !== 'none'
  const hasReminder = task.reminderOffsetMinutes !== null && task.reminderOffsetMinutes !== undefined

  const handleCheck = () => {
    if (!task.completed) {
      setPulseKey((k) => k + 1)
    }
    onToggle(task.id)
  }

  return (
    <motion.div
      layout
      initial={{ opacity: 0, y: 14, scale: 0.97 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      exit={{ opacity: 0, x: 24, scale: 0.95 }}
      transition={SPRING}
      className="liquid-glass rounded-[26px] p-4 overflow-hidden group touch-pan-y"
      style={
        isFocused
          ? {
              borderColor: theme.border,
              boxShadow: `0 0 24px -6px ${theme.glowRgba}`,
            }
          : undefined
      }
    >
      {/* Bottom ambient luminous glow */}
      <div
        className="pointer-events-none absolute -bottom-10 left-1/2 -translate-x-1/2 w-[78%] h-20 rounded-full blur-2xl transition-opacity duration-500"
        style={{
          background: theme.glowRgba,
          opacity: task.completed ? 0.14 : isFocused ? 0.55 : 0.36,
        }}
      />

      {/* Completion radial glow pulse */}
      {pulseKey > 0 && (
        <motion.div
          key={pulseKey}
          initial={{ opacity: 0.75, scale: 0.6 }}
          animate={{ opacity: 0, scale: 1.8 }}
          transition={{ duration: 0.65, ease: 'easeOut' }}
          className="pointer-events-none absolute inset-0 rounded-[26px]"
          style={{
            background: `radial-gradient(circle at 85% 50%, ${theme.glowRgba}, transparent 65%)`,
          }}
        />
      )}

      <div className="relative z-10 flex items-start gap-3.5">
        {/* Tactile animated checkbox */}
        <motion.button
          type="button"
          onClick={handleCheck}
          whileTap={{ scale: 0.85 }}
          aria-label={task.completed ? 'لغو تکمیل کار' : 'تکمیل کار'}
          className="mt-0.5 w-6 h-6 rounded-full flex-shrink-0 flex items-center justify-center border transition-all cursor-pointer"
          style={{
            backgroundColor: task.completed ? theme.hex : 'rgba(255,255,255,0.05)',
            borderColor: task.completed ? theme.hex : 'rgba(255,255,255,0.28)',
            boxShadow: task.completed ? `0 0 16px ${theme.glowRgba}` : 'none',
          }}
        >
          <motion.span
            initial={false}
            animate={{ scale: task.completed ? 1 : 0, opacity: task.completed ? 1 : 0 }}
            transition={SPRING}
          >
            <Check className="w-3.5 h-3.5 text-white stroke-[3]" />
          </motion.span>
        </motion.button>

        {/* Main Content */}
        <div className="flex-1 min-w-0">
          {/* Status pill + Time Range + Recurrence/Reminder Badges */}
          <div className="flex items-center flex-wrap gap-1.5 mb-1.5">
            <span
              className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[10px] font-semibold border"
              style={{
                backgroundColor: theme.badgeBg,
                borderColor: theme.border,
                color: theme.text,
              }}
            >
              <span
                className="w-1.5 h-1.5 rounded-full"
                style={{
                  backgroundColor: theme.hex,
                  boxShadow: `0 0 8px ${theme.hex}`,
                }}
              />
              {task.categoryLabel}
            </span>

            <span className="inline-flex items-center gap-1 text-[11px] font-medium text-white/70 bg-white/[0.05] border border-white/10 px-2.5 py-0.5 rounded-full">
              <Clock className="w-3 h-3 text-white/50" />
              <span>
                از {formatTimeFromMinutes(task.startMinutes)} تا{' '}
                {formatTimeFromMinutes(task.endMinutes)}
              </span>
            </span>

            <span className="text-[10px] text-white/45">{formatDurationPersian(duration)}</span>

            {isRecurring && (
              <span
                title={task.recurrence === 'daily' ? 'تکرار روزانه' : 'تکرار هفتگی'}
                className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-medium bg-white/[0.06] border border-white/12 text-cyan-300"
              >
                <Repeat className="w-2.5 h-2.5" />
                <span>{task.recurrence === 'daily' ? 'روزانه' : 'هفتگی'}</span>
              </span>
            )}

            {hasReminder && !task.completed && (
              <span
                title="دارای یادآور"
                className="inline-flex items-center justify-center w-5 h-5 rounded-full bg-white/[0.06] border border-white/10 text-amber-300"
              >
                <Bell className="w-2.5 h-2.5" />
              </span>
            )}
          </div>

          {/* Title with smooth animated strike-through */}
          <div className="relative inline-block max-w-full">
            <h3
              className={`text-[15px] font-semibold leading-relaxed transition-colors duration-300 ${
                task.completed ? 'text-white/40' : 'text-white'
              }`}
            >
              {task.title}
            </h3>
            <motion.span
              aria-hidden="true"
              initial={false}
              animate={{ scaleX: task.completed ? 1 : 0 }}
              transition={SPRING}
              style={{ originX: 1 }}
              className="absolute right-0 left-0 top-1/2 h-[1.5px] bg-white/50 pointer-events-none"
            />
          </div>

          {/* Focus Mode trigger on uncompleted tasks */}
          {!task.completed && (
            <div className="mt-2.5 flex items-center">
              <button
                type="button"
                onClick={() => onStartFocus(task)}
                className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-[11px] font-semibold border transition active:scale-95 cursor-pointer"
                style={{
                  backgroundColor: isFocused ? theme.softBg : 'rgba(255,255,255,0.06)',
                  borderColor: isFocused ? theme.border : 'rgba(255,255,255,0.14)',
                  color: isFocused ? theme.text : 'rgba(255,255,255,0.85)',
                }}
              >
                <Play className="w-3 h-3 fill-current" />
                <span>{isFocused ? 'در حال تمرکز...' : 'شروع تمرکز'}</span>
              </button>
            </div>
          )}
        </div>

        {/* Actions */}
        <div className="flex items-center gap-1 flex-shrink-0">
          <button
            type="button"
            onClick={() => onEdit(task)}
            className="w-8 h-8 rounded-full flex items-center justify-center text-white/45 hover:text-white hover:bg-white/10 active:scale-90 transition cursor-pointer"
            aria-label="ویرایش کار"
          >
            <Pencil className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            onClick={() => onDelete(task.id)}
            className="w-8 h-8 rounded-full flex items-center justify-center text-white/40 hover:text-rose-400 hover:bg-rose-500/15 active:scale-90 transition cursor-pointer"
            aria-label="حذف کار"
          >
            <Trash2 className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>
    </motion.div>
  )
}
