'use client'

import { Icon } from './Icon'
import { openLog } from './LogDialog'

// Floating log button: opens the log dialog at its search step.
export function Fab({ label }: { label: string }) {
  return (
    <button className="fab" type="button" aria-label={label} onClick={() => openLog()}>
      <Icon name="plus" />
    </button>
  )
}
