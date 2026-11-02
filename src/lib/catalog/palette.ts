import 'server-only'

import sharp from 'sharp'

import { hsl, toHex } from './theme'

const hueDistance = (a: number, b: number) => Math.min(Math.abs(a - b), 360 - Math.abs(a - b))

// Color palette from a poster: the colors of a downscaled image are bucketed, and frequent, vivid colors rank first.
// Returns up to four colors at least 25° apart in hue; null when there is no poster or it cannot be read.
export async function posterColors(url: string): Promise<string[] | null> {
  try {
    const res = await fetch(url, { next: { revalidate: 60 * 60 * 24 * 7 } })
    if (!res.ok) return null
    const input = Buffer.from(await res.arrayBuffer())
    const { data, info } = await sharp(input).resize(32, 48, { fit: 'cover' }).removeAlpha().raw().toBuffer({ resolveWithObject: true })
    const buckets = new Map<number, { n: number; r: number; g: number; b: number }>()
    for (let i = 0; i < data.length; i += info.channels) {
      const r = data[i]
      const g = data[i + 1]
      const b = data[i + 2]
      const key = ((r >> 4) << 8) | ((g >> 4) << 4) | (b >> 4)
      const e = buckets.get(key) ?? { n: 0, r: 0, g: 0, b: 0 }
      e.n += 1
      e.r += r
      e.g += g
      e.b += b
      buckets.set(key, e)
    }
    const ranked = [...buckets.values()]
      .map((e) => {
        const c = toHex([e.r / e.n, e.g / e.n, e.b / e.n])
        const [, s, l] = hsl(c)
        const vivid = s * (1 - Math.abs(l - 0.5) * 1.6)
        return { c, score: e.n * (0.15 + Math.max(0, vivid)) }
      })
      .sort((a, b) => b.score - a.score)
    const picked: string[] = []
    for (const { c } of ranked) {
      const [h, s] = hsl(c)
      if (s < 0.2) continue
      if (picked.every((p) => hueDistance(hsl(p)[0], h) > 25)) picked.push(c)
      if (picked.length === 4) break
    }
    return picked.length ? picked : null
  } catch (error) {
    console.error('Could not read poster colors:', error)
    return null
  }
}
