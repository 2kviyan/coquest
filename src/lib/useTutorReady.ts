import { useEffect, useState } from 'react'
import { fetchTutorReady } from './tutorApi'

/** Whether the tutor can answer right now, so the plans never sell one that is switched off. */
export function useTutorReady(): boolean {
  const [ready, setReady] = useState(true)
  useEffect(() => {
    let open = true
    void fetchTutorReady().then((answer) => { if (open) setReady(answer) })
    return () => { open = false }
  }, [])
  return ready
}
