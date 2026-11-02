'use client'

import { useSyncExternalStore } from 'react'

import { type Locale, intlLocale } from '@/i18n/config'

const subscribe = () => () => {}

// Today's date in the reader's time zone. The page is prerendered, so it stays empty on the server and fills in the browser.
export function Today({ locale }: { locale: Locale }) {
  const text = useSyncExternalStore(
    subscribe,
    () =>
      new Intl.DateTimeFormat(intlLocale(locale), { weekday: 'long', day: 'numeric', month: 'long' }).format(new Date()).toLocaleUpperCase(intlLocale(locale)),
    () => '',
  )
  return <span className="k">{text}</span>
}
