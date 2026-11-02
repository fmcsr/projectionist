'use client'

import { usePathname } from 'next/navigation'
import { useEffect } from 'react'

// The header darkens on scroll. On film pages, once the title scrolls past, it moves into the header (Y3);
// on phones the poster behind the content dims (D3).
export function HeaderScroll() {
  const pathname = usePathname()
  useEffect(() => {
    const hd = document.querySelector<HTMLElement>('.hd')
    const slot = document.getElementById('hd-title')
    if (!hd || !slot) return
    const title = document.querySelector<HTMLElement>('[data-title]')
    slot.textContent = title?.dataset.title ?? ''
    let queued = false
    const update = () => {
      queued = false
      hd.classList.toggle('is-scrolled', window.scrollY > 8)
      hd.classList.toggle('is-compact', !!title && title.getBoundingClientRect().bottom < hd.getBoundingClientRect().bottom - 4)
      const stage = document.querySelector<HTMLElement>('.fstage')
      if (stage && stage.offsetParent) stage.style.opacity = String(1 - 0.7 * Math.min(1, window.scrollY / (window.innerHeight * 0.55)))
    }
    const onScroll = () => {
      if (!queued) {
        queued = true
        requestAnimationFrame(update)
      }
    }
    update()
    window.addEventListener('scroll', onScroll, { passive: true })
    return () => {
      window.removeEventListener('scroll', onScroll)
      hd.classList.remove('is-compact')
    }
  }, [pathname])
  return null
}
