export type AccentColor = 'blue' | 'amber' | 'magenta' | 'cyan' | 'mint'

export type TaskRecurrence = 'none' | 'daily' | 'weekly'

/** null = بدون یادآور, 0 = راس ساعت شروع, 5/10/15 = دقیقه قبل از شروع */
export type ReminderOffsetMinutes = null | 0 | 5 | 10 | 15

export interface TaskItem {
  id: string
  title: string
  /** Jalali date key formatted as YYYY-MM-DD (zero-padded, e.g., 1405-09-11) */
  date: string
  /** Minutes from 00:00 (0..1439) */
  startMinutes: number
  /** Minutes from 00:00 (1..1440) */
  endMinutes: number
  color: AccentColor
  categoryLabel: string
  completed: boolean
  recurrence: TaskRecurrence
  /** Jalali week indices: 0 = شنبه through 6 = جمعه */
  recurrenceDays?: number[]
  /** Specific Jalali date keys (YYYY-MM-DD) where a recurring task was completed */
  completedDates?: string[]
  reminderOffsetMinutes?: ReminderOffsetMinutes
  /** Marks a past incomplete task as reviewed/dismissed from Smart Daily Rollover */
  rolloverReviewed?: boolean
  sourceIdeaId?: string
  createdAt: string
}

export interface DayTemplateTask {
  title: string
  /** 24h HH:MM string (e.g., "08:30") */
  startTime: string
  durationMinutes: number
  category: string
  color?: AccentColor
}

export interface DayTemplate {
  id: string
  name: string
  icon: 'graduation' | 'rocket' | 'sparkles' | 'briefcase' | 'heart'
  color: AccentColor
  tasks: DayTemplateTask[]
}

export interface FocusSession {
  taskId: string
  taskTitle: string
  taskColor: AccentColor
  dateKey: string
  mode: 'task' | 'pomodoro'
  taskDurationSeconds: number
  totalSeconds: number
  status: 'running' | 'paused'
  /** Epoch timestamp (ms) when countdown reaches 0 (used while running) */
  endTimestamp: number | null
  /** Remaining seconds captured when paused */
  pausedRemainingSeconds: number
}

export interface IdeaSubtask {
  id: string
  title: string
  done: boolean
}

export type IdeaStatus = 'active' | 'parked'

export interface IdeaItem {
  id: string
  title: string
  description: string
  status: IdeaStatus
  color: AccentColor
  progress: number
  subtasks: IdeaSubtask[]
  notes: string
  createdAt: string
  updatedAt: string
}

export interface AppSettings {
  activeHoursPerDay: number
  dayStartHour: number
}

export interface AppDataStore {
  version: 1
  tasks: TaskItem[]
  ideas: IdeaItem[]
  templates: DayTemplate[]
  settings: AppSettings
  isDemoData: boolean
}

export type ActiveTab = 'tasks' | 'ideas'
export type IdeasSubTab = 'active' | 'parked'
