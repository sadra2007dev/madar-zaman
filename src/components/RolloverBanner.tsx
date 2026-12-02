import { motion } from 'framer-motion'
import { ArrowDownToLine, EyeOff, History, ListChecks } from 'lucide-react'
import { toPersianDigits } from '../utils/persian'

interface RolloverBannerProps {
  count: number
  onMoveAllToToday: () => void
  onOpenReview: () => void
  onDismiss: () => void
}

const SPRING = { type: 'spring' as const, stiffness: 320, damping: 28 }

export function RolloverBanner({
  count,
  onMoveAllToToday,
  onOpenReview,
  onDismiss,
}: RolloverBannerProps) {
  return (
    <motion.section
      initial={{ opacity: 0, y: -10, scale: 0.97 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      exit={{ opacity: 0, y: -10, height: 0, marginTop: 0 }}
      transition={SPRING}
      className="liquid-glass rounded-[28px] p-4 overflow-hidden border-amber-400/25 touch-pan-y"
    >
      {/* Ambient amber bottom glow */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -bottom-10 left-1/2 -translate-x-1/2 w-[78%] h-20 rounded-full blur-2xl opacity-35"
        style={{ background: 'rgba(245, 158, 11, 0.55)' }}
      />

      <div className="relative z-10 space-y-3">
        <div className="flex items-start justify-between gap-2">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-2xl bg-amber-500/18 border border-amber-400/35 flex items-center justify-center text-amber-300 flex-shrink-0">
              <History className="w-4 h-4" />
            </div>
            <div>
              <p className="text-xs font-bold text-amber-100 leading-snug">
                {toPersianDigits(count)} تسک انجام‌نشده از روزهای قبل باقی مانده
              </p>
              <p className="text-[11px] text-white/55 mt-0.5">
                می‌خواهید به برنامه امروز منتقل یا بررسی شوند؟
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onDismiss}
            className="text-[10px] font-medium text-white/50 hover:text-white/85 px-2 py-1 rounded-full hover:bg-white/[0.06] transition cursor-pointer flex items-center gap-1 flex-shrink-0"
            title="نادیده گرفتن"
          >
            <EyeOff className="w-3 h-3" />
            <span>نادیده گرفتن</span>
          </button>
        </div>

        <div className="grid grid-cols-2 gap-2">
          <button
            type="button"
            onClick={onMoveAllToToday}
            className="py-2 px-3 rounded-2xl text-xs font-bold bg-amber-500/22 border border-amber-400/45 text-amber-100 hover:bg-amber-500/32 active:scale-95 transition flex items-center justify-center gap-1.5 cursor-pointer"
          >
            <ArrowDownToLine className="w-3.5 h-3.5" />
            <span>انتقال به امروز</span>
          </button>

          <button
            type="button"
            onClick={onOpenReview}
            className="py-2 px-3 rounded-2xl text-xs font-semibold bg-white/[0.07] border border-white/15 text-white/90 hover:bg-white/14 active:scale-95 transition flex items-center justify-center gap-1.5 cursor-pointer"
          >
            <ListChecks className="w-3.5 h-3.5 text-cyan-300" />
            <span>بررسی تک‌تک</span>
          </button>
        </div>
      </div>
    </motion.section>
  )
}
