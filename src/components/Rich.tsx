// Only <i> (book and film titles) is recognized in catalog text; everything else is rendered as plain text.
// TMDB data can be edited by anyone, so text is never inserted as HTML.
export function Rich({ text }: { text: string }) {
  return <>{text.split(/(<i>.*?<\/i>)/g).map((part, i) => (part.startsWith('<i>') && part.endsWith('</i>') ? <i key={i}>{part.slice(3, -4)}</i> : part))}</>
}
