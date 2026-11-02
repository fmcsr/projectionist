'use client'

import { Icon } from './Icon'
import { toast } from './Toaster'

// Floating log button. The log dialog arrives in phase three; until then it says when.
export function Fab({ label, soon }: { label: string; soon: string }) {
  return (
    <button className="fab" type="button" aria-label={label} onClick={() => toast(soon)}>
      <Icon name="plus" />
    </button>
  )
}
