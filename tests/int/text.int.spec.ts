import { describe, expect, it } from 'vitest'

import { knewText } from '@/i18n/dictionaries'
import { fold, matches, slugify, starsText, titleScale, upperEn, upperTr } from '@/lib/text'

describe('text helpers', () => {
  it('uppercases by the language of the text', () => {
    expect(upperTr('bir zamanlar anadolu')).toBe('BİR ZAMANLAR ANADOLU')
    expect(upperEn('interstellar')).toBe('INTERSTELLAR')
  })

  it('folds Turkish characters, so searches work without them', () => {
    expect(fold('Eşkıya')).toBe('eskiya')
    expect(fold('Yüzüklerin Efendisi')).toBe('yuzuklerin efendisi')
  })

  it('matches searches at the start of words', () => {
    expect(matches('Dune: Part Two', 'dun')).toBe(true)
    expect(matches('Hobbit: Beş Ordunun Savaşı', 'dun')).toBe(false)
    expect(matches('The Lord of the Rings: The Return of the King', 'lord rings')).toBe(true)
    expect(matches('Yüzüklerin Efendisi: İki Kule', 'yuzuklerin efendisi')).toBe(true)
    expect(matches('G.O.R.A.', 'gora')).toBe(true)
    expect(matches('Blade Runner', '  ')).toBe(false)
  })

  it('makes URL slugs', () => {
    expect(slugify("Bir Zamanlar Anadolu'da")).toBe('bir-zamanlar-anadolu-da')
    expect(slugify('Dune: Part Two')).toBe('dune-part-two')
  })

  it('shrinks long titles in large headings', () => {
    expect(titleScale('Dune')).toBe(1)
    expect(titleScale('The Lord of the Rings: The Fellowship of the Ring')).toBeLessThan(0.7)
  })

  it('writes ratings as stars', () => {
    expect(starsText(4.5)).toBe('★★★★½')
    expect(starsText(5)).toBe('★★★★★')
    expect(starsText(0.5)).toBe('½')
    expect(starsText(null)).toBe('')
  })

  it('reads percentages with the Turkish possessive suffix', () => {
    expect(knewText(46, 'tr')).toBe("%46'sı biliyordu")
    expect(knewText(14, 'tr')).toBe("%14'ü biliyordu")
    expect(knewText(21, 'tr')).toBe("%21'i biliyordu")
    expect(knewText(9, 'tr')).toBe("%9'u biliyordu")
    expect(knewText(60, 'tr')).toBe("%60'ı biliyordu")
    expect(knewText(100, 'tr')).toBe("%100'ü biliyordu")
    expect(knewText(46, 'en')).toBe('46% knew this')
  })
})
