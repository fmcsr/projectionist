'use client'

import { Icon } from './Icon'
import { toast } from './Toaster'

// Yüzen kaydet düğmesi. Kaydetme penceresi üçüncü aşamada gelir; şimdilik ne zaman geleceğini söyler.
export function Fab({ label, soon }: { label: string; soon: string }) {
  return (
    <button className="fab" type="button" aria-label={label} onClick={() => toast(soon)}>
      <Icon name="plus" />
    </button>
  )
}
