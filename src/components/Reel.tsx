// Logo işareti: beyaz makara; sayfanın ışığı (currentColor) deliklerinden görünür.
const circ = (cx: number, cy: number, r: number) => `M${(cx - r).toFixed(2)} ${cy.toFixed(2)}a${r} ${r} 0 1 0 ${2 * r} 0a${r} ${r} 0 1 0 ${-2 * r} 0Z`
const holes = [0, 1, 2, 3, 4]
  .map((k) => {
    const a = ((-90 + 72 * k) * Math.PI) / 180
    return circ(32 + 16 * Math.cos(a), 32 + 16 * Math.sin(a), 6)
  })
  .join('')
const REEL = circ(32, 32, 27) + holes + circ(32, 32, 3)

export function Reel() {
  return (
    <svg viewBox="0 0 64 64" aria-hidden="true">
      <circle cx="32" cy="32" r="25" fill="currentColor" />
      <path fillRule="evenodd" fill="#eef3f8" d={REEL} />
    </svg>
  )
}
