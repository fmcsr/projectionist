'use client'

import Link from 'next/link'
import { useParams } from 'next/navigation'

import { defaultLocale, isLocale } from '@/i18n/config'
import { getDictionary } from '@/i18n/dictionaries'

// Bulunamayan sayfa. 404 sayfaları parametre almadığı için dil adresten okunur.
export default function NotFound() {
  const params = useParams<{ locale?: string }>()
  const locale = params.locale && isLocale(params.locale) ? params.locale : defaultLocale
  const t = getDictionary(locale)
  return (
    <div className="page">
      <div className="wrap">
        <div className="ph">
          <span className="k">404</span>
          <h1>{t.notFound}</h1>
          <Link className="btn" href={`/${locale}`}>
            {t.backHome}
          </Link>
        </div>
      </div>
    </div>
  )
}
