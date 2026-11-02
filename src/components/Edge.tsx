// Faint codes like those on the edge of a film strip, at section heads (M4).
export function Edge({ n = 31 }: { n?: number }) {
  const pad = (v: number) => String(v).padStart(2, '0')
  return (
    <p className="edge" aria-hidden="true">
      <span>PROJECTIONIST 5219</span>
      <span>▸ {n % 60}</span>
      <span>
        ● {pad(n)}
        {pad(n % 9)}+04
      </span>
      <span>▸ {(n + 1) % 60}</span>
      <span>
        ● {pad(n + 1)}
        {pad((n + 1) % 9)}+08
      </span>
    </p>
  )
}
