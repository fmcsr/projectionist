import { notFound } from 'next/navigation'

// Unknown URLs show the language's own 404 page.
export default function Unknown() {
  notFound()
}
