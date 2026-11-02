// Katalog metinlerinde yalnızca <i> (kitap ve film adları) tanınır; geri kalan her şey düz metin olarak basılır.
// TMDB verisi herkesin düzenleyebildiği bir kaynak olduğu için metin hiçbir zaman HTML olarak eklenmez.
export function Rich({ text }: { text: string }) {
  return <>{text.split(/(<i>.*?<\/i>)/g).map((part, i) => (part.startsWith('<i>') && part.endsWith('</i>') ? <i key={i}>{part.slice(3, -4)}</i> : part))}</>
}
