import { notFound } from 'next/navigation'

// Tanınmayan adresler, dilin kendi 404 sayfasını gösterir.
export default function Unknown() {
  notFound()
}
