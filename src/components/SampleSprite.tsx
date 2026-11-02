import { EXTRA_SPRITE } from '@/lib/catalog/sample/extra'
import { SAMPLE_SPRITE } from '@/lib/catalog/sample/sprite'

// Örnek katalogun afiş çizimleri: sayfaya bir kez eklenir, afişler <use> ile buradan çizilir.
// display:none kullanılmaz; gizli SVG'deki geçişler bazı tarayıcılarda çizilmiyor.
export function SampleSprite() {
  return <div aria-hidden="true" style={{ position: 'absolute', width: 0, height: 0, overflow: 'hidden' }} dangerouslySetInnerHTML={{ __html: SAMPLE_SPRITE + EXTRA_SPRITE }} />
}
