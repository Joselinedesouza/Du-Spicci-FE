import { useCallback, useEffect, useState } from 'react'
import { getSharedNotifications, readSharedNotifications } from '../api'
import type { ErrorHandler, SharedInbox } from '../types'

const emptyInbox: SharedInbox = { unreadCount: 0, latestId: 0, items: [] }

export default function useSharedNotifications(userId: string, onError: ErrorHandler) {
  const [inbox, setInbox] = useState<SharedInbox>(emptyInbox)
  const [error, setError] = useState('')

  useEffect(() => {
    let stopped = false
    let running = false
    let timer: ReturnType<typeof setTimeout>
    async function refresh() {
      if (stopped || running) return
      running = true
      clearTimeout(timer)
      try {
        const result = await getSharedNotifications()
        if (!stopped) {
          setInbox(result)
          setError('')
        }
      } catch (error) {
        if (!stopped) setError(onError(error))
      } finally {
        running = false
        if (!stopped) timer = setTimeout(refresh, 5000)
      }
    }
    void refresh()
    window.addEventListener('focus', refresh)
    return () => {
      stopped = true
      clearTimeout(timer)
      window.removeEventListener('focus', refresh)
    }
  }, [userId, onError])

  const markRead = useCallback(
    async (throughId: number) => {
      if (throughId === 0) return
      try {
        await readSharedNotifications(throughId)
        setInbox(await getSharedNotifications())
        setError('')
      } catch (error) {
        setError(onError(error))
      }
    },
    [onError],
  )

  return { inbox, markRead, error }
}
