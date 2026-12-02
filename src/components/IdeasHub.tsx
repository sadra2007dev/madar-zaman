import { AnimatePresence, motion } from 'framer-motion'
import {
  Archive,
  ArrowUpRight,
  CalendarPlus,
  Check,
  ChevronDown,
  Lightbulb,
  Pencil,
  Plus,
  Rocket,
  Search,
  Sparkles,
  Trash2,
  X,
} from 'lucide-react'
import { useMemo, useState } from 'react'
import { ACCENT_COLOR_LIST, ACCENT_COLORS } from '../constants/colors'
import { useBodyScrollLock } from '../hooks/useBodyScrollLock'
import type { AccentColor, IdeaItem, IdeasSubTab } from '../types'
import { toPersianDigits } from '../utils/persian'

interface IdeasHubProps {
  ideas: IdeaItem[]
  subTab: IdeasSubTab
  onSubTabChange: (tab: IdeasSubTab) => void
  onAddIdea: (input: {
    title: string
    description?: string
    status: 'active' | 'parked'
    color: AccentColor
  }) => void
  onUpdateIdea: (id: string, patch: Partial<IdeaItem>) => void
  onDeleteIdea: (id: string) => void
  onConvertIdeaToTask: (idea: IdeaItem) => void
}

const SPRING = { type: 'spring' as const, stiffness: 320, damping: 28 }

export function IdeasHub({
  ideas,
  subTab,
  onSubTabChange,
  onAddIdea,
  onUpdateIdea,
  onDeleteIdea,
  onConvertIdeaToTask,
}: IdeasHubProps) {
  const [quickInput, setQuickInput] = useState('')
  const [quickColor, setQuickColor] = useState<AccentColor>('cyan')
  const [searchQuery, setSearchQuery] = useState('')
  const [expandedActiveId, setExpandedActiveId] = useState<string | null>(null)
  const [newSubtaskByIdea, setNewSubtaskByIdea] = useState<Record<string, string>>({})
  const [editingIdea, setEditingIdea] = useState<IdeaItem | null>(null)
  const [editTitle, setEditTitle] = useState('')
  const [editDesc, setEditDesc] = useState('')
  const [editNotes, setEditNotes] = useState('')
  useBodyScrollLock(Boolean(editingIdea))

  const activeIdeas = useMemo(() => ideas.filter((i) => i.status === 'active'), [ideas])

  const parkedIdeas = useMemo(() => {
    const base = ideas.filter((i) => i.status === 'parked')
    const q = searchQuery.trim()
    if (!q) return base
    return base.filter(
      (i) => i.title.includes(q) || i.description.includes(q) || i.notes.includes(q),
    )
  }, [ideas, searchQuery])

  const handleQuickCapture = (e: React.FormEvent) => {
    e.preventDefault()
    if (!quickInput.trim()) return
    onAddIdea({
      title: quickInput.trim(),
      status: 'parked',
      color: quickColor,
    })
    setQuickInput('')
  }

  const handleToggleSubtask = (idea: IdeaItem, subtaskId: string) => {
    const nextSubs = idea.subtasks.map((s) => (s.id === subtaskId ? { ...s, done: !s.done } : s))
    const doneCount = nextSubs.filter((s) => s.done).length
    const autoProgress =
      nextSubs.length > 0 ? Math.round((doneCount / nextSubs.length) * 100) : idea.progress
    onUpdateIdea(idea.id, {
      subtasks: nextSubs,
      progress: autoProgress,
    })
  }

  const handleAddSubtask = (idea: IdeaItem) => {
    const text = (newSubtaskByIdea[idea.id] ?? '').trim()
    if (!text) return
    const nextSubs = [
      ...idea.subtasks,
      { id: crypto.randomUUID(), title: text, done: false },
    ]
    const doneCount = nextSubs.filter((s) => s.done).length
    onUpdateIdea(idea.id, {
      subtasks: nextSubs,
      progress: Math.round((doneCount / nextSubs.length) * 100),
    })
    setNewSubtaskByIdea((prev) => ({ ...prev, [idea.id]: '' }))
  }

  const openEditModal = (idea: IdeaItem) => {
    setEditingIdea(idea)
    setEditTitle(idea.title)
    setEditDesc(idea.description)
    setEditNotes(idea.notes)
  }

  const saveEditModal = (e: React.FormEvent) => {
    e.preventDefault()
    if (!editingIdea || !editTitle.trim()) return
    onUpdateIdea(editingIdea.id, {
      title: editTitle.trim(),
      description: editDesc.trim(),
      notes: editNotes.trim(),
    })
    setEditingIdea(null)
  }

  return (
    <div className="space-y-4">
      {/* Segmented Liquid Glass Toggle */}
      <div className="liquid-glass rounded-full p-1.5 grid grid-cols-2 gap-1">
        <button
          type="button"
          onClick={() => onSubTabChange('active')}
          className="relative py-2.5 rounded-full text-xs font-bold transition cursor-pointer flex items-center justify-center gap-1.5"
        >
          {subTab === 'active' && (
            <motion.div
              layoutId="ideasSubTabPill"
              transition={SPRING}
              className="absolute inset-0 rounded-full bg-white/[0.14] border border-white/25 shadow-[0_0_20px_rgba(37,99,235,0.3)]"
            />
          )}
          <Rocket
            className={`relative z-10 w-3.5 h-3.5 ${
              subTab === 'active' ? 'text-cyan-300' : 'text-white/50'
            }`}
          />
          <span className={`relative z-10 ${subTab === 'active' ? 'text-white' : 'text-white/55'}`}>
            در حال انجام ({toPersianDigits(activeIdeas.length)})
          </span>
        </button>

        <button
          type="button"
          onClick={() => onSubTabChange('parked')}
          className="relative py-2.5 rounded-full text-xs font-bold transition cursor-pointer flex items-center justify-center gap-1.5"
        >
          {subTab === 'parked' && (
            <motion.div
              layoutId="ideasSubTabPill"
              transition={SPRING}
              className="absolute inset-0 rounded-full bg-white/[0.14] border border-white/25 shadow-[0_0_20px_rgba(236,72,153,0.3)]"
            />
          )}
          <Archive
            className={`relative z-10 w-3.5 h-3.5 ${
              subTab === 'parked' ? 'text-pink-300' : 'text-white/50'
            }`}
          />
          <span className={`relative z-10 ${subTab === 'parked' ? 'text-white' : 'text-white/55'}`}>
            پارکینگ ایده‌ها ({toPersianDigits(ideas.filter((i) => i.status === 'parked').length)})
          </span>
        </button>
      </div>

      {/* Sub-Tab Views */}
      <AnimatePresence mode="wait">
        {subTab === 'active' ? (
          <motion.div
            key="active-ideas"
            initial={{ opacity: 0, x: -16 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: 16 }}
            transition={SPRING}
            className="space-y-4"
          >
            {activeIdeas.length === 0 ? (
              <div className="liquid-glass rounded-[30px] p-8 text-center">
                <Sparkles className="w-8 h-8 text-cyan-300/70 mx-auto mb-3" />
                <p className="text-sm font-semibold text-white/80">
                  فعلاً ایده فعالی در حال اجرا نیست
                </p>
                <p className="text-xs text-white/45 mt-1">
                  می‌توانید از پارکینگ ایده‌ها یک مورد را به اینجا منتقل کنید یا ایده جدیدی بسازید.
                </p>
              </div>
            ) : (
              <>
                {/* Horizontal Swipeable Vivid Carousel */}
                <div className="flex items-center justify-between px-1">
                  <span className="text-xs font-semibold text-white/70">
                    کارت‌های فعال (برای جزئیات لمس کنید)
                  </span>
                  <span className="text-[11px] text-white/40">ورق بزنید ←</span>
                </div>

                <div
                  className="flex gap-3.5 overflow-x-auto snap-x snap-mandatory no-scrollbar pb-2 -mx-1 px-1"
                  style={{ touchAction: 'pan-x pan-y', WebkitOverflowScrolling: 'touch' }}
                >
                  {activeIdeas.map((idea) => {
                    const theme = ACCENT_COLORS[idea.color]
                    const isExpanded = expandedActiveId === idea.id

                    return (
                      <motion.div
                        key={idea.id}
                        layout
                        transition={SPRING}
                        className="snap-center flex-shrink-0 w-[88%] liquid-glass rounded-[30px] p-5 overflow-hidden flex flex-col justify-between"
                      >
                        {/* Bottom Ambient Mesh Glow */}
                        <div
                          className="pointer-events-none absolute -bottom-14 left-1/2 -translate-x-1/2 w-[90%] h-32 rounded-full blur-3xl opacity-55"
                          style={{ background: theme.glowRgba }}
                        />

                        <div className="relative z-10">
                          {/* Top Row */}
                          <div className="flex items-center justify-between gap-2 mb-3">
                            <span
                              className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[10px] font-semibold border"
                              style={{
                                backgroundColor: theme.badgeBg,
                                borderColor: theme.border,
                                color: theme.text,
                              }}
                            >
                              <span
                                className="w-1.5 h-1.5 rounded-full"
                                style={{ backgroundColor: theme.hex }}
                              />
                              در حال اجرا
                            </span>

                            <div className="flex items-center gap-1">
                              <button
                                type="button"
                                onClick={() => openEditModal(idea)}
                                className="w-7 h-7 rounded-full bg-white/[0.06] flex items-center justify-center text-white/60 hover:text-white cursor-pointer"
                                aria-label="ویرایش ایده"
                              >
                                <Pencil className="w-3.5 h-3.5" />
                              </button>
                              <button
                                type="button"
                                onClick={() =>
                                  setExpandedActiveId((prev) =>
                                    prev === idea.id ? null : idea.id,
                                  )
                                }
                                className="w-7 h-7 rounded-full bg-white/[0.08] flex items-center justify-center text-white/80 hover:bg-white/15 cursor-pointer"
                                aria-label="باز کردن جزئیات"
                              >
                                <motion.span
                                  animate={{ rotate: isExpanded ? 180 : 0 }}
                                  transition={SPRING}
                                >
                                  <ChevronDown className="w-4 h-4" />
                                </motion.span>
                              </button>
                            </div>
                          </div>

                          {/* Title & Description */}
                          <div
                            onClick={() =>
                              setExpandedActiveId((prev) => (prev === idea.id ? null : idea.id))
                            }
                            className="cursor-pointer"
                          >
                            <h3 className="text-base font-bold text-white leading-snug">
                              {idea.title}
                            </h3>
                            {idea.description && (
                              <p className="text-xs text-white/65 leading-relaxed mt-1.5">
                                {idea.description}
                              </p>
                            )}
                          </div>

                          {/* Progress Bar + Slider */}
                          <div className="mt-4">
                            <div className="flex items-center justify-between text-[11px] mb-1.5">
                              <span className="text-white/60">پیشرفت پروژه</span>
                              <span className="font-bold text-white">
                                {toPersianDigits(idea.progress)}٪
                              </span>
                            </div>
                            <input
                              type="range"
                              min={0}
                              max={100}
                              step={5}
                              value={idea.progress}
                              onChange={(e) =>
                                onUpdateIdea(idea.id, { progress: Number(e.target.value) })
                              }
                              className="glass-range w-full"
                              style={{
                                background: `linear-gradient(to left, ${theme.hex} ${idea.progress}%, rgba(255,255,255,0.12) ${idea.progress}%)`,
                              }}
                              aria-label="درصد پیشرفت ایده"
                            />
                          </div>

                          {/* Expandable Checklist, Notes & Color Selector */}
                          <AnimatePresence initial={false}>
                            {isExpanded && (
                              <motion.div
                                initial={{ opacity: 0, height: 0 }}
                                animate={{ opacity: 1, height: 'auto' }}
                                exit={{ opacity: 0, height: 0 }}
                                transition={SPRING}
                                className="overflow-hidden"
                              >
                                <div className="mt-4 pt-4 border-t border-white/10 space-y-3.5">
                                  {/* Subtasks */}
                                  <div>
                                    <span className="text-[11px] font-semibold text-white/70 block mb-2">
                                      چک‌لیست مراحل
                                    </span>
                                    <div className="space-y-1.5">
                                      {idea.subtasks.map((sub) => (
                                        <div
                                          key={sub.id}
                                          className="flex items-center justify-between gap-2 rounded-xl bg-white/[0.05] px-2.5 py-2"
                                        >
                                          <button
                                            type="button"
                                            onClick={() => handleToggleSubtask(idea, sub.id)}
                                            className="flex items-center gap-2 text-right flex-1 min-w-0 cursor-pointer"
                                          >
                                            <span
                                              className="w-4 h-4 rounded-full flex items-center justify-center border flex-shrink-0"
                                              style={{
                                                backgroundColor: sub.done
                                                  ? theme.hex
                                                  : 'transparent',
                                                borderColor: sub.done
                                                  ? theme.hex
                                                  : 'rgba(255,255,255,0.35)',
                                              }}
                                            >
                                              {sub.done && (
                                                <Check className="w-2.5 h-2.5 text-white stroke-[3]" />
                                              )}
                                            </span>
                                            <span
                                              className={`text-xs truncate ${
                                                sub.done
                                                  ? 'line-through text-white/40'
                                                  : 'text-white/85'
                                              }`}
                                            >
                                              {sub.title}
                                            </span>
                                          </button>
                                          <button
                                            type="button"
                                            onClick={() =>
                                              onUpdateIdea(idea.id, {
                                                subtasks: idea.subtasks.filter(
                                                  (x) => x.id !== sub.id,
                                                ),
                                              })
                                            }
                                            className="text-white/35 hover:text-rose-400 cursor-pointer"
                                            aria-label="حذف زیرکار"
                                          >
                                            <X className="w-3.5 h-3.5" />
                                          </button>
                                        </div>
                                      ))}
                                    </div>

                                    {/* Add subtask inline */}
                                    <div className="flex items-center gap-1.5 mt-2">
                                      <input
                                        type="text"
                                        value={newSubtaskByIdea[idea.id] ?? ''}
                                        onChange={(e) =>
                                          setNewSubtaskByIdea((prev) => ({
                                            ...prev,
                                            [idea.id]: e.target.value,
                                          }))
                                        }
                                        onKeyDown={(e) => {
                                          if (e.key === 'Enter') {
                                            e.preventDefault()
                                            handleAddSubtask(idea)
                                          }
                                        }}
                                        placeholder="گام بعدی را بنویسید..."
                                        className="flex-1 rounded-xl bg-black/45 border border-white/12 px-3 py-1.5 text-xs text-white placeholder:text-white/35 focus:outline-none focus:border-white/30"
                                      />
                                      <button
                                        type="button"
                                        onClick={() => handleAddSubtask(idea)}
                                        className="w-8 h-8 rounded-xl bg-white/10 hover:bg-white/18 flex items-center justify-center text-white cursor-pointer"
                                        aria-label="افزودن مرحله"
                                      >
                                        <Plus className="w-4 h-4" />
                                      </button>
                                    </div>
                                  </div>

                                  {/* Notes */}
                                  <div>
                                    <span className="text-[11px] font-semibold text-white/70 block mb-1.5">
                                      یادداشت‌ها
                                    </span>
                                    <textarea
                                      rows={2}
                                      value={idea.notes}
                                      onChange={(e) =>
                                        onUpdateIdea(idea.id, { notes: e.target.value })
                                      }
                                      placeholder="یادداشت یا جزئیات اجرایی..."
                                      className="w-full rounded-2xl bg-black/45 border border-white/12 px-3 py-2 text-xs text-white/85 placeholder:text-white/35 focus:outline-none focus:border-white/30 resize-none"
                                    />
                                  </div>

                                  {/* Color Theme Selector */}
                                  <div className="flex items-center justify-between">
                                    <span className="text-[11px] text-white/60">تم رنگی کارت</span>
                                    <div className="flex items-center gap-2">
                                      {ACCENT_COLOR_LIST.map((token) => (
                                        <button
                                          key={token.id}
                                          type="button"
                                          onClick={() => onUpdateIdea(idea.id, { color: token.id })}
                                          className={`w-5 h-5 rounded-full transition cursor-pointer ${
                                            idea.color === token.id
                                              ? 'ring-2 ring-white scale-110'
                                              : 'opacity-60 hover:opacity-100'
                                          }`}
                                          style={{ backgroundColor: token.hex }}
                                          aria-label={token.label}
                                        />
                                      ))}
                                    </div>
                                  </div>

                                  {/* Secondary Actions */}
                                  <div className="flex items-center justify-between pt-1">
                                    <button
                                      type="button"
                                      onClick={() => onUpdateIdea(idea.id, { status: 'parked' })}
                                      className="text-[11px] text-white/55 hover:text-white transition cursor-pointer"
                                    >
                                      بازگرداندن به پارکینگ
                                    </button>
                                    <button
                                      type="button"
                                      onClick={() => onDeleteIdea(idea.id)}
                                      className="text-[11px] text-rose-400/80 hover:text-rose-300 transition cursor-pointer"
                                    >
                                      حذف ایده
                                    </button>
                                  </div>
                                </div>
                              </motion.div>
                            )}
                          </AnimatePresence>
                        </div>

                        {/* Convert to Today's Task CTA */}
                        <div className="relative z-10 mt-4 pt-3 border-t border-white/10">
                          <button
                            type="button"
                            onClick={() => onConvertIdeaToTask(idea)}
                            className="w-full py-2.5 rounded-2xl text-xs font-bold text-white flex items-center justify-center gap-2 transition active:scale-95 cursor-pointer"
                            style={{
                              backgroundColor: theme.softBg,
                              border: `1px solid ${theme.border}`,
                              boxShadow: `0 6px 20px -6px ${theme.glowRgba}`,
                            }}
                          >
                            <CalendarPlus className="w-4 h-4" />
                            <span>تبدیل به تسک امروز</span>
                          </button>
                        </div>
                      </motion.div>
                    )
                  })}
                </div>
              </>
            )}
          </motion.div>
        ) : (
          <motion.div
            key="parked-ideas"
            initial={{ opacity: 0, x: 16 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: -16 }}
            transition={SPRING}
            className="space-y-3.5"
          >
            {/* Frictionless 1-tap Capture Box */}
            <form
              onSubmit={handleQuickCapture}
              className="liquid-glass rounded-[28px] p-3.5 space-y-2.5"
            >
              <div className="flex items-center gap-2">
                <div className="w-9 h-9 rounded-2xl bg-pink-500/15 border border-pink-400/30 flex items-center justify-center text-pink-300 flex-shrink-0">
                  <Lightbulb className="w-4 h-4" />
                </div>
                <input
                  type="text"
                  value={quickInput}
                  onChange={(e) => setQuickInput(e.target.value)}
                  placeholder="یه ایده جدید بنداز اینجا..."
                  className="flex-1 bg-transparent text-sm text-white placeholder:text-white/40 focus:outline-none"
                />
                <button
                  type="submit"
                  className="px-3.5 py-2 rounded-2xl text-xs font-bold text-white bg-white/15 border border-white/25 hover:bg-white/20 active:scale-95 transition cursor-pointer flex-shrink-0"
                >
                  ثبت
                </button>
              </div>

              <div className="flex items-center justify-between px-1">
                <span className="text-[10px] text-white/40">ثبت فوری در یک لمس</span>
                <div className="flex items-center gap-1.5">
                  {ACCENT_COLOR_LIST.map((token) => (
                    <button
                      key={token.id}
                      type="button"
                      onClick={() => setQuickColor(token.id)}
                      className={`w-3.5 h-3.5 rounded-full transition cursor-pointer ${
                        quickColor === token.id
                          ? 'ring-2 ring-white scale-110'
                          : 'opacity-45 hover:opacity-85'
                      }`}
                      style={{ backgroundColor: token.hex }}
                      aria-label={token.label}
                    />
                  ))}
                </div>
              </div>
            </form>

            {/* Search Input */}
            <div className="relative">
              <Search className="w-4 h-4 text-white/40 absolute right-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="جستجو در پارکینگ ایده‌ها..."
                className="w-full rounded-2xl bg-white/[0.05] border border-white/10 pr-10 pl-4 py-2.5 text-xs text-white placeholder:text-white/35 focus:outline-none focus:border-white/25"
              />
            </div>

            {/* Parked Ideas List */}
            {parkedIdeas.length === 0 ? (
              <div className="liquid-glass rounded-[28px] p-7 text-center text-xs text-white/45">
                {searchQuery ? 'ایده‌ای با این عبارت پیدا نشد.' : 'پارکینگ ایده‌ها فعلاً خالی است.'}
              </div>
            ) : (
              <div className="space-y-2.5">
                <AnimatePresence>
                  {parkedIdeas.map((idea) => {
                    const theme = ACCENT_COLORS[idea.color]
                    return (
                      <motion.div
                        key={idea.id}
                        layout
                        initial={{ opacity: 0, y: 12 }}
                        animate={{ opacity: 1, y: 0 }}
                        exit={{ opacity: 0, scale: 0.94 }}
                        transition={SPRING}
                        className="liquid-glass rounded-[26px] p-4 overflow-hidden touch-pan-y"
                      >
                        <div
                          className="pointer-events-none absolute -bottom-10 left-1/2 -translate-x-1/2 w-[70%] h-20 rounded-full blur-2xl opacity-30"
                          style={{ background: theme.glowRgba }}
                        />

                        <div className="relative z-10">
                          <div className="flex items-start justify-between gap-2">
                            <div className="flex items-start gap-2.5 min-w-0">
                              <span
                                className="w-2.5 h-2.5 rounded-full mt-1.5 flex-shrink-0"
                                style={{
                                  backgroundColor: theme.hex,
                                  boxShadow: `0 0 10px ${theme.hex}`,
                                }}
                              />
                              <div className="min-w-0">
                                <h4 className="text-sm font-bold text-white leading-snug">
                                  {idea.title}
                                </h4>
                                {idea.description && (
                                  <p className="text-xs text-white/55 mt-1 leading-relaxed">
                                    {idea.description}
                                  </p>
                                )}
                              </div>
                            </div>

                            <div className="flex items-center gap-1 flex-shrink-0">
                              <button
                                type="button"
                                onClick={() => openEditModal(idea)}
                                className="w-7 h-7 rounded-full flex items-center justify-center text-white/45 hover:text-white hover:bg-white/10 cursor-pointer"
                                aria-label="ویرایش ایده"
                              >
                                <Pencil className="w-3.5 h-3.5" />
                              </button>
                              <button
                                type="button"
                                onClick={() => onDeleteIdea(idea.id)}
                                className="w-7 h-7 rounded-full flex items-center justify-center text-white/40 hover:text-rose-400 hover:bg-rose-500/15 cursor-pointer"
                                aria-label="حذف ایده"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            </div>
                          </div>

                          {/* Quick Actions */}
                          <div className="flex items-center gap-2 mt-3 pt-2.5 border-t border-white/[0.08]">
                            <button
                              type="button"
                              onClick={() => onUpdateIdea(idea.id, { status: 'active' })}
                              className="flex-1 py-1.5 px-2.5 rounded-xl text-[11px] font-semibold bg-white/[0.07] border border-white/15 text-white/85 hover:bg-white/14 active:scale-95 transition flex items-center justify-center gap-1 cursor-pointer"
                            >
                              <ArrowUpRight className="w-3.5 h-3.5 text-cyan-300" />
                              <span>انتقال به در حال انجام</span>
                            </button>
                            <button
                              type="button"
                              onClick={() => onConvertIdeaToTask(idea)}
                              className="flex-1 py-1.5 px-2.5 rounded-xl text-[11px] font-semibold border text-white active:scale-95 transition flex items-center justify-center gap-1 cursor-pointer"
                              style={{
                                backgroundColor: theme.softBg,
                                borderColor: theme.border,
                              }}
                            >
                              <CalendarPlus className="w-3.5 h-3.5" />
                              <span>تبدیل به تسک</span>
                            </button>
                          </div>
                        </div>
                      </motion.div>
                    )
                  })}
                </AnimatePresence>
              </div>
            )}
          </motion.div>
        )}
      </AnimatePresence>

      {/* Edit Idea Modal */}
      <AnimatePresence>
        {editingIdea && (
          <div className="fixed inset-0 z-50 flex items-end justify-center sm:items-center">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setEditingIdea(null)}
              className="absolute inset-0 bg-black/75 backdrop-blur-md touch-none"
            />
            <motion.form
              onSubmit={saveEditModal}
              initial={{ y: '100%', opacity: 0.4 }}
              animate={{ y: 0, opacity: 1 }}
              exit={{ y: '100%', opacity: 0 }}
              transition={SPRING}
              className="relative z-10 w-full max-w-md liquid-glass-strong rounded-t-[34px] sm:rounded-[34px] p-5 pb-safe space-y-4 max-h-[90dvh] overflow-y-auto modal-scroll no-scrollbar"
            >
              <div className="flex items-center justify-between">
                <h3 className="text-base font-bold text-white">ویرایش ایده</h3>
                <button
                  type="button"
                  onClick={() => setEditingIdea(null)}
                  className="w-8 h-8 rounded-full bg-white/10 flex items-center justify-center text-white/75 cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <div>
                <label className="block text-xs text-white/60 mb-1">عنوان</label>
                <input
                  type="text"
                  required
                  value={editTitle}
                  onChange={(e) => setEditTitle(e.target.value)}
                  className="w-full rounded-2xl bg-white/[0.06] border border-white/15 px-3.5 py-2.5 text-sm text-white focus:outline-none focus:border-cyan-400/60"
                />
              </div>

              <div>
                <label className="block text-xs text-white/60 mb-1">توضیح کوتاه</label>
                <input
                  type="text"
                  value={editDesc}
                  onChange={(e) => setEditDesc(e.target.value)}
                  placeholder="خلاصه‌ای از هدف این ایده..."
                  className="w-full rounded-2xl bg-white/[0.06] border border-white/15 px-3.5 py-2.5 text-xs text-white focus:outline-none focus:border-cyan-400/60"
                />
              </div>

              <div>
                <label className="block text-xs text-white/60 mb-1">یادداشت‌ها</label>
                <textarea
                  rows={3}
                  value={editNotes}
                  onChange={(e) => setEditNotes(e.target.value)}
                  placeholder="جزئیات، لینک‌ها یا نکات کلیدی..."
                  className="w-full rounded-2xl bg-white/[0.06] border border-white/15 px-3.5 py-2.5 text-xs text-white focus:outline-none focus:border-cyan-400/60 resize-none"
                />
              </div>

              <button
                type="submit"
                className="w-full py-3 rounded-2xl bg-blue-600 text-sm font-bold text-white shadow-[0_8px_24px_rgba(37,99,235,0.45)] active:scale-[0.98] transition cursor-pointer"
              >
                ذخیره تغییرات
              </button>
            </motion.form>
          </div>
        )}
      </AnimatePresence>
    </div>
  )
}
