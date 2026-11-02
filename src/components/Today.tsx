'use client'

import { useSyncExternalStore } from 'react'

import { type Locale, intlLocale } from '@/i18n/config'

const subscribe = () => () => {}

// Bugünün tarihi okurun saat diliminde. Sayfa önceden üretildiği için sunucuda boş kalır, tarayıcıda dolar.
export function Today({ locale }: { locale: Locale }) {
  const text = useSyncExternalStore(
    subscribe,
    () =>
      new Intl.DateTimeFormat(intlLocale(locale), { weekday: 'long', day: 'numeric', month: 'long' }).format(new Date()).toLocaleUpperCase(intlLocale(locale)),
    () => '',
  )
  return <span className="k">{text}</span>
}
