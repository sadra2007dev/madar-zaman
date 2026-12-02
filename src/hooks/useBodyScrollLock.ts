import { useEffect } from 'react'

let activeLocks = 0

/**
 * Locks background document scrolling only while one or more modals are open,
 * using a reference counter so nested/overlapping modal transitions restore cleanly.
 */
export function useBodyScrollLock(isLocked: boolean): void {
  useEffect(() => {
    if (!isLocked) return

    activeLocks += 1
    if (activeLocks === 1) {
      document.documentElement.style.overflowY = 'hidden'
      document.body.style.overflowY = 'hidden'
    }

    return () => {
      activeLocks = Math.max(0, activeLocks - 1)
      if (activeLocks === 0) {
        document.documentElement.style.overflowY = 'auto'
        document.body.style.overflowY = 'visible'
      }
    }
  }, [isLocked])
}
