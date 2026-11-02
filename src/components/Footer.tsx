import type { Dictionary } from '@/i18n/dictionaries'

export function Footer({ t, sample }: { t: Dictionary; sample: boolean }) {
  return (
    <footer className="foot">
      {sample && <p>{t.sampleNote}</p>}
      <p>{t.foot1}</p>
      <p>{t.foot2}</p>
    </footer>
  )
}
