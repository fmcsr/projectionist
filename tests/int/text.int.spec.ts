import { describe, expect, it } from 'vitest'

import { fold, slugify, titleScale, upperEn, upperTr } from '@/lib/text'

describe('text helpers', () => {
  it('uppercases by the language of the text', () => {
    expect(upperTr('bir zamanlar anadolu')).toBe('BİR ZAMANLAR ANADOLU')
    expect(upperEn('interstellar')).toBe('INTERSTELLAR')
  })

  it('folds Turkish characters, so searches work without them', () => {
    expect(fold('Eşkıya')).toBe('eskiya')
    expect(fold('Yüzüklerin Efendisi')).toBe('yuzuklerin efendisi')
  })

  it('makes URL slugs', () => {
    expect(slugify("Bir Zamanlar Anadolu'da")).toBe('bir-zamanlar-anadolu-da')
    expect(slugify('Dune: Part Two')).toBe('dune-part-two')
  })

  it('shrinks long titles in large headings', () => {
    expect(titleScale('Dune')).toBe(1)
    expect(titleScale('The Lord of the Rings: The Fellowship of the Ring')).toBeLessThan(0.7)
  })
})
