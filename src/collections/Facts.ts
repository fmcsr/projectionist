import type { CollectionConfig } from 'payload'

const TIMECODE = /^\d{2}:\d{2}:\d{2}$/

// A fact: tied to a moment in the film, verified against a source, written in our own words.
// Draft → review → publish; unpublished facts never appear on the site.
export const Facts: CollectionConfig = {
  slug: 'facts',
  labels: { singular: { tr: 'Hap bilgi', en: 'Fact' }, plural: { tr: 'Hap bilgiler', en: 'Facts' } },
  admin: {
    useAsTitle: 'title',
    defaultColumns: ['title', 'film', 'category', '_status', 'updatedAt'],
  },
  versions: { drafts: true },
  access: {
    // Visitors read only published facts; editors read all of them.
    read: ({ req }) => (req.user ? true : { _status: { equals: 'published' } }),
  },
  fields: [
    { name: 'title', label: { tr: 'Başlık', en: 'Title' }, type: 'text', required: true, localized: true },
    {
      name: 'film',
      label: { tr: 'Yapım', en: 'Title' },
      type: 'relationship',
      relationTo: 'titles',
      required: true,
      index: true,
    },
    {
      name: 'category',
      label: { tr: 'Kategori', en: 'Category' },
      type: 'select',
      required: true,
      options: [
        { label: { tr: 'Cameo', en: 'Cameo' }, value: 'cameo' },
        { label: { tr: 'Doğaçlama', en: 'Ad-lib' }, value: 'adlib' },
        { label: { tr: 'Kamera arkası', en: 'Behind the scenes' }, value: 'bts' },
        { label: { tr: 'Teknik', en: 'Technical' }, value: 'tech' },
        { label: { tr: 'Müzik', en: 'Music' }, value: 'music' },
        { label: { tr: 'Hata', en: 'Goof' }, value: 'goof' },
      ],
    },
    {
      name: 'scene',
      label: { tr: 'Sahne', en: 'Scene' },
      type: 'text',
      localized: true,
      admin: { description: { tr: 'Senaryo biçiminde: DIŞ. AMITY PLAJI - GÜNDÜZ', en: 'Screenplay style: EXT. AMITY BEACH - DAY' } },
    },
    { name: 'body', label: { tr: 'Metin', en: 'Text' }, type: 'richText', required: true, localized: true },
    {
      name: 'moments',
      label: { tr: 'Anlar', en: 'Moments' },
      type: 'array',
      minRows: 1,
      admin: {
        description: {
          tr: 'Her kurgu için bilginin geçtiği an. Kurguda geçiyor ama orada doğru değilse "Bu kurguda geçerli" işaretini kaldırıp nedenini not et.',
          en: 'When the fact happens in each cut. If the scene is there but the fact does not hold, untick "Holds in this cut" and add a note.',
        },
      },
      fields: [
        { name: 'cut', label: { tr: 'Kurgu anahtarı', en: 'Cut key' }, type: 'text', required: true, defaultValue: 'theatrical' },
        {
          name: 'at',
          label: { tr: 'Zaman kodu', en: 'Timecode' },
          type: 'text',
          required: true,
          admin: { placeholder: '00:02:45' },
          validate: (value: string | null | undefined) => (value && TIMECODE.test(value) ? true : 'SS:DD:SS'),
        },
        { name: 'holds', label: { tr: 'Bu kurguda geçerli', en: 'Holds in this cut' }, type: 'checkbox', defaultValue: true },
        { name: 'note', label: { tr: 'Not', en: 'Note' }, type: 'textarea', localized: true },
      ],
    },
    {
      name: 'sources',
      label: { tr: 'Kaynaklar', en: 'Sources' },
      type: 'array',
      minRows: 1,
      required: true,
      fields: [
        { name: 'name', label: { tr: 'Kaynak adı', en: 'Source name' }, type: 'text', required: true },
        {
          name: 'url',
          label: 'URL',
          type: 'text',
          required: true,
          validate: (value: string | null | undefined) => (value && /^https?:\/\//.test(value) ? true : 'https://…'),
        },
      ],
    },
    { name: 'spoiler', label: { tr: 'Sürprizi bozar', en: 'Spoiler' }, type: 'checkbox', admin: { position: 'sidebar' } },
    { name: 'disputed', label: { tr: 'Tartışmalı', en: 'Disputed' }, type: 'checkbox', admin: { position: 'sidebar' } },
  ],
}
