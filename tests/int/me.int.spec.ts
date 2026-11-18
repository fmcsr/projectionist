import { beforeEach, describe, expect, it, vi } from 'vitest'

import type { Snap } from '@/lib/catalog/types'

// The diary store in src/lib/me.ts, on a fresh module and empty storage for each test.
type MeModule = typeof import('@/lib/me')
let me: MeModule

const snap = (key: string): Snap => ({ kind: 'movie', key, title: key, label: key.toUpperCase(), year: '2001', poster: null, accent: null, facts: 0, colors: ['#000000', '#ffffff'] })
const jaws = snap('jaws')
const dune = snap('dune')

beforeEach(async () => {
  localStorage.clear()
  document.documentElement.dataset.catalog = 'sample'
  vi.resetModules()
  me = await import('@/lib/me')
})

describe('your diary store', () => {
  it('rating marks a title watched; removing the rating keeps it watched', () => {
    me.rate(jaws, 4.5)
    expect(me.readMe().films['movie:jaws']).toMatchObject({ r: 4.5, w: 1 })
    expect(me.watchedTotal(me.readMe())).toBe(1)
    me.rate(jaws, 0)
    expect(me.readMe().films['movie:jaws'].r).toBeUndefined()
    expect(me.readMe().films['movie:jaws'].w).toBe(1)
    expect(me.watchedTotal(me.readMe())).toBe(1)
  })

  it('unwatching takes back the rating and like and the count', () => {
    me.rate(jaws, 4)
    me.toggleLike(jaws)
    me.toggleWatched(jaws)
    const t = me.readMe().films['movie:jaws']
    expect([t.w, t.r, t.l]).toEqual([undefined, undefined, undefined])
    expect(me.watchedTotal(me.readMe())).toBe(0)
  })

  it('a title watched for the first time leaves the watchlist', () => {
    me.toggleWatchlist(dune)
    expect(me.watchlist(me.readMe()).map((t) => t.key)).toEqual(['dune'])
    me.toggleLike(dune)
    expect(me.watchlist(me.readMe())).toEqual([])
    expect(me.likes(me.readMe()).map((f) => f.t.key)).toEqual(['dune'])
  })

  it('logging adds an entry, keeps the cut and sets rating and like', () => {
    me.toggleWatchlist(jaws)
    me.log(jaws, { date: '2026-11-17', tm: '21:00', cut: 'final', r: 5, l: 1, text: 'Great' })
    const s = me.readMe()
    expect(s.diary).toHaveLength(1)
    expect(s.diary[0]).toMatchObject({ ref: 'movie:jaws', date: '2026-11-17', r: 5, text: 'Great' })
    expect(s.films['movie:jaws']).toMatchObject({ w: 1, r: 5 })
    expect(s.films['movie:jaws'].wl).toBeUndefined()
    expect(s.ver['movie:jaws']).toBe('final')
  })

  it('edits and deletes an entry by its id', () => {
    me.log(jaws, { date: '2026-11-17', text: 'First' })
    const id = me.readMe().diary[0].id
    me.editEntry(id, jaws, { date: '2026-11-16', text: 'Second', sp: 1 })
    expect(me.readMe().diary).toEqual([{ id, ref: 'movie:jaws', date: '2026-11-16', text: 'Second', sp: 1 }])
    me.deleteEntry(id)
    expect(me.readMe().diary).toEqual([])
    // The title stays watched.
    expect(me.readMe().films['movie:jaws'].w).toBe(1)
  })

  it('keeps four favorites at most, each once', () => {
    for (const k of ['a', 'b', 'c', 'd', 'e']) me.addFav(snap(k))
    me.addFav(snap('a'))
    expect(me.readMe().favs).toEqual(['movie:a', 'movie:b', 'movie:c', 'movie:d'])
    me.removeFav('movie:b')
    me.addFav(snap('e'))
    expect(me.readMe().favs).toEqual(['movie:a', 'movie:c', 'movie:d', 'movie:e'])
    expect(me.readMe().films['movie:e'].t.key).toBe('e')
  })

  it('likes a member review once and takes it back', () => {
    me.toggleReviewLike('r1')
    expect(me.readMe().likedReviews).toEqual({ r1: 1 })
    me.toggleReviewLike('r1')
    expect(me.readMe().likedReviews).toEqual({})
  })

  it('stores per catalog and reads back what it stored', async () => {
    me.rate(jaws, 3)
    expect(JSON.parse(localStorage.getItem('pj-me-v1-sample') ?? '{}').films['movie:jaws'].r).toBe(3)
    vi.resetModules()
    const again: MeModule = await import('@/lib/me')
    expect(again.readMe().films['movie:jaws'].r).toBe(3)
    document.documentElement.dataset.catalog = 'tmdb'
    vi.resetModules()
    const other: MeModule = await import('@/lib/me')
    expect(other.readMe().films).toEqual({})
  })

  it('orders the diary newest first', () => {
    const list = [
      { id: 'a', ref: 'x', date: '2026-10-01' },
      { id: 'b', ref: 'x', date: '2026-11-01', tm: '10:00' },
      { id: 'c', ref: 'x', date: '2026-11-01', tm: '21:00' },
    ].sort(me.byDate)
    expect(list.map((d) => d.id)).toEqual(['c', 'b', 'a'])
  })
})

describe('the seed and stored diaries', () => {
  it('keeps what you did before the seed arrived and joins favorites', async () => {
    const mod: MeModule = me
    mod.toggleWatchlist(jaws)
    mod.addFav(dune)
    const seed = {
      profile: { name: 'Deniz', handle: 'deniz', city: 'İstanbul', bio: '', hue: 1, watched: 186, thisYear: 98, following: 6, followers: 128 },
      films: { 'movie:jaws': { t: jaws, w: 1 as const, r: 5, l: 1 } },
      diary: [],
      favs: ['movie:jaws'],
      lists: [],
    }
    vi.stubGlobal('fetch', vi.fn(async () => new Response(JSON.stringify(seed))))
    mod.ensureSeed('tr')
    await vi.waitFor(() => expect(mod.readMe().seeded).toBe(true))
    expect(mod.readMe().films['movie:jaws']).toMatchObject({ w: 1, r: 5, l: 1 })
    expect(mod.readMe().favs).toEqual(['movie:dune', 'movie:jaws'])
    expect(mod.watchedTotal(mod.readMe())).toBe(187)
    vi.unstubAllGlobals()
  })

  it('your favorites come first, and a title you watched leaves the seed’s watchlist', async () => {
    const alien = snap('alien')
    me.addFav(dune)
    me.addFav(alien)
    me.toggleWatched(alien)
    const seed = { profile: null, films: { 'movie:alien': { t: alien, wl: 1 } }, diary: [], favs: ['movie:a', 'movie:b', 'movie:c', 'movie:d'], lists: [] }
    vi.stubGlobal('fetch', vi.fn(async () => new Response(JSON.stringify(seed))))
    me.ensureSeed('tr')
    await vi.waitFor(() => expect(me.readMe().seeded).toBe(true))
    expect(me.readMe().favs).toEqual(['movie:dune', 'movie:alien', 'movie:a', 'movie:b'])
    expect(me.readMe().films['movie:alien'].w).toBe(1)
    expect(me.readMe().films['movie:alien'].wl).toBeUndefined()
    vi.unstubAllGlobals()
  })

  it('asks for the seed again on the next visit when it failed', async () => {
    vi.stubGlobal('fetch', vi.fn(async () => new Response('nope', { status: 500 })))
    me.ensureSeed('tr')
    await vi.waitFor(() => expect(me.readMe().ready).toBe(true))
    me.rate(jaws, 4)
    vi.resetModules()
    const again: MeModule = await import('@/lib/me')
    expect(again.readMe().seeded).toBe(false)
    expect(again.readMe().ready).toBe(false)
    vi.unstubAllGlobals()
  })

  it('moves an older store over: earlier titles become watched, the count stays, only the seed’s lists come', async () => {
    const d1 = { id: 'd1', ref: 'movie:jaws', date: '2026-10-04', r: 5 }
    localStorage.setItem(
      'pj-me-v1-sample',
      JSON.stringify({ ready: true, profile: { name: 'Deniz', watched: 236 }, films: { 'movie:jaws': { t: jaws, w: 1 } }, diary: [d1], favs: [], earlier: [dune], added: 1 }),
    )
    vi.resetModules()
    const old: MeModule = await import('@/lib/me')
    const s = old.readMe()
    expect([s.seeded, s.ready, s.listsDue]).toEqual([true, true, 1])
    expect(s.films['movie:dune']).toMatchObject({ w: 1 })
    expect(old.watchedTotal(s)).toBe(237)
    // The seed's own entry d2 and favorite were removed from this store earlier; they must not come back.
    const alien = snap('alien')
    const d2 = { id: 'd2', ref: 'movie:alien', date: '2026-10-05', r: 3 }
    const seed = {
      profile: null,
      films: { 'movie:alien': { t: alien, w: 1 as const, r: 3 } },
      diary: [{ ...d1, r: 4 }, d2],
      favs: ['movie:alien'],
      lists: [{ id: 'deniz-1', name: 'Gece', items: ['movie:alien'], created: 1, updated: 1 }],
    }
    vi.stubGlobal('fetch', vi.fn(async () => new Response(JSON.stringify(seed))))
    old.ensureSeed('tr')
    await vi.waitFor(() => expect(old.readMe().listsDue).toBeUndefined())
    expect(old.readMe().lists.map((l) => l.id)).toEqual(['deniz-1'])
    expect(old.readMe().diary).toEqual([d1])
    expect(old.readMe().favs).toEqual([])
    expect(old.readMe().films['movie:alien']).toEqual({ t: alien })
    expect(old.watchedTotal(old.readMe())).toBe(237)
    // Asked once: the next visit does not ask again.
    vi.resetModules()
    const later: MeModule = await import('@/lib/me')
    expect(later.readMe().listsDue).toBeUndefined()
    vi.unstubAllGlobals()
  })
})

describe('lists', () => {
  it('creates a list with a first title, reorders, removes and deletes', () => {
    const id = me.createList({ name: 'Gece', ranked: true }, jaws)
    me.toggleInList(id, dune)
    me.toggleInList(id, snap('alien'))
    expect(me.readMe().lists[0]).toMatchObject({ id, name: 'Gece', ranked: 1, items: ['movie:jaws', 'movie:dune', 'movie:alien'] })
    me.moveInList(id, 'movie:alien', -1)
    me.moveInList(id, 'movie:jaws', -1)
    expect(me.readMe().lists[0].items).toEqual(['movie:jaws', 'movie:alien', 'movie:dune'])
    me.toggleInList(id, jaws)
    expect(me.readMe().lists[0].items).toEqual(['movie:alien', 'movie:dune'])
    me.updateList(id, { name: 'Gece seansı' })
    expect(me.readMe().lists[0].name).toBe('Gece seansı')
    me.deleteList(id)
    expect(me.readMe().lists).toEqual([])
  })
})

describe('the watch-along clock', () => {
  it('runs on from where it was started, holds where it was paused and stays within the film', () => {
    const started = { base: 600, anchor: 1_000_000, playing: true }
    expect(me.clockAt(started, 1_090_000, 7440)).toBe(690)
    expect(me.clockAt({ ...started, playing: false }, 1_090_000, 7440)).toBe(600)
    expect(me.clockAt(started, 99_000_000, 7440)).toBe(7440)
    expect(me.clockAt({ ...started, base: 0 }, 995_000, 7440)).toBe(0)
  })

  it('keeps a clock per title and the settings, and forgets a clock', () => {
    const clock = { cut: 'sinema', base: 30, anchor: 5, playing: true }
    me.setWatch('movie:jaws', clock)
    me.setWatchPrefs({ dim: 1 })
    const stored = JSON.parse(localStorage.getItem('pj-me-v1-sample') ?? '{}')
    expect(stored.watch).toEqual({ 'movie:jaws': clock })
    expect(stored.watchPrefs).toEqual({ dim: 1 })
    me.setWatch('movie:jaws', null)
    expect(me.readMe().watch).toEqual({})
  })
})

describe('title keys', () => {
  it('keys TMDB titles by number, whatever the page language', async () => {
    const { refOf } = await import('@/lib/catalog/snap')
    expect(refOf({ kind: 'movie', key: '496243-parazit' })).toBe(refOf({ kind: 'movie', key: '496243-parasite' }))
    expect(refOf({ kind: 'tv', key: '1396-breaking-bad' })).toBe('tv:1396')
    expect(refOf({ kind: 'movie', key: 'jaws' })).toBe('movie:jaws')
  })
})
