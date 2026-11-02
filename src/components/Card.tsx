import Image from 'next/image'

// Afiş kartı: afiş ve altında mono etiket (A3). Film sayfaları gelene kadar bağlantısız.
export function Card({ title, year, poster }: { title: string; year: string; poster: string | null }) {
  return (
    <div className="card">
      <div className="poster">
        {poster && <Image src={poster} alt="" width={342} height={513} sizes="(max-width: 640px) 40vw, 180px" />}
      </div>
      <span className="lab">
        <b>{title}</b>
        <span>{year}</span>
      </span>
    </div>
  )
}
