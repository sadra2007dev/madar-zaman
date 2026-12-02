import { AnimatePresence, motion } from 'framer-motion'
import { BellRing, BookmarkPlus, Download, RotateCcw, Sliders, Trash2, Upload, X } from 'lucide-react'
import { useRef, useState } from 'react'
import { useBodyScrollLock } from '../hooks/useBodyScrollLock'
import type { AppDataStore, AppSettings } from '../types'
import { scheduleTestNotification } from '../utils/notifications'
import { toPersianDigits } from '../utils/persian'
import { sanitizeStore } from '../utils/storage'

interface SettingsModalProps {
  isOpen: boolean
  store: AppDataStore
  onClose: () => void
  onUpdateSettings: (patch: Partial<AppSettings>) => void
  onImportStore: (imported: AppDataStore) => void
  onClearDemoData: () => void
  onRestoreDemoData: () => void
  onOpenSaveTemplate: () => void
}

const SPRING = { type: 'spring' as const, stiffness: 320, damping: 28 }

export function SettingsModal({
  isOpen,
  store,
  onClose,
  onUpdateSettings,
  onImportStore,
  onClearDemoData,
  onRestoreDemoData,
  onOpenSaveTemplate,
}: SettingsModalProps) {
  const fileInputRef = useRef<HTMLInputElement | null>(null)
  const [feedback, setFeedback] = useState<{ type: 'ok' | 'err'; text: string } | null>(null)
  useBodyScrollLock(isOpen)

  const handleExport = () => {
    const blob = new Blob([JSON.stringify(store, null, 2)], { type: 'application/json' })
    const url = URL.createObjectURL(blob)
    const link = document.createElement('a')
    link.href = url
    link.download = `madar-zaman-backup-${new Date().toISOString().slice(0, 10)}.json`
    link.click()
    URL.revokeObjectURL(url)
    setFeedback({ type: 'ok', text: 'فایل پشتیبان با موفقیت دانلود شد.' })
  }

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (!file) return
    try {
      const text = await file.text()
      const parsed = JSON.parse(text)
      const sanitized = sanitizeStore(parsed)
      onImportStore(sanitized)
      setFeedback({ type: 'ok', text: 'اطلاعات پشتیبان با موفقیت بازیابی شد.' })
    } catch {
      setFeedback({ type: 'err', text: 'فایل انتخاب‌شده معتبر نیست.' })
    } finally {
      e.target.value = ''
    }
  }

  const handleTestNotification = async () => {
    const res = await scheduleTestNotification()
    setFeedback({ type: res.ok ? 'ok' : 'err', text: res.message })
  }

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
                <Sliders className="w-4 h-4 text-cyan-300" />
                <h2 className="text-base font-bold text-white">تنظیمات و پشتیبان‌گیری</h2>
              </div>
              <button
                type="button"
                onClick={onClose}
                className="w-8 h-8 rounded-full bg-white/[0.08] border border-white/15 flex items-center justify-center text-white/75 cursor-pointer"
                aria-label="بستن تنظیمات"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Active Hours Configuration */}
            <div className="rounded-3xl bg-white/[0.05] border border-white/10 p-4 space-y-3">
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold text-white">ساعات فعال روزانه</span>
                <span className="text-xs font-bold text-cyan-300">
                  {toPersianDigits(store.settings.activeHoursPerDay)} ساعت
                </span>
              </div>
              <input
                type="range"
                min={6}
                max={24}
                step={1}
                value={store.settings.activeHoursPerDay}
                onChange={(e) =>
                  onUpdateSettings({ activeHoursPerDay: Number(e.target.value) })
                }
                className="glass-range w-full"
                style={{
                  background: `linear-gradient(to left, #06B6D4 ${((store.settings.activeHoursPerDay - 6) / 18) * 100}%, rgba(255,255,255,0.12) ${((store.settings.activeHoursPerDay - 6) / 18) * 100}%)`,
                }}
              />
              <div className="flex justify-between text-[10px] text-white/40">
                <span>{toPersianDigits(6)} ساعت</span>
                <span>پیش‌فرض: {toPersianDigits(16)} ساعت</span>
                <span>{toPersianDigits(24)} ساعت</span>
              </div>
            </div>

            {/* Offline Notification Test (Capacitor Android Ready) */}
            <div className="rounded-3xl bg-white/[0.05] border border-white/10 p-4 space-y-2.5">
              <span className="text-xs font-semibold text-white block">یادآورها و الگوهای روزانه</span>
              <button
                type="button"
                onClick={handleTestNotification}
                className="w-full py-2.5 px-3 rounded-2xl bg-amber-500/18 border border-amber-400/40 text-xs font-semibold text-amber-100 flex items-center justify-center gap-2 hover:bg-amber-500/28 active:scale-95 transition cursor-pointer"
              >
                <BellRing className="w-4 h-4 text-amber-300" />
                <span>تست یادآور (۵ ثانیه دیگر)</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  onClose()
                  onOpenSaveTemplate()
                }}
                className="w-full py-2.5 px-3 rounded-2xl bg-cyan-500/15 border border-cyan-400/35 text-xs font-semibold text-cyan-100 flex items-center justify-center gap-2 hover:bg-cyan-500/25 active:scale-95 transition cursor-pointer"
              >
                <BookmarkPlus className="w-4 h-4 text-cyan-300" />
                <span>ذخیره چیدمان امروز به‌عنوان الگو</span>
              </button>
            </div>

            {/* Backup & Restore */}
            <div className="rounded-3xl bg-white/[0.05] border border-white/10 p-4 space-y-2.5">
              <span className="text-xs font-semibold text-white block mb-1">
                پشتیبان‌گیری آفلاین (JSON)
              </span>

              <div className="grid grid-cols-2 gap-2.5">
                <button
                  type="button"
                  onClick={handleExport}
                  className="py-2.5 px-3 rounded-2xl bg-blue-500/20 border border-blue-400/40 text-xs font-semibold text-blue-200 flex items-center justify-center gap-1.5 hover:bg-blue-500/30 active:scale-95 transition cursor-pointer"
                >
                  <Download className="w-4 h-4" />
                  <span>خروجی پشتیبان</span>
                </button>

                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  className="py-2.5 px-3 rounded-2xl bg-white/[0.08] border border-white/18 text-xs font-semibold text-white flex items-center justify-center gap-1.5 hover:bg-white/14 active:scale-95 transition cursor-pointer"
                >
                  <Upload className="w-4 h-4" />
                  <span>بازیابی فایل</span>
                </button>
                <input
                  ref={fileInputRef}
                  type="file"
                  accept="application/json,.json"
                  onChange={handleFileChange}
                  className="hidden"
                />
              </div>
            </div>

            {/* Demo Data Management */}
            <div className="rounded-3xl bg-white/[0.05] border border-white/10 p-4 space-y-2.5">
              <span className="text-xs font-semibold text-white block">مدیریت داده‌ها</span>
              <div className="flex items-center gap-2.5">
                <button
                  type="button"
                  onClick={() => {
                    onClearDemoData()
                    setFeedback({ type: 'ok', text: 'همه داده‌های نمونه و فعلی پاک شدند.' })
                  }}
                  className="flex-1 py-2.5 px-3 rounded-2xl bg-rose-500/15 border border-rose-400/35 text-xs font-semibold text-rose-200 flex items-center justify-center gap-1.5 hover:bg-rose-500/25 active:scale-95 transition cursor-pointer"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  <span>پاک کردن داده‌های نمونه</span>
                </button>

                <button
                  type="button"
                  onClick={() => {
                    onRestoreDemoData()
                    setFeedback({ type: 'ok', text: 'داده‌های نمونه فارسی بارگذاری شدند.' })
                  }}
                  className="py-2.5 px-3 rounded-2xl bg-white/[0.06] border border-white/12 text-xs font-medium text-white/75 flex items-center justify-center gap-1.5 hover:bg-white/12 active:scale-95 transition cursor-pointer"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  <span>نمونه</span>
                </button>
              </div>
            </div>

            {feedback && (
              <motion.p
                initial={{ opacity: 0, y: 4 }}
                animate={{ opacity: 1, y: 0 }}
                className={`text-xs text-center py-2 px-3 rounded-2xl border ${
                  feedback.type === 'ok'
                    ? 'bg-emerald-500/15 border-emerald-400/35 text-emerald-200'
                    : 'bg-rose-500/15 border-rose-400/35 text-rose-200'
                }`}
              >
                {feedback.text}
              </motion.p>
            )}

            {/* Minimalist Developer Credit Footer */}
            <p className="text-center text-white/40 text-xs pt-2 pb-1">
              ساخته شده توسط صدرا
            </p>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  )
}
