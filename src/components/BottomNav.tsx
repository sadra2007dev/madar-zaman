import { motion } from 'framer-motion'
import { CalendarClock, Lightbulb, Plus } from 'lucide-react'
import type { ActiveTab } from '../types'

interface BottomNavProps {
  activeTab: ActiveTab
  onSelectTab: (tab: ActiveTab) => void
  onQuickAdd: () => void
}

const SPRING = { type: 'spring' as const, stiffness: 320, damping: 28 }

export function BottomNav({ activeTab, onSelectTab, onQuickAdd }: BottomNavProps) {
  return (
    <div
      className="fixed bottom-0 left-0 right-0 z-40 pointer-events-none flex justify-center px-4"
      style={{ paddingBottom: 'calc(0.9rem + env(safe-area-inset-bottom, 0px))' }}
    >
      <div className="pointer-events-auto flex items-center gap-2.5 max-w-md w-full justify-center">
        {/* Main Floating Liquid Glass Pill Nav */}
        <nav
          aria-label="منوی اصلی"
          className="liquid-glass-pill rounded-full p-1.5 flex items-center gap-1"
        >
          <button
            type="button"
            onClick={() => onSelectTab('tasks')}
            className="relative px-5 py-2.5 rounded-full flex items-center gap-2 text-xs font-bold transition cursor-pointer"
          >
            {activeTab === 'tasks' && (
              <motion.div
                layoutId="bottomNavActivePill"
                transition={SPRING}
                className="absolute inset-0 rounded-full bg-white/[0.15] border border-white/25 shadow-[0_0_24px_rgba(37,99,235,0.45)]"
              />
            )}
            <CalendarClock
              className={`relative z-10 w-4 h-4 ${
                activeTab === 'tasks' ? 'text-cyan-300' : 'text-white/55'
              }`}
            />
            <span
              className={`relative z-10 ${
                activeTab === 'tasks' ? 'text-white' : 'text-white/60'
              }`}
            >
              برنامه و زمان
            </span>
          </button>

          <button
            type="button"
            onClick={() => onSelectTab('ideas')}
            className="relative px-5 py-2.5 rounded-full flex items-center gap-2 text-xs font-bold transition cursor-pointer"
          >
            {activeTab === 'ideas' && (
              <motion.div
                layoutId="bottomNavActivePill"
                transition={SPRING}
                className="absolute inset-0 rounded-full bg-white/[0.15] border border-white/25 shadow-[0_0_24px_rgba(236,72,153,0.42)]"
              />
            )}
            <Lightbulb
              className={`relative z-10 w-4 h-4 ${
                activeTab === 'ideas' ? 'text-pink-300' : 'text-white/55'
              }`}
            />
            <span
              className={`relative z-10 ${
                activeTab === 'ideas' ? 'text-white' : 'text-white/60'
              }`}
            >
              ایده‌ها
            </span>
          </button>
        </nav>

        {/* Floating Liquid Glass Quick-Add (+) Button */}
        <motion.button
          type="button"
          onClick={onQuickAdd}
          whileTap={{ scale: 0.88 }}
          whileHover={{ scale: 1.05 }}
          transition={SPRING}
          aria-label="افزودن سریع"
          className="liquid-glass-pill w-13 h-13 rounded-full flex items-center justify-center text-white cursor-pointer relative overflow-hidden"
          style={{
            boxShadow:
              activeTab === 'tasks'
                ? 'inset 0 1px 0 rgba(255,255,255,0.28), 0 0 28px rgba(37,99,235,0.55)'
                : 'inset 0 1px 0 rgba(255,255,255,0.28), 0 0 28px rgba(236,72,153,0.5)',
          }}
        >
          <span
            className="absolute inset-0 opacity-35"
            style={{
              background:
                activeTab === 'tasks'
                  ? 'radial-gradient(circle at 30% 30%, #06B6D4, #2563EB)'
                  : 'radial-gradient(circle at 30% 30%, #F59E0B, #EC4899)',
            }}
          />
          <Plus className="relative z-10 w-6 h-6 stroke-[2.5]" />
        </motion.button>
      </div>
    </div>
  )
}
