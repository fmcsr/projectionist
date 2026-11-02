'use client'

import { useEffect, useState } from 'react'

// Kısa bildirim. Herhangi bir yerden toast('…') ile gösterilir.
export const toast = (message: string) => window.dispatchEvent(new CustomEvent('pj:toast', { detail: message }))

export function Toaster() {
  const [message, setMessage] = useState('')
  useEffect(() => {
    let timer: ReturnType<typeof setTimeout>
    const onToast = (e: Event) => {
      setMessage((e as CustomEvent<string>).detail)
      clearTimeout(timer)
      timer = setTimeout(() => setMessage(''), 2800)
    }
    window.addEventListener('pj:toast', onToast)
    return () => {
      window.removeEventListener('pj:toast', onToast)
      clearTimeout(timer)
    }
  }, [])
  return (
    <div className={`toast${message ? ' is-on' : ''}`} role="status" aria-live="polite">
      {message}
    </div>
  )
}

// Henüz kurulmamış bir işlevin düğmesi: basınca ne zaman geleceğini söyler.
export function SoonButton({ className, message, children }: { className: string; message: string; children: React.ReactNode }) {
  return (
    <button className={className} type="button" onClick={() => toast(message)}>
      {children}
    </button>
  )
}
