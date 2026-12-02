import { createStarterData, createStarterTemplates } from '../data/starterData'
import type {
  AccentColor,
  AppDataStore,
  AppSettings,
  DayTemplate,
  DayTemplateTask,
  FocusSession,
  IdeaItem,
  ReminderOffsetMinutes,
  TaskItem,
  TaskRecurrence,
} from '../types'

const STORAGE_KEY = 'madar_zaman_store_v1'
const FOCUS_STORAGE_KEY = 'madar_zaman_focus_v1'
const VALID_COLORS: AccentColor[] = ['blue', 'amber', 'magenta', 'cyan', 'mint']
const VALID_RECURRENCE: TaskRecurrence[] = ['none', 'daily', 'weekly']
const VALID_REMINDERS: ReminderOffsetMinutes[] = [null, 0, 5, 10, 15]
const VALID_ICONS: DayTemplate['icon'][] = ['graduation', 'rocket', 'sparkles', 'briefcase', 'heart']

export function loadStore(): AppDataStore {
  try {
    const raw = localStorage.getItem(STORAGE_KEY)
    if (!raw) {
      const starter = createStarterData()
      saveStore(starter)
      return starter
    }
    const parsed = JSON.parse(raw) as Partial<AppDataStore>
    return sanitizeStore(parsed)
  } catch {
    const starter = createStarterData()
    saveStore(starter)
    return starter
  }
}

export function saveStore(store: AppDataStore): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(store))
  } catch {
    // Ignore storage quota errors gracefully
  }
}

export function loadFocusSession(): FocusSession | null {
  try {
    const raw = localStorage.getItem(FOCUS_STORAGE_KEY)
    if (!raw) return null
    const parsed = JSON.parse(raw) as Partial<FocusSession>
    if (!parsed || typeof parsed.taskId !== 'string' || typeof parsed.totalSeconds !== 'number') {
      return null
    }
    return {
      taskId: parsed.taskId,
      taskTitle: typeof parsed.taskTitle === 'string' ? parsed.taskTitle : 'تمرکز',
      taskColor: VALID_COLORS.includes(parsed.taskColor as AccentColor)
        ? (parsed.taskColor as AccentColor)
        : 'blue',
      dateKey: typeof parsed.dateKey === 'string' ? parsed.dateKey : '',
      mode: parsed.mode === 'pomodoro' ? 'pomodoro' : 'task',
      taskDurationSeconds: Number(parsed.taskDurationSeconds) || 1500,
      totalSeconds: Number(parsed.totalSeconds) || 1500,
      status: parsed.status === 'paused' ? 'paused' : 'running',
      endTimestamp: typeof parsed.endTimestamp === 'number' ? parsed.endTimestamp : null,
      pausedRemainingSeconds: Number(parsed.pausedRemainingSeconds) || 0,
    }
  } catch {
    return null
  }
}

export function saveFocusSession(session: FocusSession | null): void {
  try {
    if (!session) {
      localStorage.removeItem(FOCUS_STORAGE_KEY)
    } else {
      localStorage.setItem(FOCUS_STORAGE_KEY, JSON.stringify(session))
    }
  } catch {
    // Ignore storage quota errors gracefully
  }
}

export function clearToEmptyStore(
  currentSettings?: AppSettings,
  currentTemplates?: DayTemplate[],
): AppDataStore {
  const empty: AppDataStore = {
    version: 1,
    tasks: [],
    ideas: [],
    templates: currentTemplates ?? createStarterTemplates(),
    settings: currentSettings ?? { activeHoursPerDay: 16, dayStartHour: 7 },
    isDemoData: false,
  }
  saveStore(empty)
  return empty
}

export function sanitizeStore(raw: unknown): AppDataStore {
  if (!raw || typeof raw !== 'object') {
    throw new Error('فرمت فایل پشتیبان معتبر نیست.')
  }
  const obj = raw as Record<string, unknown>

  const rawSettings = (obj.settings && typeof obj.settings === 'object'
    ? obj.settings
    : {}) as Record<string, unknown>

  const activeHours = Number(rawSettings.activeHoursPerDay)
  const dayStart = Number(rawSettings.dayStartHour)

  const settings: AppSettings = {
    activeHoursPerDay:
      Number.isFinite(activeHours) && activeHours >= 4 && activeHours <= 24 ? activeHours : 16,
    dayStartHour: Number.isFinite(dayStart) && dayStart >= 0 && dayStart <= 18 ? dayStart : 7,
  }

  const tasks: TaskItem[] = Array.isArray(obj.tasks)
    ? obj.tasks
        .filter((t): t is Record<string, unknown> => Boolean(t && typeof t === 'object'))
        .map((t) => {
          const color = VALID_COLORS.includes(t.color as AccentColor)
            ? (t.color as AccentColor)
            : 'blue'
          const start = Math.max(0, Math.min(1410, Number(t.startMinutes) || 540))
          const end = Math.max(start + 15, Math.min(1440, Number(t.endMinutes) || start + 60))

          const recurrence: TaskRecurrence = VALID_RECURRENCE.includes(
            t.recurrence as TaskRecurrence,
          )
            ? (t.recurrence as TaskRecurrence)
            : 'none'

          const recurrenceDays = Array.isArray(t.recurrenceDays)
            ? Array.from(
                new Set(
                  t.recurrenceDays
                    .map((d) => Number(d))
                    .filter((d) => Number.isInteger(d) && d >= 0 && d <= 6),
                ),
              )
            : []

          const completedDates = Array.isArray(t.completedDates)
            ? Array.from(
                new Set(
                  t.completedDates.filter(
                    (d): d is string => typeof d === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(d),
                  ),
                ),
              )
            : []

          const reminderRaw =
            t.reminderOffsetMinutes === undefined || t.reminderOffsetMinutes === null
              ? null
              : Number(t.reminderOffsetMinutes)
          const reminderOffsetMinutes: ReminderOffsetMinutes = VALID_REMINDERS.includes(
            reminderRaw as ReminderOffsetMinutes,
          )
            ? (reminderRaw as ReminderOffsetMinutes)
            : null

          return {
            id: typeof t.id === 'string' && t.id ? t.id : crypto.randomUUID(),
            title: typeof t.title === 'string' ? t.title : 'کار بدون عنوان',
            date:
              typeof t.date === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(t.date)
                ? t.date
                : '1405-01-01',
            startMinutes: start,
            endMinutes: end,
            color,
            categoryLabel: typeof t.categoryLabel === 'string' ? t.categoryLabel : 'برنامه',
            completed: Boolean(t.completed),
            recurrence,
            recurrenceDays,
            completedDates,
            reminderOffsetMinutes,
            rolloverReviewed: Boolean(t.rolloverReviewed),
            sourceIdeaId: typeof t.sourceIdeaId === 'string' ? t.sourceIdeaId : undefined,
            createdAt: typeof t.createdAt === 'string' ? t.createdAt : new Date().toISOString(),
          }
        })
    : []

  const ideas: IdeaItem[] = Array.isArray(obj.ideas)
    ? obj.ideas
        .filter((i): i is Record<string, unknown> => Boolean(i && typeof i === 'object'))
        .map((i) => {
          const color = VALID_COLORS.includes(i.color as AccentColor)
            ? (i.color as AccentColor)
            : 'cyan'
          const subtasks = Array.isArray(i.subtasks)
            ? i.subtasks
                .filter((s): s is Record<string, unknown> => Boolean(s && typeof s === 'object'))
                .map((s) => ({
                  id: typeof s.id === 'string' && s.id ? s.id : crypto.randomUUID(),
                  title: typeof s.title === 'string' ? s.title : '',
                  done: Boolean(s.done),
                }))
                .filter((s) => s.title.trim().length > 0)
            : []
          return {
            id: typeof i.id === 'string' && i.id ? i.id : crypto.randomUUID(),
            title: typeof i.title === 'string' ? i.title : 'ایده بدون عنوان',
            description: typeof i.description === 'string' ? i.description : '',
            status: i.status === 'active' ? 'active' : 'parked',
            color,
            progress: Math.max(0, Math.min(100, Number(i.progress) || 0)),
            subtasks,
            notes: typeof i.notes === 'string' ? i.notes : '',
            createdAt: typeof i.createdAt === 'string' ? i.createdAt : new Date().toISOString(),
            updatedAt: typeof i.updatedAt === 'string' ? i.updatedAt : new Date().toISOString(),
          }
        })
    : []

  const templates: DayTemplate[] = Array.isArray(obj.templates)
    ? obj.templates
        .filter((tpl): tpl is Record<string, unknown> => Boolean(tpl && typeof tpl === 'object'))
        .map((tpl) => {
          const color = VALID_COLORS.includes(tpl.color as AccentColor)
            ? (tpl.color as AccentColor)
            : 'blue'
          const icon = VALID_ICONS.includes(tpl.icon as DayTemplate['icon'])
            ? (tpl.icon as DayTemplate['icon'])
            : 'sparkles'
          const tplTasks: DayTemplateTask[] = Array.isArray(tpl.tasks)
            ? tpl.tasks
                .filter((tk): tk is Record<string, unknown> => Boolean(tk && typeof tk === 'object'))
                .map((tk) => ({
                  title: typeof tk.title === 'string' ? tk.title : 'کار بدون عنوان',
                  startTime:
                    typeof tk.startTime === 'string' && /^\d{2}:\d{2}$/.test(tk.startTime)
                      ? tk.startTime
                      : '09:00',
                  durationMinutes: Math.max(15, Math.min(720, Number(tk.durationMinutes) || 60)),
                  category: typeof tk.category === 'string' ? tk.category : 'برنامه',
                  color: VALID_COLORS.includes(tk.color as AccentColor)
                    ? (tk.color as AccentColor)
                    : color,
                }))
            : []
          return {
            id: typeof tpl.id === 'string' && tpl.id ? tpl.id : crypto.randomUUID(),
            name: typeof tpl.name === 'string' && tpl.name ? tpl.name : 'الگوی روزانه',
            icon,
            color,
            tasks: tplTasks,
          }
        })
    : createStarterTemplates()

  return {
    version: 1,
    tasks,
    ideas,
    templates,
    settings,
    isDemoData: Boolean(obj.isDemoData),
  }
}

export { findOverlappingTasks } from './tasks'
