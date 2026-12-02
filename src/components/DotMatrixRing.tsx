import { AnimatePresence, motion } from 'framer-motion'
import { CheckCircle2, Clock, Flame, Layers, Pause, Play, Timer, X } from 'lucide-react'
import { useEffect, useMemo, useState } from 'react'
import { ACCENT_COLORS } from '../constants/colors'
import type { AppSettings, FocusSession, TaskItem } from '../types'
import {
  formatCountdownPersian,
  formatDurationPersian,
  formatHoursDecimalPersian,
  formatTimeFromMinutes,
  toPersianDigits,
} from '../utils/persian'

interface DotMatrixRingProps {
  tasks: TaskItem[]
  settings: AppSettings
  isToday: boolean
  focusSession: FocusSession | null
  focusRemainingSeconds: number
  onToggleFocusPause: () => void
  onSwitchFocusMode: (mode: 'task' | 'pomodoro') => void
  onCompleteFocus: () => void
  onCancelFocus: () => void
}

const SPRING = { type: 'spring' as const, stiffness: 320, damping: 28 }
const SPOKES = 36
const RINGS = [108, 91, 74] as const
const DOT_RADII = [3.1, 2.7, 2.3] as const

export function DotMatrixRing({
  tasks,
  settings,
  isToday,
  focusSession,
  focusRemainingSeconds,
  onToggleFocusPause,
  onSwitchFocusMode,
  onCompleteFocus,
  onCancelFocus,
}: DotMatrixRingProps) {
  const [showTimeline, setShowTimeline] = useState(true)
  const [hoveredTaskId, setHoveredTaskId] = useState<string | null>(null)

  const [nowMinutes, setNowMinutes] = useState(() => {
    const d = new Date()
    return d.getHours() * 60 + d.getMinutes()
  })

  useEffect(() => {
    const timer = window.setInterval(() => {
      const d = new Date()
      setNowMinutes(d.getHours() * 60 + d.getMinutes())
    }, 60_000)
    return () => window.clearInterval(timer)
  }, [])

  const sortedTasks = useMemo(
    () => [...tasks].sort((a, b) => a.startMinutes - b.startMinutes),
    [tasks],
  )

  const totalScheduledMinutes = useMemo(
    () => sortedTasks.reduce((sum, t) => sum + Math.max(0, t.endMinutes - t.startMinutes), 0),
    [sortedTasks],
  )

  const completedCount = useMemo(
    () => sortedTasks.filter((t) => t.completed).length,
    [sortedTasks],
  )

  const activeDayMinutes = settings.activeHoursPerDay * 60
  const capacityPct = Math.min(100, Math.round((totalScheduledMinutes / activeDayMinutes) * 100))

  // Compute radial spoke colors either for Focus Mode or Daily Capacity Mode
  const spokeColors = useMemo(() => {
    if (focusSession) {
      const ratio =
        focusSession.totalSeconds > 0
          ? Math.max(0, Math.min(1, focusRemainingSeconds / focusSession.totalSeconds))
          : 0
      const filledSpokes = Math.round(ratio * SPOKES)
      const focusHex = ACCENT_COLORS[focusSession.taskColor].hex
      return Array.from({ length: SPOKES }, (_, i) => (i < filledSpokes ? focusHex : null))
    }

    const filledSpokes = Math.min(
      SPOKES,
      Math.round((totalScheduledMinutes / activeDayMinutes) * SPOKES),
    )

    if (filledSpokes === 0 || sortedTasks.length === 0) {
      return Array.from({ length: SPOKES }, () => null as string | null)
    }

    const colors: (string | null)[] = []
    for (let i = 0; i < SPOKES; i++) {
      if (i >= filledSpokes) {
        colors.push(null)
        continue
      }
      const targetMinute = ((i + 0.5) / filledSpokes) * totalScheduledMinutes
      let acc = 0
      let matchedHex = ACCENT_COLORS[sortedTasks[0].color].hex
      for (const task of sortedTasks) {
        const dur = Math.max(0, task.endMinutes - task.startMinutes)
        acc += dur
        if (targetMinute <= acc) {
          matchedHex = ACCENT_COLORS[task.color].hex
          break
        }
      }
      colors.push(matchedHex)
    }
    return colors
  }, [focusSession, focusRemainingSeconds, sortedTasks, totalScheduledMinutes, activeDayMinutes])

  const dominantGlow = useMemo(() => {
    if (focusSession) return ACCENT_COLORS[focusSession.taskColor].glowRgba
    if (sortedTasks.length === 0) return 'rgba(37, 99, 235, 0.25)'
    const firstActive = sortedTasks.find((t) => !t.completed) ?? sortedTasks[0]
    return ACCENT_COLORS[firstActive.color].glowRgba
  }, [focusSession, sortedTasks])

  const hoveredTask = useMemo(
    () => sortedTasks.find((t) => t.id === hoveredTaskId) ?? null,
    [sortedTasks, hoveredTaskId],
  )

  const focusTheme = focusSession ? ACCENT_COLORS[focusSession.taskColor] : null
  const isFocusFinished = Boolean(focusSession && focusRemainingSeconds <= 0)

  return (
    <section className="liquid-glass rounded-[32px] p-5 overflow-hidden">
      {/* Bottom ambient luminous mesh */}
      <div
        className="pointer-events-none absolute -bottom-16 left-1/2 -translate-x-1/2 w-[88%] h-40 rounded-full blur-3xl transition-colors duration-700"
        style={{
          background: dominantGlow,
          opacity: focusSession ? 0.62 : 0.45,
        }}
      />

      {/* Top micro header inside hero */}
      <AnimatePresence mode="wait">
        {focusSession ? (
          <motion.div
            key="focus-header"
            initial={{ opacity: 0, y: -6 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -6 }}
            transition={SPRING}
            className="relative z-10 flex items-center justify-between gap-2 mb-1"
          >
            <div className="flex items-center gap-2 text-xs font-semibold text-white/90">
              <span
                className={`w-2 h-2 rounded-full ${
                  focusSession.status === 'running' && !isFocusFinished ? 'animate-pulse' : ''
                }`}
                style={{
                  backgroundColor: focusTheme?.hex,
                  boxShadow: `0 0 10px ${focusTheme?.hex}`,
                }}
              />
              <span>حالت تمرکز زنده</span>
            </div>

            {/* Task duration vs 25m Pomodoro toggle */}
            <div className="flex items-center gap-1 p-0.5 rounded-full bg-white/[0.06] border border-white/12">
              <button
                type="button"
                onClick={() => onSwitchFocusMode('task')}
                className={`px-2.5 py-1 rounded-full text-[10px] font-semibold transition cursor-pointer ${
                  focusSession.mode === 'task'
                    ? 'bg-white/[0.16] text-white'
                    : 'text-white/55 hover:text-white'
                }`}
              >
                زمان کار
              </button>
              <button
                type="button"
                onClick={() => onSwitchFocusMode('pomodoro')}
                className={`flex items-center gap-1 px-2.5 py-1 rounded-full text-[10px] font-semibold transition cursor-pointer ${
                  focusSession.mode === 'pomodoro'
                    ? 'bg-white/[0.16] text-white'
                    : 'text-white/55 hover:text-white'
                }`}
              >
                <Timer className="w-3 h-3" />
                <span>پومودورو ۲۵د</span>
              </button>
            </div>
          </motion.div>
        ) : (
          <motion.div
            key="capacity-header"
            initial={{ opacity: 0, y: -6 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -6 }}
            transition={SPRING}
            className="relative z-10 flex items-center justify-between mb-1"
          >
            <div className="flex items-center gap-2 text-xs text-white/60">
              <span
                className="w-2 h-2 rounded-full"
                style={{
                  backgroundColor:
                    totalScheduledMinutes > 0 ? '#06B6D4' : 'rgba(255,255,255,0.25)',
                  boxShadow: totalScheduledMinutes > 0 ? '0 0 10px #06B6D4' : 'none',
                }}
              />
              <span>ظرفیت روزانه ({toPersianDigits(settings.activeHoursPerDay)} ساعت مفید)</span>
            </div>

            <button
              type="button"
              onClick={() => setShowTimeline((v) => !v)}
              className="flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-medium text-white/75 bg-white/[0.06] border border-white/10 hover:bg-white/10 transition active:scale-95 cursor-pointer"
            >
              <Layers className="w-3.5 h-3.5 text-cyan-400" />
              <span>{showTimeline ? 'بستن خط زمان' : 'خط زمان ۲۴ ساعته'}</span>
            </button>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Concentric Dot-Matrix Ring SVG */}
      <div className="relative z-10 flex items-center justify-center my-1">
        <div className="relative w-[248px] h-[248px] flex items-center justify-center">
          <svg
            viewBox="0 0 260 260"
            className="w-full h-full overflow-visible"
            aria-label={
              focusSession ? 'تایمر دایره‌ای حالت تمرکز زنده' : 'نمودار دایره‌ای ظرفیت زمانی روز'
            }
          >
            <defs>
              <filter id="dotGlow" x="-60%" y="-60%" width="220%" height="220%">
                <feGaussianBlur stdDeviation="3.4" result="blur" />
                <feMerge>
                  <feMergeNode in="blur" />
                  <feMergeNode in="SourceGraphic" />
                </feMerge>
              </filter>
              <radialGradient id="centerGlassGrad" cx="50%" cy="35%" r="65%">
                <stop offset="0%" stopColor="rgba(255,255,255,0.09)" />
                <stop offset="100%" stopColor="rgba(255,255,255,0.02)" />
              </radialGradient>
            </defs>

            <circle
              cx="130"
              cy="130"
              r="58"
              fill="url(#centerGlassGrad)"
              stroke={focusTheme ? focusTheme.border : 'rgba(255,255,255,0.12)'}
              strokeWidth="1"
            />

            {Array.from({ length: SPOKES }).map((_, spokeIdx) => {
              const angle = (spokeIdx / SPOKES) * Math.PI * 2 - Math.PI / 2
              const activeColor = spokeColors[spokeIdx]

              return RINGS.map((radius, ringIdx) => {
                const cx = 130 + Math.cos(angle) * radius
                const cy = 130 + Math.sin(angle) * radius
                const dotR = DOT_RADII[ringIdx]
                const isOuter = ringIdx === 0
                const opacity = activeColor
                  ? isOuter
                    ? 1
                    : ringIdx === 1
                      ? 0.85
                      : 0.68
                  : isOuter
                    ? 0.14
                    : ringIdx === 1
                      ? 0.1
                      : 0.07

                return (
                  <motion.circle
                    key={`${spokeIdx}-${ringIdx}`}
                    cx={cx}
                    cy={cy}
                    r={dotR}
                    initial={false}
                    animate={{
                      fill: activeColor ?? '#FFFFFF',
                      opacity,
                      scale: activeColor ? 1 : 0.88,
                    }}
                    transition={{
                      duration: focusSession ? 0.22 : 0.35,
                      delay: !focusSession && activeColor ? spokeIdx * 0.008 : 0,
                    }}
                    filter={activeColor && isOuter ? 'url(#dotGlow)' : undefined}
                  />
                )
              })
            })}
          </svg>

          {/* Center Metric Display */}
          <div className="absolute inset-0 flex flex-col items-center justify-center text-center pointer-events-none px-9">
            <AnimatePresence mode="wait">
              {focusSession ? (
                <motion.div
                  key="focus-center"
                  initial={{ opacity: 0, scale: 0.9 }}
                  animate={{ opacity: 1, scale: 1 }}
                  exit={{ opacity: 0, scale: 0.9 }}
                  transition={SPRING}
                  className="flex flex-col items-center"
                >
                  <span
                    className="inline-flex items-center gap-1 text-[10px] font-semibold px-2 py-0.5 rounded-full mb-1"
                    style={{
                      backgroundColor: focusTheme?.badgeBg,
                      color: focusTheme?.text,
                    }}
                  >
                    <Flame className="w-3 h-3" />
                    {isFocusFinished
                      ? 'پایان زمان'
                      : focusSession.status === 'paused'
                        ? 'متوقف شده'
                        : 'در حال تمرکز'}
                  </span>
                  <span
                    dir="ltr"
                    className="text-[28px] leading-tight font-extrabold tracking-tight text-white tabular-nums drop-shadow-[0_2px_14px_rgba(255,255,255,0.25)]"
                  >
                    {formatCountdownPersian(focusRemainingSeconds)}
                  </span>
                  <span className="mt-1 text-[10px] font-medium text-white/75 line-clamp-2 max-w-[110px] leading-snug">
                    {focusSession.taskTitle}
                  </span>
                </motion.div>
              ) : (
                <motion.div
                  key="capacity-center"
                  initial={{ opacity: 0, scale: 0.9 }}
                  animate={{ opacity: 1, scale: 1 }}
                  exit={{ opacity: 0, scale: 0.9 }}
                  transition={SPRING}
                  className="flex flex-col items-center"
                >
                  <span className="text-[28px] leading-tight font-extrabold tracking-tight text-white drop-shadow-[0_2px_12px_rgba(255,255,255,0.2)]">
                    {formatHoursDecimalPersian(totalScheduledMinutes)}{' '}
                    <span className="text-sm font-medium text-white/75">ساعت</span>
                  </span>
                  <span className="text-[11px] font-medium text-cyan-300/90 mt-0.5">
                    {toPersianDigits(capacityPct)}٪ روز پر است
                  </span>
                  {sortedTasks.length > 0 ? (
                    <span className="mt-1.5 text-[10px] px-2 py-0.5 rounded-full bg-white/[0.08] border border-white/10 text-white/70">
                      {toPersianDigits(completedCount)} از {toPersianDigits(sortedTasks.length)} کار
                      انجام شد
                    </span>
                  ) : (
                    <span className="mt-1.5 text-[10px] text-white/40">هنوز برنامه‌ای ثبت نشده</span>
                  )}
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        </div>
      </div>

      {/* Bottom Area: Focus Controls OR 24h Timeline Bar */}
      <AnimatePresence mode="wait">
        {focusSession ? (
          <motion.div
            key="focus-controls"
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 10 }}
            transition={SPRING}
            className="relative z-10 pt-2 space-y-2.5"
          >
            <div className="grid grid-cols-3 gap-2">
              <button
                type="button"
                onClick={onToggleFocusPause}
                className="py-2.5 px-2 rounded-2xl bg-white/[0.08] border border-white/15 text-xs font-semibold text-white flex items-center justify-center gap-1.5 hover:bg-white/14 active:scale-95 transition cursor-pointer"
              >
                {focusSession.status === 'running' ? (
                  <>
                    <Pause className="w-3.5 h-3.5 text-amber-300" />
                    <span>توقف موقت</span>
                  </>
                ) : (
                  <>
                    <Play className="w-3.5 h-3.5 text-cyan-300" />
                    <span>ادامه</span>
                  </>
                )}
              </button>

              <button
                type="button"
                onClick={onCompleteFocus}
                className="py-2.5 px-2 rounded-2xl text-xs font-bold text-white flex items-center justify-center gap-1.5 active:scale-95 transition cursor-pointer"
                style={{
                  backgroundColor: focusTheme?.softBg,
                  border: `1px solid ${focusTheme?.border}`,
                  boxShadow: `0 6px 18px -6px ${focusTheme?.glowRgba}`,
                }}
              >
                <CheckCircle2 className="w-3.5 h-3.5" />
                <span>پایان و تیک</span>
              </button>

              <button
                type="button"
                onClick={onCancelFocus}
                className="py-2.5 px-2 rounded-2xl bg-rose-500/12 border border-rose-400/25 text-xs font-semibold text-rose-200 flex items-center justify-center gap-1.5 hover:bg-rose-500/22 active:scale-95 transition cursor-pointer"
              >
                <X className="w-3.5 h-3.5" />
                <span>خروج</span>
              </button>
            </div>
          </motion.div>
        ) : (
          showTimeline && (
            <motion.div
              key="timeline-bar"
              initial={{ opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: 'auto' }}
              exit={{ opacity: 0, height: 0 }}
              transition={SPRING}
              className="relative z-10 overflow-hidden pt-2"
            >
              <div className="rounded-2xl bg-white/[0.04] border border-white/[0.08] p-3">
                <div className="flex items-center justify-between text-[10px] text-white/55 mb-2">
                  <span className="flex items-center gap-1">
                    <Clock className="w-3 h-3 text-white/50" />
                    نوار ۲۴ ساعته زمان‌بندی
                  </span>
                  {hoveredTask ? (
                    <span className="text-white/90 font-medium truncate max-w-[180px]">
                      {hoveredTask.title} (
                      {formatDurationPersian(hoveredTask.endMinutes - hoveredTask.startMinutes)})
                    </span>
                  ) : (
                    <span>
                      آزاد:{' '}
                      {formatHoursDecimalPersian(
                        Math.max(0, activeDayMinutes - totalScheduledMinutes),
                      )}{' '}
                      ساعت
                    </span>
                  )}
                </div>

                <div
                  dir="ltr"
                  className="relative h-5 w-full rounded-xl bg-black/70 border border-white/10 overflow-hidden"
                >
                  <div
                    className="absolute top-0 bottom-0 bg-white/[0.04]"
                    style={{
                      left: `${(settings.dayStartHour / 24) * 100}%`,
                      width: `${(settings.activeHoursPerDay / 24) * 100}%`,
                    }}
                  />

                  {[6, 12, 18].map((h) => (
                    <div
                      key={h}
                      className="absolute top-0 bottom-0 w-px bg-white/[0.08]"
                      style={{ left: `${(h / 24) * 100}%` }}
                    />
                  ))}

                  {sortedTasks.map((task) => {
                    const leftPct = (task.startMinutes / 1440) * 100
                    const widthPct = Math.max(
                      1.2,
                      ((task.endMinutes - task.startMinutes) / 1440) * 100,
                    )
                    const theme = ACCENT_COLORS[task.color]

                    return (
                      <motion.button
                        key={task.id}
                        type="button"
                        onMouseEnter={() => setHoveredTaskId(task.id)}
                        onMouseLeave={() => setHoveredTaskId(null)}
                        onClick={() =>
                          setHoveredTaskId((prev) => (prev === task.id ? null : task.id))
                        }
                        initial={{ scaleX: 0 }}
                        animate={{ scaleX: 1 }}
                        transition={SPRING}
                        className="absolute top-1 bottom-1 rounded-md cursor-pointer transition-opacity"
                        style={{
                          left: `${leftPct}%`,
                          width: `${widthPct}%`,
                          backgroundColor: theme.hex,
                          opacity: task.completed ? 0.45 : 0.92,
                          boxShadow: `0 0 10px ${theme.glowRgba}`,
                        }}
                        title={`${task.title} (${formatTimeFromMinutes(task.startMinutes)} - ${formatTimeFromMinutes(task.endMinutes)})`}
                      />
                    )
                  })}

                  {isToday && (
                    <div
                      className="absolute top-0 bottom-0 w-[2px] bg-white shadow-[0_0_8px_#fff] z-10 pointer-events-none"
                      style={{ left: `${(nowMinutes / 1440) * 100}%` }}
                    />
                  )}
                </div>

                <div
                  dir="ltr"
                  className="flex justify-between text-[9px] text-white/40 mt-1.5 px-0.5 tabular-nums"
                >
                  <span>{toPersianDigits('00:00')}</span>
                  <span>{toPersianDigits('06:00')}</span>
                  <span>{toPersianDigits('12:00')}</span>
                  <span>{toPersianDigits('18:00')}</span>
                  <span>{toPersianDigits('24:00')}</span>
                </div>
              </div>
            </motion.div>
          )
        )}
      </AnimatePresence>
    </section>
  )
}
