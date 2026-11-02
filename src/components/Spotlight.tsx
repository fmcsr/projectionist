'use client'

import { useState } from 'react'

import type { Locale } from '@/i18n/config'
import type { HomeData } from '@/lib/catalog/types'

import { Card } from './Card'

// Genre spotlight: switching genres does not reload the page; every genre's titles are loaded up front.
export function Spotlight({ groups, locale, label }: { groups: HomeData['spotlight']; locale: Locale; label: string }) {
  const [id, setId] = useState(groups[0]?.id)
  const group = groups.find((g) => g.id === id) ?? groups[0]
  if (!group) return null
  return (
    <>
      <div className="chips" role="group" aria-label={label}>
        {groups.map((g) => (
          <button key={g.id} className="chip glass" type="button" aria-pressed={g.id === group.id} onClick={() => setId(g.id)}>
            {g.name}
          </button>
        ))}
      </div>
      <div className="grid3">
        {group.items.slice(0, 3).map((t) => (
          <Card key={t.key} t={t} locale={locale} />
        ))}
      </div>
    </>
  )
}
