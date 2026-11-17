'use client'

import { useEffect } from 'react'

import type { Locale } from '@/i18n/config'
import { ensureSeed } from '@/lib/me'

// Loads a first visit's diary once the page is up: the sample member's, or an empty one with TMDB.
export function MeInit({ locale }: { locale: Locale }) {
  useEffect(() => {
    ensureSeed(locale)
  }, [locale])
  return null
}
