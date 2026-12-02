import { AnimatePresence, motion } from 'framer-motion'
import { LayoutTemplate, Plus, Settings, Sparkles } from 'lucide-react'
import { useEffect, useMemo, useState } from 'react'
import { BottomNav } from './components/BottomNav'
import { DotMatrixRing } from './components/DotMatrixRing'
import { IdeasHub } from './components/IdeasHub'
import { JalaliCalendar } from './components/JalaliCalendar'
import { QuickIdeaModal } from './components/QuickIdeaModal'
import { RolloverBanner } from './components/RolloverBanner'
import { RolloverReviewModal } from './components/RolloverReviewModal'
import { SettingsModal } from './components/SettingsModal'
import { TaskCard } from './components/TaskCard'
import { TaskModal, type TaskModalDraft } from './components/TaskModal'
import { TemplatesModal } from './components/TemplatesModal'
import { TomorrowOverview } from './components/TomorrowOverview'
import { ACCENT_COLOR_LIST, ACCENT_COLORS } from './constants/colors'
import { createStarterData } from './data/starterData'
import type {
  AccentColor,
  ActiveTab,
  AppDataStore,
  AppSettings,
  DayTemplate,
  FocusSession,
  IdeaItem,
  IdeasSubTab,
  TaskItem,
} from './types'
import {
  addDaysToJalaliKey,
  formatJalaliDisplay,
  getTodayJalaliKey,
  getWeekdayIndex,
} from './utils/jalali'
import { syncAllTaskNotifications } from './utils/notifications'
import { toPersianDigits } from './utils/persian'
import {
  clearToEmptyStore,
  loadFocusSession,
  loadStore,
  saveFocusSession,
  saveStore,
} from './utils/storage'
import {
  getTasksForDate,
  hhmmToMinutes,
  minutesToHHMM,
  resolveSlotForRollover,
} from './utils/tasks'
import { syncWidgetSummary } from './utils/widgetBridge'

const SPRING = { type: 'spring' as const, stiffness: 320, damping: 28 }
const POMODORO_SECONDS = 25 * 60

function computeFocusRemainingSeconds(session: FocusSession | null, nowMs: number): number {
  if (!session) return 0
  if (session.status === 'paused' || session.endTimestamp === null) {
    return Math.max(0, session.pausedRemainingSeconds)
  }
  return Math.max(0, Math.ceil((session.endTimestamp - nowMs) / 1000))
}

function suggestNextFreeSlot(tasksOnDate: TaskItem[], defaultDuration = 60): {
  startMinutes: number
  endMinutes: number
} {
  const sorted = [...tasksOnDate].sort((a, b) => a.startMinutes - b.startMinutes)
  const now = new Date()
  const currentRounded = Math.ceil((now.getHours() * 60 + now.getMinutes()) / 30) * 30
  let candidateStart = Math.max(8 * 60, Math.min(21 * 60, currentRounded))

  for (const t of sorted) {
    if (candidateStart + defaultDuration <= t.startMinutes) {
      break
    }
    if (candidateStart < t.endMinutes) {
      candidateStart = Math.min(23 * 60, t.endMinutes)
    }
  }

  const startMinutes = Math.min(1440 - defaultDuration, candidateStart)
  return {
    startMinutes,
    endMinutes: Math.min(1440, startMinutes + defaultDuration),
  }
}

export function App() {
  const [store, setStore] = useState<AppDataStore>(() => loadStore())
  const todayDate = useMemo(() => getTodayJalaliKey(), [])
  const tomorrowDate = useMemo(() => addDaysToJalaliKey(todayDate, 1), [todayDate])

  const [selectedDate, setSelectedDate] = useState<string>(todayDate)
  const [activeTab, setActiveTab] = useState<ActiveTab>('tasks')
  const [ideasSubTab, setIdeasSubTab] = useState<IdeasSubTab>('active')

  const [taskModalDraft, setTaskModalDraft] = useState<TaskModalDraft | null>(null)
  const [isTaskModalOpen, setIsTaskModalOpen] = useState(false)
  const [isIdeaModalOpen, setIsIdeaModalOpen] = useState(false)
  const [isSettingsOpen, setIsSettingsOpen] = useState(false)
  const [isRolloverModalOpen, setIsRolloverModalOpen] = useState(false)
  const [templatesModalState, setTemplatesModalState] = useState<{
    open: boolean
    focusSave: boolean
  }>({ open: false, focusSave: false })
  const [toastMessage, setToastMessage] = useState<string | null>(null)

  // Live Focus Mode state with timestamp-accurate countdown
  const [focusSession, setFocusSession] = useState<FocusSession | null>(() => loadFocusSession())
  const [nowTick, setNowTick] = useState(() => Date.now())

  useEffect(() => {
    saveStore(store)
  }, [store])

  useEffect(() => {
    void syncAllTaskNotifications(store.tasks)
  }, [store.tasks])

  useEffect(() => {
    void syncWidgetSummary(store.tasks, store.settings)
  }, [store.tasks, store.settings])

  useEffect(() => {
    saveFocusSession(focusSession)
  }, [focusSession])

  useEffect(() => {
    if (!focusSession || focusSession.status !== 'running') return
    const interval = window.setInterval(() => {
      setNowTick(Date.now())
    }, 250)

    const onVisibility = () => {
      if (document.visibilityState === 'visible') {
        setNowTick(Date.now())
      }
    }
    document.addEventListener('visibilitychange', onVisibility)

    return () => {
      window.clearInterval(interval)
      document.removeEventListener('visibilitychange', onVisibility)
    }
  }, [focusSession])

  useEffect(() => {
    if (!toastMessage) return
    const timer = window.setTimeout(() => setToastMessage(null), 2600)
    return () => window.clearTimeout(timer)
  }, [toastMessage])

  const focusRemainingSeconds = computeFocusRemainingSeconds(focusSession, nowTick)

  const selectedDayTasks = useMemo(
    () => getTasksForDate(store.tasks, selectedDate),
    [store.tasks, selectedDate],
  )

  const tomorrowTasks = useMemo(
    () => getTasksForDate(store.tasks, tomorrowDate),
    [store.tasks, tomorrowDate],
  )

  const unreviewedPastTasks = useMemo(
    () =>
      store.tasks
        .filter(
          (t) =>
            t.recurrence === 'none' &&
            t.date < todayDate &&
            !t.completed &&
            !t.rolloverReviewed,
        )
        .sort((a, b) => a.date.localeCompare(b.date) || a.startMinutes - b.startMinutes),
    [store.tasks, todayDate],
  )

  const markTaskCompletedOnDate = (taskId: string, dateKey: string, forceComplete?: boolean) => {
    setStore((prev) => ({
      ...prev,
      tasks: prev.tasks.map((t) => {
        if (t.id !== taskId) return t
        if (t.recurrence === 'none') {
          return { ...t, completed: forceComplete ?? !t.completed }
        }
        const existingDates = t.completedDates ?? []
        const alreadyDone = existingDates.includes(dateKey)
        const shouldComplete = forceComplete ?? !alreadyDone
        const nextDates = shouldComplete
          ? Array.from(new Set([...existingDates, dateKey]))
          : existingDates.filter((d) => d !== dateKey)
        return { ...t, completedDates: nextDates }
      }),
    }))
  }

  const openNewTaskModal = (prefill?: Partial<TaskModalDraft>) => {
    const targetDate = prefill?.date ?? selectedDate
    const tasksOnTarget = getTasksForDate(store.tasks, targetDate)
    const suggested = suggestNextFreeSlot(tasksOnTarget, 60)
    const color: AccentColor = prefill?.color ?? 'blue'

    setTaskModalDraft({
      title: prefill?.title ?? '',
      date: targetDate,
      startMinutes: prefill?.startMinutes ?? suggested.startMinutes,
      endMinutes: prefill?.endMinutes ?? suggested.endMinutes,
      color,
      categoryLabel: prefill?.categoryLabel ?? ACCENT_COLORS[color].defaultCategory,
      recurrence: prefill?.recurrence ?? 'none',
      recurrenceDays: prefill?.recurrenceDays ?? [getWeekdayIndex(targetDate)],
      reminderOffsetMinutes: prefill?.reminderOffsetMinutes ?? null,
      sourceIdeaId: prefill?.sourceIdeaId,
    })
    setIsTaskModalOpen(true)
  }

  const openEditTaskModal = (task: TaskItem) => {
    const rawTask = store.tasks.find((t) => t.id === task.id) ?? task
    setTaskModalDraft({
      editingTaskId: rawTask.id,
      title: rawTask.title,
      date: rawTask.date,
      startMinutes: rawTask.startMinutes,
      endMinutes: rawTask.endMinutes,
      color: rawTask.color,
      categoryLabel: rawTask.categoryLabel,
      recurrence: rawTask.recurrence,
      recurrenceDays: rawTask.recurrenceDays ?? [],
      reminderOffsetMinutes: rawTask.reminderOffsetMinutes ?? null,
      sourceIdeaId: rawTask.sourceIdeaId,
    })
    setIsTaskModalOpen(true)
  }

  const handleSaveTask = (draft: TaskModalDraft) => {
    if (draft.editingTaskId) {
      setStore((prev) => ({
        ...prev,
        isDemoData: false,
        tasks: prev.tasks.map((t) =>
          t.id === draft.editingTaskId
            ? {
                ...t,
                title: draft.title,
                date: draft.date,
                startMinutes: draft.startMinutes,
                endMinutes: draft.endMinutes,
                color: draft.color,
                categoryLabel: draft.categoryLabel,
                recurrence: draft.recurrence,
                recurrenceDays: draft.recurrenceDays,
                reminderOffsetMinutes: draft.reminderOffsetMinutes,
                rolloverReviewed: false,
              }
            : t,
        ),
      }))
      setToastMessage('کار با موفقیت ویرایش شد')
    } else {
      const newTask: TaskItem = {
        id: crypto.randomUUID(),
        title: draft.title,
        date: draft.date,
        startMinutes: draft.startMinutes,
        endMinutes: draft.endMinutes,
        color: draft.color,
        categoryLabel: draft.categoryLabel,
        completed: false,
        recurrence: draft.recurrence,
        recurrenceDays: draft.recurrenceDays,
        completedDates: [],
        reminderOffsetMinutes: draft.reminderOffsetMinutes,
        rolloverReviewed: false,
        sourceIdeaId: draft.sourceIdeaId,
        createdAt: new Date().toISOString(),
      }
      setStore((prev) => ({
        ...prev,
        isDemoData: false,
        tasks: [...prev.tasks, newTask],
      }))
      setSelectedDate(draft.date)
      setActiveTab('tasks')
      setToastMessage('در برنامه روزانه ثبت شد')
    }
    setIsTaskModalOpen(false)
  }

  const handleToggleTask = (id: string) => {
    markTaskCompletedOnDate(id, selectedDate)
  }

  const handleDeleteTask = (id: string) => {
    if (focusSession?.taskId === id) {
      setFocusSession(null)
    }
    setStore((prev) => ({
      ...prev,
      tasks: prev.tasks.filter((t) => t.id !== id),
    }))
  }

  // Smart Rollover Actions
  const moveRolloverTasksToDate = (taskIds: string[], targetDate: string) => {
    if (taskIds.length === 0) return
    const idSet = new Set(taskIds)

    setStore((prev) => {
      // Keep non-target tasks first so sequential placement sees already-placed slots
      let workingTasks = prev.tasks.filter((t) => !idSet.has(t.id))
      const toMove = prev.tasks.filter((t) => idSet.has(t.id))

      for (const task of toMove) {
        const duration = Math.max(15, task.endMinutes - task.startMinutes)
        const slot = resolveSlotForRollover(
          workingTasks,
          targetDate,
          task.startMinutes,
          duration,
          prev.settings.dayStartHour,
        )
        workingTasks = [
          ...workingTasks,
          {
            ...task,
            date: targetDate,
            startMinutes: slot.startMinutes,
            endMinutes: slot.endMinutes,
            rolloverReviewed: false,
          },
        ]
      }

      return {
        ...prev,
        tasks: workingTasks,
      }
    })

    setSelectedDate(targetDate)
    const label = targetDate === todayDate ? 'امروز' : 'فردا'
    setToastMessage(`${toPersianDigits(taskIds.length)} تسک به ${label} منتقل شد`)
  }

  const handleDismissRollover = () => {
    if (unreviewedPastTasks.length === 0) return
    const idSet = new Set(unreviewedPastTasks.map((t) => t.id))
    setStore((prev) => ({
      ...prev,
      tasks: prev.tasks.map((t) => (idSet.has(t.id) ? { ...t, rolloverReviewed: true } : t)),
    }))
    setToastMessage('تسک‌های گذشته نادیده گرفته شدند')
  }

  const handleDeleteRolloverTasks = (taskIds: string[]) => {
    const idSet = new Set(taskIds)
    setStore((prev) => ({
      ...prev,
      tasks: prev.tasks.filter((t) => !idSet.has(t.id)),
    }))
    setToastMessage(`${toPersianDigits(taskIds.length)} تسک حذف شد`)
  }

  // Day Templates Actions
  const handleSaveCurrentAsTemplate = (input: {
    name: string
    icon: DayTemplate['icon']
    color: AccentColor
  }) => {
    const tasksToSave = selectedDayTasks.map((t) => ({
      title: t.title,
      startTime: minutesToHHMM(t.startMinutes),
      durationMinutes: Math.max(15, t.endMinutes - t.startMinutes),
      category: t.categoryLabel,
      color: t.color,
    }))
    const newTemplate: DayTemplate = {
      id: crypto.randomUUID(),
      name: input.name,
      icon: input.icon,
      color: input.color,
      tasks: tasksToSave,
    }
    setStore((prev) => ({
      ...prev,
      isDemoData: false,
      templates: [newTemplate, ...prev.templates],
    }))
    setToastMessage(`الگوی «${input.name}» ذخیره شد`)
  }

  const handleUpdateTemplate = (id: string, patch: Partial<DayTemplate>) => {
    setStore((prev) => ({
      ...prev,
      templates: prev.templates.map((tpl) => (tpl.id === id ? { ...tpl, ...patch } : tpl)),
    }))
  }

  const handleDeleteTemplate = (id: string) => {
    setStore((prev) => ({
      ...prev,
      templates: prev.templates.filter((tpl) => tpl.id !== id),
    }))
    setToastMessage('الگو حذف شد')
  }

  const handleApplyTemplate = (template: DayTemplate, mode: 'append' | 'replace') => {
    const nowIso = new Date().toISOString()
    setStore((prev) => {
      const baseTasks =
        mode === 'replace'
          ? prev.tasks.filter((t) => !(t.recurrence === 'none' && t.date === selectedDate))
          : prev.tasks

      const generated: TaskItem[] = template.tasks.map((tplTask) => {
        const startMinutes = hhmmToMinutes(tplTask.startTime)
        const endMinutes = Math.min(1440, startMinutes + tplTask.durationMinutes)
        const matchedColor =
          tplTask.color ??
          ACCENT_COLOR_LIST.find((c) => c.defaultCategory === tplTask.category)?.id ??
          template.color

        return {
          id: crypto.randomUUID(),
          title: tplTask.title,
          date: selectedDate,
          startMinutes,
          endMinutes,
          color: matchedColor,
          categoryLabel: tplTask.category || ACCENT_COLORS[matchedColor].defaultCategory,
          completed: false,
          recurrence: 'none',
          recurrenceDays: [],
          completedDates: [],
          reminderOffsetMinutes: null,
          rolloverReviewed: false,
          createdAt: nowIso,
        }
      })

      return {
        ...prev,
        isDemoData: false,
        tasks: [...baseTasks, ...generated],
      }
    })
    setToastMessage(`الگوی «${template.name}» اعمال شد`)
  }

  // Focus Mode Handlers
  const handleStartFocus = (task: TaskItem) => {
    const now = Date.now()
    const taskDurationSeconds = Math.max(60, (task.endMinutes - task.startMinutes) * 60)
    const nextSession: FocusSession = {
      taskId: task.id,
      taskTitle: task.title,
      taskColor: task.color,
      dateKey: selectedDate,
      mode: 'task',
      taskDurationSeconds,
      totalSeconds: taskDurationSeconds,
      status: 'running',
      endTimestamp: now + taskDurationSeconds * 1000,
      pausedRemainingSeconds: taskDurationSeconds,
    }
    setNowTick(now)
    setFocusSession(nextSession)
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }

  const handleToggleFocusPause = () => {
    if (!focusSession) return
    const now = Date.now()
    if (focusSession.status === 'running') {
      const remaining = computeFocusRemainingSeconds(focusSession, now)
      setFocusSession({
        ...focusSession,
        status: 'paused',
        endTimestamp: null,
        pausedRemainingSeconds: remaining,
      })
    } else {
      const resumeSeconds =
        focusSession.pausedRemainingSeconds > 0
          ? focusSession.pausedRemainingSeconds
          : focusSession.totalSeconds
      setNowTick(now)
      setFocusSession({
        ...focusSession,
        status: 'running',
        endTimestamp: now + resumeSeconds * 1000,
      })
    }
  }

  const handleSwitchFocusMode = (mode: 'task' | 'pomodoro') => {
    if (!focusSession || focusSession.mode === mode) return
    const now = Date.now()
    const totalSeconds =
      mode === 'pomodoro' ? POMODORO_SECONDS : focusSession.taskDurationSeconds
    setNowTick(now)
    setFocusSession({
      ...focusSession,
      mode,
      totalSeconds,
      status: 'running',
      endTimestamp: now + totalSeconds * 1000,
      pausedRemainingSeconds: totalSeconds,
    })
  }

  const handleCompleteFocus = () => {
    if (!focusSession) return
    markTaskCompletedOnDate(focusSession.taskId, focusSession.dateKey || selectedDate, true)
    setFocusSession(null)
    setToastMessage('آفرین! کار با موفقیت تکمیل شد')
  }

  const handleCancelFocus = () => {
    setFocusSession(null)
  }

  // Ideas Handlers
  const handleAddIdea = (input: {
    title: string
    description?: string
    status: 'active' | 'parked'
    color: AccentColor
  }) => {
    const now = new Date().toISOString()
    const newIdea: IdeaItem = {
      id: crypto.randomUUID(),
      title: input.title,
      description: input.description ?? '',
      status: input.status,
      color: input.color,
      progress: 0,
      subtasks: [],
      notes: '',
      createdAt: now,
      updatedAt: now,
    }
    setStore((prev) => ({
      ...prev,
      isDemoData: false,
      ideas: [newIdea, ...prev.ideas],
    }))
    setToastMessage('ایده جدید ذخیره شد')
  }

  const handleUpdateIdea = (id: string, patch: Partial<IdeaItem>) => {
    setStore((prev) => ({
      ...prev,
      ideas: prev.ideas.map((i) =>
        i.id === id ? { ...i, ...patch, updatedAt: new Date().toISOString() } : i,
      ),
    }))
  }

  const handleDeleteIdea = (id: string) => {
    setStore((prev) => ({
      ...prev,
      ideas: prev.ideas.filter((i) => i.id !== id),
    }))
  }

  const handleConvertIdeaToTask = (idea: IdeaItem) => {
    openNewTaskModal({
      title: idea.title,
      date: todayDate,
      color: idea.color,
      categoryLabel: ACCENT_COLORS[idea.color].defaultCategory,
      sourceIdeaId: idea.id,
    })
  }

  const handleUpdateSettings = (patch: Partial<AppSettings>) => {
    setStore((prev) => ({
      ...prev,
      settings: { ...prev.settings, ...patch },
    }))
  }

  const handleQuickAdd = () => {
    if (activeTab === 'tasks') {
      openNewTaskModal()
    } else {
      setIsIdeaModalOpen(true)
    }
  }

  return (
    <div className="min-h-dvh bg-black text-white relative overflow-x-clip touch-pan-y">
      {/* Subtle AMOLED ambient top corner aura */}
      <div
        aria-hidden="true"
        className="pointer-events-none fixed -top-28 left-1/2 -translate-x-1/2 w-[380px] h-56 rounded-full blur-3xl opacity-25"
        style={{
          background:
            activeTab === 'tasks'
              ? 'radial-gradient(circle, rgba(37,99,235,0.65), rgba(6,182,212,0.2), transparent 70%)'
              : 'radial-gradient(circle, rgba(236,72,153,0.55), rgba(245,158,11,0.2), transparent 70%)',
        }}
      />

      {/* Centered Mobile-First App Container */}
      <div className="relative z-10 max-w-md mx-auto px-4 pt-safe pb-bottom-nav">
        {/* Minimal Header */}
        <header className="flex items-center justify-between py-2 mb-3">
          <div>
            <div className="flex items-center gap-2">
              <h1 className="text-lg font-extrabold tracking-tight text-white">مدار زمان</h1>
              {store.isDemoData && (
                <span className="text-[10px] px-2 py-0.5 rounded-full bg-white/[0.06] border border-white/12 text-white/55">
                  داده نمونه
                </span>
              )}
            </div>
            <p className="text-[11px] text-white/50 mt-0.5">
              امروز: {formatJalaliDisplay(todayDate, { withWeekday: true, withYear: true })}
            </p>
          </div>

          <button
            type="button"
            onClick={() => setIsSettingsOpen(true)}
            className="liquid-glass w-10 h-10 rounded-full flex items-center justify-center text-white/75 hover:text-white active:scale-90 transition cursor-pointer"
            aria-label="تنظیمات و پشتیبان‌گیری"
          >
            <Settings className="w-4.5 h-4.5" />
          </button>
        </header>

        {/* Main Content Switch */}
        <AnimatePresence mode="wait">
          {activeTab === 'tasks' ? (
            <motion.main
              key="tab-tasks"
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -10 }}
              transition={SPRING}
              className="space-y-4"
            >
              {/* Smart Daily Rollover Banner near top of Today view */}
              <AnimatePresence>
                {selectedDate === todayDate && unreviewedPastTasks.length > 0 && (
                  <RolloverBanner
                    count={unreviewedPastTasks.length}
                    onMoveAllToToday={() =>
                      moveRolloverTasksToDate(
                        unreviewedPastTasks.map((t) => t.id),
                        todayDate,
                      )
                    }
                    onOpenReview={() => setIsRolloverModalOpen(true)}
                    onDismiss={handleDismissRollover}
                  />
                )}
              </AnimatePresence>

              {/* Hero Dot-Matrix Time Capacity Ring + Live Focus Mode + 24h Timeline */}
              <DotMatrixRing
                tasks={selectedDayTasks}
                settings={store.settings}
                isToday={selectedDate === todayDate}
                focusSession={focusSession}
                focusRemainingSeconds={focusRemainingSeconds}
                onToggleFocusPause={handleToggleFocusPause}
                onSwitchFocusMode={handleSwitchFocusMode}
                onCompleteFocus={handleCompleteFocus}
                onCancelFocus={handleCancelFocus}
              />

              {/* Jalali Week Strip & Expandable Monthly Drawer */}
              <JalaliCalendar
                selectedDate={selectedDate}
                todayDate={todayDate}
                tasks={store.tasks}
                onSelectDate={setSelectedDate}
              />

              {/* Selected Day Tasks Section */}
              <section className="space-y-2.5">
                <div className="flex items-center justify-between gap-2 px-1">
                  <h2 className="text-sm font-bold text-white flex items-center gap-2">
                    <span>
                      {selectedDate === todayDate
                        ? 'کارهای امروز'
                        : `برنامه ${formatJalaliDisplay(selectedDate)}`}
                    </span>
                    <span className="text-[11px] font-semibold px-2 py-0.5 rounded-full bg-white/[0.07] text-white/65">
                      {toPersianDigits(selectedDayTasks.length)}
                    </span>
                  </h2>

                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => setTemplatesModalState({ open: true, focusSave: false })}
                      className="text-[11px] font-semibold text-white/75 hover:text-white bg-white/[0.06] border border-white/12 px-2.5 py-1 rounded-full flex items-center gap-1 active:scale-95 transition cursor-pointer"
                    >
                      <LayoutTemplate className="w-3 h-3 text-cyan-300" />
                      <span>اعمال الگو</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => openNewTaskModal()}
                      className="text-[11px] font-semibold text-cyan-300 hover:text-cyan-200 flex items-center gap-1 cursor-pointer"
                    >
                      <Plus className="w-3.5 h-3.5" />
                      <span>زمان جدید</span>
                    </button>
                  </div>
                </div>

                {selectedDayTasks.length === 0 ? (
                  <motion.div
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    className="liquid-glass rounded-[28px] p-7 text-center space-y-3"
                  >
                    <Sparkles className="w-7 h-7 text-blue-400/80 mx-auto" />
                    <div>
                      <p className="text-sm font-semibold text-white/85">
                        این روز هنوز خالی است
                      </p>
                      <p className="text-xs text-white/45 mt-1">
                        یک بلوک زمانی جدید اضافه کنید یا یکی از الگوهای آماده را اعمال کنید.
                      </p>
                    </div>
                    <div className="flex items-center justify-center gap-2 flex-wrap">
                      <button
                        type="button"
                        onClick={() => openNewTaskModal()}
                        className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full text-xs font-bold bg-blue-600/30 border border-blue-400/45 text-blue-100 hover:bg-blue-600/45 transition cursor-pointer"
                      >
                        <Plus className="w-3.5 h-3.5" />
                        <span>افزودن کار</span>
                      </button>

                      <button
                        type="button"
                        onClick={() => setTemplatesModalState({ open: true, focusSave: false })}
                        className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full text-xs font-bold bg-white/[0.08] border border-white/15 text-white/90 hover:bg-white/14 transition cursor-pointer"
                      >
                        <LayoutTemplate className="w-3.5 h-3.5 text-cyan-300" />
                        <span>اعمال الگو</span>
                      </button>
                    </div>
                  </motion.div>
                ) : (
                  <div className="space-y-2.5">
                    <AnimatePresence initial={false}>
                      {selectedDayTasks.map((task) => (
                        <TaskCard
                          key={task.id}
                          task={task}
                          isFocused={focusSession?.taskId === task.id}
                          onToggle={handleToggleTask}
                          onStartFocus={handleStartFocus}
                          onEdit={openEditTaskModal}
                          onDelete={handleDeleteTask}
                        />
                      ))}
                    </AnimatePresence>

                    <div className="flex justify-end pt-1">
                      <button
                        type="button"
                        onClick={() => setTemplatesModalState({ open: true, focusSave: true })}
                        className="text-[11px] font-medium text-white/55 hover:text-cyan-300 transition flex items-center gap-1.5 px-2 py-1 cursor-pointer"
                      >
                        <LayoutTemplate className="w-3.5 h-3.5" />
                        <span>ذخیره چیدمان امروز به‌عنوان الگو</span>
                      </button>
                    </div>
                  </div>
                )}
              </section>

              {/* Tomorrow's Overview */}
              <TomorrowOverview
                tomorrowDate={tomorrowDate}
                tomorrowTasks={tomorrowTasks}
                onJumpToTomorrow={() => setSelectedDate(tomorrowDate)}
              />
            </motion.main>
          ) : (
            <motion.main
              key="tab-ideas"
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -10 }}
              transition={SPRING}
            >
              <IdeasHub
                ideas={store.ideas}
                subTab={ideasSubTab}
                onSubTabChange={setIdeasSubTab}
                onAddIdea={handleAddIdea}
                onUpdateIdea={handleUpdateIdea}
                onDeleteIdea={handleDeleteIdea}
                onConvertIdeaToTask={handleConvertIdeaToTask}
              />
            </motion.main>
          )}
        </AnimatePresence>

        {/* Minimalist Developer Credit Footer */}
        <footer className="pt-8 pb-4 text-center">
          <p className="text-white/40 text-xs">ساخته شده توسط صدرا</p>
        </footer>
      </div>

      {/* Floating Toast Notification */}
      <AnimatePresence>
        {toastMessage && (
          <motion.div
            initial={{ opacity: 0, y: 16, scale: 0.95 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 16, scale: 0.95 }}
            transition={SPRING}
            className="fixed bottom-24 left-1/2 -translate-x-1/2 z-50 liquid-glass-pill px-4 py-2 rounded-full text-xs font-semibold text-white whitespace-nowrap shadow-[0_8px_28px_rgba(0,0,0,0.85)]"
          >
            {toastMessage}
          </motion.div>
        )}
      </AnimatePresence>

      {/* Floating Liquid Glass Bottom Nav */}
      <BottomNav
        activeTab={activeTab}
        onSelectTab={setActiveTab}
        onQuickAdd={handleQuickAdd}
      />

      {/* Modals */}
      <TaskModal
        isOpen={isTaskModalOpen}
        draft={taskModalDraft}
        todayDate={todayDate}
        existingTasks={store.tasks}
        onClose={() => setIsTaskModalOpen(false)}
        onSave={handleSaveTask}
      />

      <QuickIdeaModal
        isOpen={isIdeaModalOpen}
        defaultStatus={ideasSubTab}
        onClose={() => setIsIdeaModalOpen(false)}
        onSave={handleAddIdea}
      />

      <RolloverReviewModal
        isOpen={isRolloverModalOpen}
        tasks={unreviewedPastTasks}
        onClose={() => setIsRolloverModalOpen(false)}
        onMoveToToday={(ids) => moveRolloverTasksToDate(ids, todayDate)}
        onMoveToTomorrow={(ids) => moveRolloverTasksToDate(ids, tomorrowDate)}
        onDeleteTasks={handleDeleteRolloverTasks}
        onDismissAll={handleDismissRollover}
      />

      <TemplatesModal
        isOpen={templatesModalState.open}
        selectedDate={selectedDate}
        selectedDayTasks={selectedDayTasks}
        templates={store.templates}
        initialFocusSave={templatesModalState.focusSave}
        onClose={() => setTemplatesModalState({ open: false, focusSave: false })}
        onSaveCurrentAsTemplate={handleSaveCurrentAsTemplate}
        onUpdateTemplate={handleUpdateTemplate}
        onDeleteTemplate={handleDeleteTemplate}
        onApplyTemplate={handleApplyTemplate}
      />

      <SettingsModal
        isOpen={isSettingsOpen}
        store={store}
        onClose={() => setIsSettingsOpen(false)}
        onUpdateSettings={handleUpdateSettings}
        onImportStore={(imported) => setStore(imported)}
        onClearDemoData={() => {
          setFocusSession(null)
          setStore(clearToEmptyStore(store.settings, store.templates))
        }}
        onRestoreDemoData={() => {
          setFocusSession(null)
          setStore(createStarterData())
        }}
        onOpenSaveTemplate={() => setTemplatesModalState({ open: true, focusSave: true })}
      />
    </div>
  )
}

export default App
