import { Av } from '@/components/Av'
import { ListGrid, titlesText } from '@/components/ListCard'
import { LikeList } from '@/components/Lists'
import { type Locale, intlLocale } from '@/i18n/config'
import type { Labels } from '@/i18n/labels'
import type { ListDetail } from '@/lib/catalog/types'

// A member's list: its name, who made it, how many titles, the note, a like, then the titles (numbered when ranked).
export function ListView({ list, locale, labels }: { list: ListDetail; locale: Locale; labels: Labels<'lists'> }) {
  return (
    <>
      <header className="lh">
        <h1>{list.name}</h1>
        <div className="lh-m">
          <Av name={list.by.name} hue={list.by.hue} />
          <span>{list.by.name}</span>
          <span aria-hidden="true">·</span>
          <span>{titlesText(list.count, labels)}</span>
          {list.ranked && <span className="tag">{labels.rankedTag.toLocaleUpperCase(intlLocale(locale))}</span>}
        </div>
        {list.desc && <p>{list.desc}</p>}
        <div className="lh-a">
          <LikeList id={list.id} likes={list.likes} labels={labels} locale={locale} />
        </div>
      </header>
      <ListGrid items={list.items} ranked={list.ranked} locale={locale} />
    </>
  )
}
