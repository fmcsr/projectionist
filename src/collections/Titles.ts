import type { CollectionConfig } from 'payload'

// Titles that have facts. Film data comes from TMDB; this only holds the cuts that facts are tied to.
export const Titles: CollectionConfig = {
  slug: 'titles',
  labels: { singular: { tr: 'Yapım', en: 'Title' }, plural: { tr: 'Yapımlar', en: 'Titles' } },
  admin: {
    useAsTitle: 'title',
    defaultColumns: ['title', 'kind', 'tmdbId'],
  },
  fields: [
    { name: 'title', label: { tr: 'Ad', en: 'Title' }, type: 'text', required: true },
    {
      name: 'tmdbId',
      label: 'TMDB ID',
      type: 'number',
      required: true,
      unique: true,
      index: true,
      admin: { description: { tr: 'TMDB adresindeki sayı: themoviedb.org/movie/78 → 78', en: 'The number in the TMDB URL: themoviedb.org/movie/78 → 78' } },
    },
    {
      name: 'kind',
      label: { tr: 'Tür', en: 'Kind' },
      type: 'select',
      required: true,
      defaultValue: 'movie',
      options: [
        { label: { tr: 'Film', en: 'Film' }, value: 'movie' },
        { label: { tr: 'Dizi', en: 'Series' }, value: 'tv' },
      ],
    },
    {
      name: 'cuts',
      label: { tr: 'Kurgular', en: 'Cuts' },
      type: 'array',
      minRows: 1,
      admin: {
        description: {
          tr: 'Filmin izlenen versiyonları. Tek kurgusu varsa yalnızca "theatrical" yeterli.',
          en: 'The versions people watch. A film with one cut only needs "theatrical".',
        },
      },
      fields: [
        { name: 'key', label: { tr: 'Anahtar', en: 'Key' }, type: 'text', required: true, admin: { description: 'theatrical, directors-cut, final…' } },
        { name: 'name', label: { tr: 'Ad', en: 'Name' }, type: 'text', required: true, localized: true },
        { name: 'short', label: { tr: 'Kısa ad', en: 'Short name' }, type: 'text', localized: true },
        { name: 'year', label: { tr: 'Yıl', en: 'Year' }, type: 'number' },
        { name: 'runtime', label: { tr: 'Süre (dakika)', en: 'Runtime (minutes)' }, type: 'number' },
      ],
    },
  ],
}
