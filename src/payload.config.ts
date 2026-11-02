import { postgresAdapter } from '@payloadcms/db-postgres'
import { lexicalEditor } from '@payloadcms/richtext-lexical'
import { en } from '@payloadcms/translations/languages/en'
import { tr } from '@payloadcms/translations/languages/tr'
import path from 'path'
import { buildConfig } from 'payload'
import { fileURLToPath } from 'url'
import sharp from 'sharp'

import { Facts } from './collections/Facts'
import { Media } from './collections/Media'
import { Titles } from './collections/Titles'
import { Users } from './collections/Users'
import { SUPABASE_CA } from './lib/supabase-ca'

const filename = fileURLToPath(import.meta.url)
const dirname = path.dirname(filename)

export default buildConfig({
  admin: {
    user: Users.slug,
    importMap: {
      baseDir: path.resolve(dirname),
    },
  },
  collections: [Users, Media, Titles, Facts],
  editor: lexicalEditor(),
  // Yönetim paneli Türkçe ve İngilizce; içerik de iki dilde yazılır.
  i18n: { supportedLanguages: { tr, en }, fallbackLanguage: 'tr' },
  localization: {
    locales: [
      { code: 'tr', label: 'Türkçe' },
      { code: 'en', label: 'English' },
    ],
    defaultLocale: 'tr',
    fallback: true,
  },
  secret: process.env.PAYLOAD_SECRET || '',
  typescript: {
    outputFile: path.resolve(dirname, 'payload-types.ts'),
  },
  // Veritabanı Supabase'teki Postgres; bağlantı Supabase'in kök sertifikasıyla doğrulanır.
  // Payload tabloları "payload" şemasında durur: Supabase'in veri API'si yalnızca "public" şemasını açar.
  db: postgresAdapter({
    pool: {
      connectionString: process.env.DATABASE_URL || '',
      ssl: { ca: SUPABASE_CA },
    },
    schemaName: 'payload',
  }),
  sharp,
  plugins: [],
})
