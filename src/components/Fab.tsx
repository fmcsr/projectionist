'use client'

import { useEffect, useState } from 'react'

import { Icon } from './Icon'

// Yüzen kaydet düğmesi. Kaydetme penceresi üçüncü aşamada gelir; şimdilik kısa bir not gösterir.
export function Fab({ label, soon }: { label: string; soon: string }) {
  const [note, setNote] = useState(false)
  useEffect(() => {
    if (!note) return
    const timer = setTimeout(() => setNote(false), 2600)
    return () => clearTimeout(timer)
  }, [note])
  return (
    <>
      <button className="fab" type="button" aria-label={label} onClick={() => setNote(true)}>
        <Icon name="plus" />
      </button>
      <div className={`toast${note ? ' is-on' : ''}`} role="status" aria-live="polite">
        {note ? soon : ''}
      </div>
    </>
  )
}
