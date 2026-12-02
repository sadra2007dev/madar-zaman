import { AnimatePresence, motion } from 'framer-motion'
import {
  BookmarkPlus,
  Briefcase,
  Check,
  GraduationCap,
  Heart,
  Layers,
  Pencil,
  Rocket,
  Sparkles,
  Trash2,
  X,
} from 'lucide-react'
import { useState } from 'react'
import { ACCENT_COLOR_LIST, ACCENT_COLORS } from '../constants/colors'
import { useBodyScrollLock } from '../hooks/useBodyScrollLock'
import type { AccentColor, DayTemplate, TaskItem } from '../types'
import { formatJalaliDisplay } from '../utils/jalali'
import { formatDurationPersian, toPersianDigits } from '../utils/persian'

interface TemplatesModalProps {
  isOpen: boolean
  selectedDate: string
  selectedDayTasks: TaskItem[]
  templates: DayTemplate[]
  initialFocusSave?: boolean
  onClose: () => void
  onSaveCurrentAsTemplate: (input: {
    name: string
    icon: DayTemplate['icon']
    color: AccentColor
  }) => void
  onUpdateTemplate: (id: string, patch: Partial<DayTemplate>) => void
  onDeleteTemplate: (id: string) => void
  onApplyTemplate: (template: DayTemplate, mode: 'append' | 'replace') => void
}

const SPRING = { type: 'spring' as const, stiffness: 320, damping: 28 }

const TEMPLATE_ICONS: { id: DayTemplate['icon']; label: string }[] = [
  { id: 'graduation', label: 'دانشگاهی' },
  { id: 'rocket', label: 'پروژه' },
  { id: 'sparkles', label: 'خلاقانه' },
  { id: 'briefcase', label: 'کاری' },
  { id: 'heart', label: 'سلامت' },
]

function renderTemplateIcon(icon: DayTemplate['icon'], className = 'w-4 h-4') {
  switch (icon) {
    case 'graduation':
      return <GraduationCap className={className} />
    case 'rocket':
      return <Rocket className={className} />
    case 'briefcase':
      return <Briefcase className={className} />
    case 'heart':
      return <Heart className={className} />
    default:
      return <Sparkles className={className} />
  }
}

function TemplatesSheet({
  selectedDate,
  selectedDayTasks,
  templates,
  initialFocusSave,
  onClose,
  onSaveCurrentAsTemplate,
  onUpdateTemplate,
  onDeleteTemplate,
  onApplyTemplate,
}: Omit<TemplatesModalProps, 'isOpen'>) {
  const [showSaveForm, setShowSaveForm] = useState(Boolean(initialFocusSave))
  const [newName, setNewName] = useState('')
  const [newIcon, setNewIcon] = useState<DayTemplate['icon']>('sparkles')
  const [newColor, setNewColor] = useState<AccentColor>('cyan')

  const [pendingApplyId, setPendingApplyId] = useState<string | null>(null)
  const [editingId, setEditingId] = useState<string | null>(null)
  const [editingName, setEditingName] = useState('')

  const handleSaveSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    if (!newName.trim() || selectedDayTasks.length === 0) return
    onSaveCurrentAsTemplate({
      name: newName.trim(),
      icon: newIcon,
      color: newColor,
    })
    setNewName('')
    setShowSaveForm(false)
  }

  const handleRequestApply = (template: DayTemplate) => {
    if (selectedDayTasks.length === 0) {
      onApplyTemplate(template, 'append')
      onClose()
      return
    }
    setPendingApplyId((prev) => (prev === template.id ? null : template.id))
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
          <Layers className="w-4 h-4 text-cyan-300" />
          <div>
            <h2 className="text-base font-bold text-white">الگوهای آماده روزانه</h2>
            <p className="text-[11px] text-white/50">
              اعمال روی {formatJalaliDisplay(selectedDate, { withWeekday: true })}
            </p>
          </div>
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

      {/* Save current day layout as template */}
      <div className="rounded-3xl bg-white/[0.04] border border-white/10 p-3.5 space-y-3">
        <div className="flex items-center justify-between gap-2">
          <div className="text-xs text-white/80 font-semibold">
            ذخیره چیدمان امروز به‌عنوان الگو
          </div>
          <button
            type="button"
            disabled={selectedDayTasks.length === 0}
            onClick={() => setShowSaveForm((s) => !s)}
            className="px-3 py-1.5 rounded-full text-[11px] font-bold bg-blue-500/20 border border-blue-400/40 text-blue-200 hover:bg-blue-500/30 disabled:opacity-40 disabled:cursor-not-allowed transition flex items-center gap-1.5 cursor-pointer"
          >
            <BookmarkPlus className="w-3.5 h-3.5" />
            <span>{showSaveForm ? 'بستن' : 'ساخت الگو'}</span>
          </button>
        </div>

        {selectedDayTasks.length === 0 && (
          <p className="text-[11px] text-white/45">
            برای ساخت الگو از چیدمان این روز، ابتدا حداقل یک تسک در این روز ثبت کنید.
          </p>
        )}

        <AnimatePresence initial={false}>
          {showSaveForm && selectedDayTasks.length > 0 && (
            <motion.form
              onSubmit={handleSaveSubmit}
              initial={{ opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: 'auto' }}
              exit={{ opacity: 0, height: 0 }}
              transition={SPRING}
              className="overflow-hidden space-y-3 pt-1"
            >
              <input
                type="text"
                required
                value={newName}
                onChange={(e) => setNewName(e.target.value)}
                placeholder="نام الگو (مثلاً: روز مطالعه عمیق)"
                className="w-full rounded-2xl bg-black/45 border border-white/15 px-3.5 py-2.5 text-xs text-white placeholder:text-white/35 focus:outline-none focus:border-cyan-400/60"
              />

              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-1.5">
                  {TEMPLATE_ICONS.map((ic) => (
                    <button
                      key={ic.id}
                      type="button"
                      onClick={() => setNewIcon(ic.id)}
                      className={`w-8 h-8 rounded-xl border flex items-center justify-center transition cursor-pointer ${
                        newIcon === ic.id
                          ? 'bg-white/[0.15] border-white/40 text-white'
                          : 'bg-white/[0.04] border-white/10 text-white/55'
                      }`}
                      title={ic.label}
                    >
                      {renderTemplateIcon(ic.id, 'w-3.5 h-3.5')}
                    </button>
                  ))}
                </div>

                <div className="flex items-center gap-1.5">
                  {ACCENT_COLOR_LIST.map((token) => (
                    <button
                      key={token.id}
                      type="button"
                      onClick={() => setNewColor(token.id)}
                      className={`w-5 h-5 rounded-full transition cursor-pointer ${
                        newColor === token.id
                          ? 'ring-2 ring-white scale-110'
                          : 'opacity-55 hover:opacity-90'
                      }`}
                      style={{ backgroundColor: token.hex }}
                      aria-label={token.label}
                    />
                  ))}
                </div>
              </div>

              <button
                type="submit"
                className="w-full py-2.5 rounded-2xl text-xs font-bold text-white bg-cyan-600/40 border border-cyan-400/50 hover:bg-cyan-600/55 active:scale-[0.98] transition cursor-pointer"
              >
                ذخیره {toPersianDigits(selectedDayTasks.length)} تسک در این الگو
              </button>
            </motion.form>
          )}
        </AnimatePresence>
      </div>

      {/* Templates List */}
      {templates.length === 0 ? (
        <div className="rounded-3xl bg-white/[0.04] border border-white/10 p-6 text-center text-xs text-white/45">
          هنوز الگویی ذخیره نشده است.
        </div>
      ) : (
        <div className="space-y-3">
          {templates.map((tpl) => {
            const theme = ACCENT_COLORS[tpl.color]
            const isConfirming = pendingApplyId === tpl.id
            const isEditing = editingId === tpl.id

            return (
              <div
                key={tpl.id}
                className="liquid-glass rounded-[26px] p-4 overflow-hidden space-y-3"
              >
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute -bottom-10 left-1/2 -translate-x-1/2 w-[75%] h-20 rounded-full blur-2xl opacity-30"
                  style={{ background: theme.glowRgba }}
                />

                <div className="relative z-10 flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2.5 min-w-0 flex-1">
                    <div
                      className="w-9 h-9 rounded-2xl flex items-center justify-center border flex-shrink-0"
                      style={{
                        backgroundColor: theme.badgeBg,
                        borderColor: theme.border,
                        color: theme.text,
                      }}
                    >
                      {renderTemplateIcon(tpl.icon)}
                    </div>

                    {isEditing ? (
                      <div className="flex items-center gap-1.5 flex-1">
                        <input
                          type="text"
                          value={editingName}
                          onChange={(e) => setEditingName(e.target.value)}
                          className="flex-1 rounded-xl bg-black/50 border border-white/25 px-2.5 py-1 text-xs text-white focus:outline-none"
                        />
                        <button
                          type="button"
                          onClick={() => {
                            if (editingName.trim()) {
                              onUpdateTemplate(tpl.id, { name: editingName.trim() })
                            }
                            setEditingId(null)
                          }}
                          className="w-7 h-7 rounded-xl bg-emerald-500/25 text-emerald-200 flex items-center justify-center cursor-pointer"
                        >
                          <Check className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    ) : (
                      <div className="min-w-0">
                        <h3 className="text-sm font-bold text-white truncate">{tpl.name}</h3>
                        <p className="text-[11px] text-white/50">
                          {toPersianDigits(tpl.tasks.length)} بلوک زمانی
                        </p>
                      </div>
                    )}
                  </div>

                  {!isEditing && (
                    <div className="flex items-center gap-1 flex-shrink-0">
                      <button
                        type="button"
                        onClick={() => {
                          setEditingId(tpl.id)
                          setEditingName(tpl.name)
                        }}
                        className="w-7 h-7 rounded-full flex items-center justify-center text-white/45 hover:text-white hover:bg-white/10 cursor-pointer"
                        aria-label="ویرایش نام الگو"
                      >
                        <Pencil className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => onDeleteTemplate(tpl.id)}
                        className="w-7 h-7 rounded-full flex items-center justify-center text-white/40 hover:text-rose-400 hover:bg-rose-500/15 cursor-pointer"
                        aria-label="حذف الگو"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  )}
                </div>

                {/* Compact tasks preview */}
                <div className="relative z-10 space-y-1">
                  {tpl.tasks.slice(0, 3).map((item, idx) => (
                    <div
                      key={idx}
                      className="flex items-center justify-between gap-2 text-[11px] text-white/70 bg-white/[0.04] rounded-xl px-2.5 py-1.5"
                    >
                      <span className="truncate">{item.title}</span>
                      <span className="text-white/45 flex-shrink-0 tabular-nums">
                        {toPersianDigits(item.startTime)} •{' '}
                        {formatDurationPersian(item.durationMinutes)}
                      </span>
                    </div>
                  ))}
                  {tpl.tasks.length > 3 && (
                    <p className="text-[10px] text-white/40 px-1">
                      و {toPersianDigits(tpl.tasks.length - 3)} تسک دیگر...
                    </p>
                  )}
                </div>

                {/* Apply CTA or Append/Replace Choice */}
                <div className="relative z-10 pt-1">
                  {isConfirming ? (
                    <div className="rounded-2xl bg-black/50 border border-white/15 p-2.5 space-y-2">
                      <p className="text-[11px] text-white/80 text-center">
                        این روز دارای {toPersianDigits(selectedDayTasks.length)} تسک است. چطور اعمال
                        شود؟
                      </p>
                      <div className="grid grid-cols-2 gap-2">
                        <button
                          type="button"
                          onClick={() => {
                            onApplyTemplate(tpl, 'append')
                            onClose()
                          }}
                          className="py-2 rounded-xl bg-cyan-500/25 border border-cyan-400/50 text-[11px] font-bold text-cyan-100 hover:bg-cyan-500/35 active:scale-95 transition cursor-pointer"
                        >
                          افزودن به برنامه فعلی
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            onApplyTemplate(tpl, 'replace')
                            onClose()
                          }}
                          className="py-2 rounded-xl bg-rose-500/25 border border-rose-400/50 text-[11px] font-bold text-rose-100 hover:bg-rose-500/35 active:scale-95 transition cursor-pointer"
                        >
                          جایگزینی کل روز
                        </button>
                      </div>
                    </div>
                  ) : (
                    <button
                      type="button"
                      onClick={() => handleRequestApply(tpl)}
                      className="w-full py-2.5 rounded-2xl text-xs font-bold text-white transition active:scale-[0.98] cursor-pointer"
                      style={{
                        backgroundColor: theme.softBg,
                        border: `1px solid ${theme.border}`,
                      }}
                    >
                      اعمال الگو روی {formatJalaliDisplay(selectedDate)}
                    </button>
                  )}
                </div>
              </div>
            )
          })}
        </div>
      )}
    </motion.div>
  )
}

export function TemplatesModal(props: TemplatesModalProps) {
  useBodyScrollLock(props.isOpen)

  return (
    <AnimatePresence>
      {props.isOpen && (
        <div className="fixed inset-0 z-50 flex items-end justify-center sm:items-center">
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={props.onClose}
            className="absolute inset-0 bg-black/75 backdrop-blur-md touch-none"
          />

          <TemplatesSheet
            key={`${props.selectedDate}-${props.initialFocusSave ? 'save' : 'list'}`}
            selectedDate={props.selectedDate}
            selectedDayTasks={props.selectedDayTasks}
            templates={props.templates}
            initialFocusSave={props.initialFocusSave}
            onClose={props.onClose}
            onSaveCurrentAsTemplate={props.onSaveCurrentAsTemplate}
            onUpdateTemplate={props.onUpdateTemplate}
            onDeleteTemplate={props.onDeleteTemplate}
            onApplyTemplate={props.onApplyTemplate}
          />
        </div>
      )}
    </AnimatePresence>
  )
}
