import type { Metadata } from 'next'
import Link from 'next/link'
import { notFound, permanentRedirect } from 'next/navigation'

import { ThemeStyle } from '@/components/ThemeStyle'
import { Watch } from '@/components/Watch'
import type { Locale } from '@/i18n/config'
import { getDictionary } from '@/i18n/dictionaries'
import { labelsFor } from '@/i18n/labels'
import { getTitle } from '@/lib/catalog'
import { titleHref, watchHref } from '@/lib/catalog/links'
import { snapOf } from '@/lib/catalog/snap'
import type { Kind } from '@/lib/catalog/types'

// Kept out of search results: the page is a tool for the title page, which carries the title's own metadata.
export async function watchMetadata(kind: Kind, key: string, locale: Locale): Promise<Metadata> {
  const f = await getTitle(kind, key, locale)
  if (!f) return {}
  return { title: `${f.title} · ${getDictionary(locale).watchMode}`, robots: { index: false } }
}

// Watch-along page (/film/[key]/watch, /series/[key]/watch): the facts of a title as the film plays, in its light.
export async function WatchView({ kind, keyParam, locale }: { kind: Kind; keyParam: string; locale: Locale }) {
  const t = getDictionary(locale)
  const f = await getTitle(kind, keyParam, locale)
  if (!f) notFound()
  if (f.key !== keyParam) permanentRedirect(watchHref(locale, f))
  return (
    <>
      <ThemeStyle theme={f.theme} />
      {f.book ? (
        <Watch snap={snapOf(f)} book={f.book} labels={labelsFor(t, 'watch')} locale={locale} />
      ) : (
        <div className="page wrap w-none">
          <div className="notice">
            <b>{t.watchMode}</b>
            <p>{t.watchNone}</p>
          </div>
          <Link className="btn ghost" href={titleHref(locale, f)}>
            {t.watchBackTo}
          </Link>
        </div>
      )}
    </>
  )
}
