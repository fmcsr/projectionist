import { EXTRA_SPRITE } from '@/lib/catalog/sample/extra'
import { SAMPLE_SPRITE } from '@/lib/catalog/sample/sprite'

// Poster drawings of the sample catalog: added to the page once; posters draw from here with <use>.
// Not display:none, because some browsers do not render gradients inside a hidden SVG.
export function SampleSprite() {
  return <div aria-hidden="true" style={{ position: 'absolute', width: 0, height: 0, overflow: 'hidden' }} dangerouslySetInnerHTML={{ __html: SAMPLE_SPRITE + EXTRA_SPRITE }} />
}
