import { AnimatePresence, motion } from 'framer-motion'
import { Lightbulb, Rocket, X } from 'lucide-react'
import { useState } from 'react'
import { ACCENT_COLOR_LIST, ACCENT_COLORS } from '../constants/colors'
import { useBodyScrollLock } from '../hooks/useBodyScrollLock'
import type { AccentColor, IdeaStatus } from '../types'

interface QuickIdeaModalProps {
  isOpen: boolean
  defaultStatus: IdeaStatus
  onClose: () => void
  onSave: (input: {
    title: string
    description: string
    status: IdeaStatus
    color: AccentColor
  }) => void
}

const SPRING = { type: 'spring' as const, stiffness: 320, damping: 28 }

function QuickIdeaSheet({
  defaultStatus,
  onClose,
  onSave,
}: {
  defaultStatus: IdeaStatus
  onClose: () => void
  onSave: QuickIdeaModalProps['onSave']
}) {
  const [title, setTitle] = useState('')
  const [description, setDescription] = useState('')
  const [status, setStatus] = useState<IdeaStatus>(defaultStatus)
  const [color, setColor] = useState<AccentColor>(defaultStatus === 'active' ? 'blue' : 'magenta')

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    if (!title.trim()) return
    onSave({
      title: title.trim(),
      description: description.trim(),
      status,
      color,
    })
    onClose()
  }

  return (
    <motion.form
      onSubmit={handleSubmit}
      initial={{ y: '100%', opacity: 0.4 }}
      animate={{ y: 0, opacity: 1 }}
      exit={{ y: '100%', opacity: 0 }}
      transition={SPRING}
      className="relative z-10 w-full max-w-md liquid-glass-strong rounded-t-[34px] sm:rounded-[34px] p-5 pb-safe space-y-4 max-h-[90dvh] overflow-y-auto modal-scroll no-scrollbar"
    >
      <div className="w-10 h-1 rounded-full bg-white/20 mx-auto sm:hidden" />

      <div className="flex items-center justify-between">
        <h2 className="text-base font-bold text-white">ثبت ایده جدید</h2>
        <button
          type="button"
          onClick={onClose}
          className="w-8 h-8 rounded-full bg-white/[0.08] border border-white/15 flex items-center justify-center text-white/75 cursor-pointer"
          aria-label="بستن"
        >
          <X className="w-4 h-4" />
        </button>
      </div>

      <div className="grid grid-cols-2 gap-2">
        <button
          type="button"
          onClick={() => setStatus('active')}
          className={`py-2.5 rounded-2xl text-xs font-bold border flex items-center justify-center gap-1.5 transition cursor-pointer ${
            status === 'active'
              ? 'bg-blue-500/25 border-blue-400/50 text-blue-200'
              : 'bg-white/[0.05] border-white/10 text-white/60'
          }`}
        >
          <Rocket className="w-3.5 h-3.5" />
          <span>در حال انجام</span>
        </button>
        <button
          type="button"
          onClick={() => setStatus('parked')}
          className={`py-2.5 rounded-2xl text-xs font-bold border flex items-center justify-center gap-1.5 transition cursor-pointer ${
            status === 'parked'
              ? 'bg-pink-500/25 border-pink-400/50 text-pink-200'
              : 'bg-white/[0.05] border-white/10 text-white/60'
          }`}
        >
          <Lightbulb className="w-3.5 h-3.5" />
          <span>پارکینگ ایده</span>
        </button>
      </div>

      <div>
        <label className="block text-xs text-white/65 mb-1">عنوان ایده</label>
        <input
          type="text"
          required
          autoFocus
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          placeholder="جرقه ذهنی جدید..."
          className="w-full rounded-2xl bg-white/[0.06] border border-white/15 px-4 py-3 text-sm text-white placeholder:text-white/35 focus:outline-none focus:border-pink-400/60"
        />
      </div>

      <div>
        <label className="block text-xs text-white/65 mb-1">توضیح کوتاه (اختیاری)</label>
        <input
          type="text"
          value={description}
          onChange={(e) => setDescription(e.target.value)}
          placeholder="چرا این ایده مهم است؟"
          className="w-full rounded-2xl bg-white/[0.06] border border-white/15 px-4 py-2.5 text-xs text-white placeholder:text-white/35 focus:outline-none focus:border-pink-400/60"
        />
      </div>

      <div className="flex items-center justify-between">
        <span className="text-xs text-white/65">رنگ کارت</span>
        <div className="flex items-center gap-2.5">
          {ACCENT_COLOR_LIST.map((token) => (
            <button
              key={token.id}
              type="button"
              onClick={() => setColor(token.id)}
              className={`w-6 h-6 rounded-full transition cursor-pointer ${
                color === token.id ? 'ring-2 ring-white scale-110' : 'opacity-55 hover:opacity-90'
              }`}
              style={{ backgroundColor: token.hex }}
              aria-label={token.label}
            />
          ))}
        </div>
      </div>

      <button
        type="submit"
        className="w-full py-3.5 rounded-2xl text-sm font-bold text-white transition active:scale-[0.98] cursor-pointer"
        style={{
          background: `linear-gradient(135deg, ${ACCENT_COLORS[color].hex}, rgba(255,255,255,0.22))`,
          boxShadow: `0 10px 28px -6px ${ACCENT_COLORS[color].glowRgba}`,
        }}
      >
        ذخیره ایده
      </button>
    </motion.form>
  )
}

export function QuickIdeaModal({
  isOpen,
  defaultStatus,
  onClose,
  onSave,
}: QuickIdeaModalProps) {
  useBodyScrollLock(isOpen)

  return (
    <AnimatePresence>
      {isOpen && (
        <div className="fixed inset-0 z-50 flex items-end justify-center sm:items-center">
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
            className="absolute inset-0 bg-black/75 backdrop-blur-md touch-none"
          />

          <QuickIdeaSheet
            key={defaultStatus}
            defaultStatus={defaultStatus}
            onClose={onClose}
            onSave={onSave}
          />
        </div>
      )}
    </AnimatePresence>
  )
}
