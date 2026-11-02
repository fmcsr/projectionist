import type { SampleTitle } from '../sample'

// Titles and poster drawings added to the sample catalog after the prototype. scripts/extract-sample.mjs only
// rewrites data.json and sprite.ts; it never touches this file.
// The posters follow the prototype's drawings: flat color layers and halftone dots on a 200×300 canvas, with the
// title in the top 24% band. On film pages the middle band of the drawing shows as the backdrop.

const n = (v: number) => String(+v.toFixed(1))

// Repeatable random numbers, so a drawing comes out the same every time.
const random = (seed: number) => () => (seed = (seed * 16807) % 2147483647) / 2147483647

// Halftone: rows of dots that grow toward the bottom (a screenprint texture).
function halftone(o: { x0: number; x1: number; y0: number; y1: number; step: number; r0: number; r1: number; fill: string; opacity: number }) {
  let dots = ''
  for (let y = o.y0, row = 0; y <= o.y1; y += o.step, row++) {
    const r = o.r0 + ((o.r1 - o.r0) * (y - o.y0)) / (o.y1 - o.y0)
    for (let x = o.x0 + (row % 2 ? o.step / 2 : 0); x <= o.x1; x += o.step) dots += `<circle cx="${n(x)}" cy="${n(y)}" r="${n(r)}"/>`
  }
  return `<g fill="${o.fill}" opacity="${o.opacity}">${dots}</g>`
}

function star(cx: number, cy: number, outer: number, inner: number) {
  const points = Array.from({ length: 10 }, (_, k) => {
    const a = ((-90 + k * 36) * Math.PI) / 180
    const r = k % 2 ? inner : outer
    return `${n(cx + r * Math.cos(a))} ${n(cy + r * Math.sin(a))}`
  })
  return `M${points.join('L')}Z`
}

const cubic = (p: number[], t: number) => {
  const u = 1 - t
  const at = (a: number, b: number, c: number, d: number) => u * u * u * a + 3 * u * u * t * b + 3 * u * t * t * c + t * t * t * d
  return [at(p[0], p[2], p[4], p[6]), at(p[1], p[3], p[5], p[7])]
}

// Dune: layered dunes at dusk, a low sun and a lone traveler on a ridge.
const dune = () => `<symbol id="art-dune" viewBox="0 0 200 300"><defs>
<linearGradient id="art-dune-s" gradientUnits="userSpaceOnUse" x1="0" y1="64" x2="0" y2="232"><stop offset="0" stop-color="#f4e4c2"/><stop offset=".55" stop-color="#efb978"/><stop offset="1" stop-color="#d9773f"/></linearGradient>
<radialGradient id="art-dune-h" gradientUnits="userSpaceOnUse" cx="132" cy="166" r="76"><stop offset="0" stop-color="#fff7e4" stop-opacity=".85"/><stop offset="1" stop-color="#fff7e4" stop-opacity="0"/></radialGradient>
</defs>
<rect width="200" height="300" fill="url(#art-dune-s)"/><rect width="200" height="300" fill="url(#art-dune-h)"/>
<circle cx="132" cy="164" r="33" fill="#fcf2dc"/>
${halftone({ x0: 0, x1: 200, y0: 150, y1: 198, step: 5, r0: 0.3, r1: 1.5, fill: '#c9683a', opacity: 0.32 })}
<g transform="translate(54 120) rotate(-8)" fill="#6b3a1c"><rect x="-7" y="-1.3" width="14" height="2.6" rx="1.3"/><path d="M-2 -1L-15 -6.5L-12.5 -1ZM2 -1L15 -6.5L12.5 -1ZM-2 1L-13 5.5L-11 1ZM2 1L13 5.5L11 1Z" opacity=".75"/></g>
<path d="M0 196C34 184 62 186 92 194S150 182 200 190V300H0Z" fill="#e1965a"/>
<path d="M0 214C28 206 58 200 94 210C126 219 160 224 200 206V300H0Z" fill="#c46b35"/>
<path d="M0 214C28 206 58 200 94 210" fill="none" stroke="#f6c992" stroke-width="1.3"/>
<path d="M0 244C40 228 92 222 132 238C160 249 182 252 200 246V300H0Z" fill="#8b4422"/>
<path d="M0 244C40 228 92 222 132 238" fill="none" stroke="#d98b52" stroke-width="1.2" opacity=".8"/>
<path d="M0 268C56 256 122 274 200 262V300H0Z" fill="#45220f"/>
<circle cx="93.6" cy="200.6" r="1.5" fill="#2a160b"/><path d="M92 202.4H95.2L96.6 210.4H90.6Z" fill="#2a160b"/>
<path d="M96.6 210.4C110 211 124 213.5 136 217" fill="none" stroke="#8b4422" stroke-width="1" opacity=".55"/>
</symbol>`

// Dune: Part Two: an eclipse in a red sky; a giant worm arching out of the sand and back in,
// with a small rider on top against the eclipse's glow.
function dune2() {
  // The arch is a ringed band between two half ellipses; its ends dive under the sand.
  const [cx, cy, ox, oy, ix, iy] = [100, 262, 90, 68, 68, 47]
  let rings = ''
  for (let a = 186; a <= 354; a += 7) {
    const r = (a * Math.PI) / 180
    rings += `M${n(cx + ox * Math.cos(r))} ${n(cy + oy * Math.sin(r))}L${n(cx + ix * Math.cos(r))} ${n(cy + iy * Math.sin(r))}`
  }
  const outer = `M${cx - ox} ${cy}A${ox} ${oy} 0 0 1 ${cx + ox} ${cy}`
  const body = `${outer}L${cx + ix} ${cy}A${ix} ${iy} 0 0 0 ${cx - ix} ${cy}Z`
  const rnd = random(11)
  let spray = ''
  for (const [x0, x1] of [[6, 44], [156, 194]]) {
    for (let i = 0; i < 34; i++) spray += `<circle cx="${n(x0 + rnd() * (x1 - x0))}" cy="${n(250 - rnd() * 12)}" r="${n(0.4 + rnd() * 1)}"/>`
  }
  return `<symbol id="art-dune2" viewBox="0 0 200 300"><defs>
<linearGradient id="art-dune2-s" gradientUnits="userSpaceOnUse" x1="0" y1="64" x2="0" y2="262"><stop offset="0" stop-color="#330904"/><stop offset=".5" stop-color="#93260f"/><stop offset="1" stop-color="#f2662c"/></linearGradient>
<radialGradient id="art-dune2-c" gradientUnits="userSpaceOnUse" cx="100" cy="142" r="66"><stop offset=".52" stop-color="#ffc283" stop-opacity=".95"/><stop offset=".6" stop-color="#ff7a3a" stop-opacity=".5"/><stop offset="1" stop-color="#ff7a3a" stop-opacity="0"/></radialGradient>
</defs>
<rect width="200" height="300" fill="url(#art-dune2-s)"/>
${halftone({ x0: 0, x1: 200, y0: 186, y1: 262, step: 5, r0: 0.3, r1: 1.6, fill: '#ffb070', opacity: 0.2 })}
<circle cx="100" cy="142" r="66" fill="url(#art-dune2-c)"/><circle cx="100" cy="142" r="35" fill="#160604"/>
<circle cx="100" cy="142" r="35.6" fill="none" stroke="#ffe0b8" stroke-width="1.1"/>
<path d="${body}" fill="#1a0705"/><path d="${rings}" stroke="#4a180d" stroke-width="1.1"/>
<path d="${outer}" fill="none" stroke="#ffb27a" stroke-width=".9" opacity=".75"/>
<circle cx="100" cy="182.6" r="1.45" fill="#140504"/><path d="M98.5 184.4H101.5L102.8 194.6H97.2Z" fill="#140504"/>
<path d="M104.6 180.4L106.8 194.8" stroke="#140504" stroke-width=".8"/><path d="M104.6 180.4C102.8 179.4 102.8 177.4 104.4 176.8" fill="none" stroke="#140504" stroke-width=".8"/>
<path d="M0 250C30 246 60 254 100 249C140 244 170 252 200 248V266H0Z" fill="#6e200e"/>
<g fill="#ffb070" opacity=".45">${spray}</g>
<path d="M0 270C60 258 120 276 200 264V300H0Z" fill="#100403"/><path d="M0 286C70 278 140 292 200 282V300H0Z" fill="#070202"/>
</symbol>`
}

// The Lord of the Rings: The Two Towers. Orthanc and Barad-dûr in a stormy sky, with the Eye on top.
const lotr2 = () => `<symbol id="art-lotr2" viewBox="0 0 200 300"><defs>
<linearGradient id="art-lotr2-s" gradientUnits="userSpaceOnUse" x1="0" y1="64" x2="0" y2="262"><stop offset="0" stop-color="#1b211a"/><stop offset=".5" stop-color="#46523f"/><stop offset="1" stop-color="#a8b28f"/></linearGradient>
<radialGradient id="art-lotr2-e" gradientUnits="userSpaceOnUse" cx="146" cy="104" r="36"><stop offset="0" stop-color="#ffb24a" stop-opacity=".9"/><stop offset="1" stop-color="#ff6a1a" stop-opacity="0"/></radialGradient>
</defs>
<rect width="200" height="300" fill="url(#art-lotr2-s)"/>
${halftone({ x0: 0, x1: 200, y0: 200, y1: 262, step: 5, r0: 0.3, r1: 1.4, fill: '#e6ead8', opacity: 0.16 })}
<path d="M-10 128C30 118 60 124 90 120C120 116 150 126 210 118V146C160 154 120 144 80 150C40 156 10 148 -10 152Z" fill="#232b21" opacity=".6"/>
<path d="M-10 176C40 168 80 174 120 170C150 167 180 172 210 168V182C170 188 130 180 90 186C50 190 20 184 -10 188Z" fill="#33402f" opacity=".45"/>
<circle cx="146" cy="104" r="36" fill="url(#art-lotr2-e)"/>
<path d="M92 118L98 146L93 148L101 176L96 178L104 206" fill="none" stroke="#eef3dc" stroke-width="3.5" opacity=".14"/>
<path d="M92 118L98 146L93 148L101 176L96 178L104 206" fill="none" stroke="#eef3dc" stroke-width="1.1" opacity=".85"/>
<path d="M40 300L50 168L46 160L50 146L45 127L54 141L58 119L62 140L66 119L70 140L79 127L74 146L78 160L74 168L84 300Z" fill="#0b0d0a"/>
<path d="M118 300L126 238L121 236L128 186L124 184L131 136L134 112L138 128L141 102L144 122L148 122L151 102L154 128L158 112L161 136L168 184L164 186L171 236L166 238L174 300Z" fill="#0b0d0a"/>
<ellipse cx="146" cy="108" rx="6.4" ry="3.2" fill="#ffd27a"/><ellipse cx="146" cy="108" rx="1.1" ry="3.1" fill="#2a0c02"/>
<g fill="none" stroke="#0b0d0a" stroke-width="1"><path d="M22 150l3-2.2l3 2.2"/><path d="M30 140l2.4-1.8l2.4 1.8"/><path d="M14 162l3.2-2.4l3.2 2.4"/><path d="M88 134l2.2-1.6l2.2 1.6"/><path d="M26 172l2.6-2l2.6 2"/></g>
<path d="M0 262C40 256 70 262 100 258C140 252 170 262 200 256V300H0Z" fill="#10130e"/>
</symbol>`

// The Lord of the Rings: The Return of the King. The White Tree of Gondor, seven stars and a crown in night blue.
function lotr3() {
  // Left half of the tree; the right half mirrors it. Each branch has upturned shoots with blossoms at the tips.
  const branches = [
    { d: [99, 238, 82, 232, 60, 228, 46, 210], tip: [46, 210, 38, 200, 37, 189, 42, 180], w: 2.5 },
    { d: [99, 224, 86, 216, 68, 210, 60, 192], tip: [60, 192, 55, 183, 56, 173, 61, 166], w: 2.1 },
    { d: [99, 210, 91, 201, 80, 195, 76, 180], tip: [76, 180, 73, 171, 75, 163, 80, 157], w: 1.8 },
    { d: [99, 198, 95, 190, 89, 184, 88, 171], tip: [88, 171, 87, 164, 89, 158, 93, 153], w: 1.4 },
  ]
  const twig = (x: number, y: number, len: number) =>
    `<path d="M${n(x)} ${n(y)}Q${n(x - len * 0.35)} ${n(y - len * 0.75)} ${n(x - len * 0.9)} ${n(y - len * 1.15)}" stroke-width=".9"/><circle cx="${n(x - len * 0.9)}" cy="${n(y - len * 1.15)}" r="1.05" fill="#ffffff" stroke="none"/>`
  let half = ''
  for (const b of branches) {
    half += `<path d="M${b.d[0]} ${b.d[1]}C${b.d.slice(2).join(' ')}C${b.tip.slice(2).join(' ')}" stroke-width="${b.w}"/>`
    for (const t of [0.34, 0.6, 0.84]) {
      const [x, y] = cubic(b.d, t)
      half += twig(x, y, 6.5 + b.w)
    }
    const [x, y] = cubic(b.tip, 0.45)
    half += twig(x, y, 5)
    const [tx, ty] = [b.tip[6], b.tip[7]]
    half += `<circle cx="${tx}" cy="${ty}" r="1.3" fill="#ffffff" stroke="none"/><circle cx="${tx - 3}" cy="${ty + 2.4}" r=".9" fill="#ffffff" stroke="none"/>`
  }
  half += '<path d="M100 170C96 164 93 160 93 153" stroke-width="1.1"/><circle cx="93" cy="153" r="1.1" fill="#ffffff" stroke="none"/>'
  half += '<path d="M97 264C90 266 83 268 74 272M98 266C94 269 90 272 86 276" stroke-width="1.6"/>'
  const stars = [205, 228, 251, 270, 289, 312, 335].map((a) => {
    const r = (a * Math.PI) / 180
    return star(100 + 62 * Math.cos(r), 172 + 62 * Math.sin(r), 3.5, 1.4)
  })
  const rnd = random(31)
  let sky = ''
  for (let i = 0; i < 60; i++) sky += `<circle cx="${n(rnd() * 200)}" cy="${n(72 + rnd() * 160)}" r="${n(0.25 + rnd() * 0.45)}" opacity="${n(0.25 + rnd() * 0.5)}"/>`
  return `<symbol id="art-lotr3" viewBox="0 0 200 300"><defs>
<radialGradient id="art-lotr3-a" gradientUnits="userSpaceOnUse" cx="100" cy="196" r="170"><stop offset="0" stop-color="#26345e"/><stop offset="1" stop-color="#0a0e1a"/></radialGradient>
<radialGradient id="art-lotr3-l" gradientUnits="userSpaceOnUse" cx="100" cy="200" r="70"><stop offset="0" stop-color="#cfd8ff" stop-opacity=".22"/><stop offset="1" stop-color="#cfd8ff" stop-opacity="0"/></radialGradient>
</defs>
<rect width="200" height="300" fill="url(#art-lotr3-a)"/><g fill="#eef0f5">${sky}</g>
<rect width="200" height="300" fill="url(#art-lotr3-l)"/>
<path d="M86 100L88 88L94 94L100 83L106 94L112 88L114 100Z" fill="#d9c27a"/><path d="M86 100C78 96 72 90 68 82C76 86 82 90 88 92M114 100C122 96 128 90 132 82C124 86 118 90 112 92" fill="#d9c27a" opacity=".85"/>
<path d="${stars.join('')}" fill="#f6f1df"/>
<ellipse cx="100" cy="268" rx="44" ry="6" fill="#141c33"/>
<path d="M96 266C97 240 98 220 99 196H101C102 220 103 240 104 266Z" fill="#eef0f5"/>
<path d="M100 198C100 184 100 172 100 156" fill="none" stroke="#eef0f5" stroke-width="1.5" stroke-linecap="round"/><circle cx="100" cy="155" r="1.4" fill="#ffffff"/>
<g fill="none" stroke="#eef0f5" stroke-linecap="round">${half}</g>
<g fill="none" stroke="#eef0f5" stroke-linecap="round" transform="matrix(-1 0 0 1 200 0)">${half}</g>
</symbol>`
}

// The Hobbit: An Unexpected Journey. A round green door in a hill, lit windows and chimney smoke.
function hobbit1() {
  let planks = ''
  for (let x = 74; x <= 126; x += 7.4) planks += `M${n(x)} 188V256`
  let stones = ''
  for (let k = 0; k < 16; k++) {
    const a = (k / 16) * 2 * Math.PI
    stones += `M${n(100 + 32.5 * Math.cos(a))} ${n(222 + 32.5 * Math.sin(a))}L${n(100 + 37.5 * Math.cos(a))} ${n(222 + 37.5 * Math.sin(a))}`
  }
  const rnd = random(7)
  let flowers = ''
  for (let i = 0; i < 26; i++) {
    const x = rnd() * 200
    const y = 236 + rnd() * 30
    if (Math.abs(x - 100) < 44 && y < 262) continue
    flowers += `<circle cx="${n(x)}" cy="${n(y)}" r="${n(0.9 + rnd() * 0.8)}" fill="${rnd() > 0.5 ? '#f2c94c' : '#e2674b'}"/>`
  }
  return `<symbol id="art-hobbit1" viewBox="0 0 200 300"><defs>
<linearGradient id="art-hobbit1-s" gradientUnits="userSpaceOnUse" x1="0" y1="64" x2="0" y2="200"><stop offset="0" stop-color="#f8e6ad"/><stop offset=".6" stop-color="#f2bf6c"/><stop offset="1" stop-color="#e79a54"/></linearGradient>
<clipPath id="art-hobbit1-c"><circle cx="100" cy="222" r="32"/></clipPath>
</defs>
<rect width="200" height="300" fill="url(#art-hobbit1-s)"/><circle cx="152" cy="122" r="19" fill="#fff3cf" opacity=".9"/>
<path d="M-10 178C30 162 70 160 110 172C140 180 170 168 210 172V300H-10Z" fill="#8db66b"/>
<rect x="128" y="146" width="7" height="16" fill="#8c6a4a"/><path d="M131.5 144C126 136 136 130 130 122S134 110 128 102" fill="none" stroke="#fbf3e2" stroke-width="2.2" stroke-linecap="round" opacity=".6"/>
<path d="M-10 300V200C30 168 70 158 100 158C130 158 170 168 210 200V300Z" fill="#4f8a4b"/>
${halftone({ x0: 0, x1: 200, y0: 166, y1: 212, step: 5, r0: 0.3, r1: 1.2, fill: '#2f5d34', opacity: 0.35 })}
<circle cx="100" cy="222" r="37.5" fill="#c9b38b"/><path d="${stones}" stroke="#a48d66" stroke-width="1"/>
<circle cx="100" cy="222" r="32" fill="#2f6e42"/><path d="${planks}" clip-path="url(#art-hobbit1-c)" stroke="#265c37" stroke-width="1"/>
<circle cx="100" cy="222" r="32" fill="none" stroke="#214f2f" stroke-width="1.6"/>
<circle cx="100" cy="222" r="3.6" fill="#e7b54e"/><circle cx="99.1" cy="221.1" r="1.1" fill="#fff3c4"/>
<g stroke="#c9b38b" stroke-width="2.6"><circle cx="44" cy="214" r="9" fill="#f9dc8c"/><circle cx="157" cy="210" r="8" fill="#f9dc8c"/></g>
<g stroke="#c9b38b" stroke-width="1.2"><path d="M44 205V223M35 214H53M157 202V218M149 210H165"/></g>
<path d="M-10 300V262C40 252 80 266 100 268C130 270 170 254 210 262V300Z" fill="#2f5d34"/>
<path d="M78 259Q100 254 122 259L124 265Q100 260 76 265Z" fill="#b8a27a"/>
<path d="M90 265C78 273 58 277 30 281C14 283 2 285 -10 287V295C6 293 18 291 34 289C66 285 90 278 108 265Z" fill="#dccb9e"/>
${flowers}
</symbol>`
}

// The Hobbit: The Desolation of Smaug. The dragon's golden eye among red scales, with treasure below.
function hobbit2() {
  let scales = ''
  for (let y = 84, row = 0; y <= 300; y += 10, row++) {
    for (let x = (row % 2 ? -7 : 0) - 7; x <= 200; x += 14) {
      const d = Math.hypot(x + 7 - 100, y - 182)
      scales += `<path d="M${x} ${y}a7 7 0 0 0 14 0" opacity="${n(Math.max(0.12, 0.85 - d / 140))}"/>`
    }
  }
  let fibres = ''
  for (let k = 0; k < 36; k++) {
    const a = (k / 36) * 2 * Math.PI
    fibres += `M${n(100 + 8 * Math.cos(a))} ${n(182 + 8 * Math.sin(a))}L${n(100 + 44 * Math.cos(a))} ${n(182 + 44 * Math.sin(a))}`
  }
  // Treasure pile: coins sit on top of the pile; the dark strip at the very bottom stays clear for the director's name.
  const rnd = random(19)
  let gold = ''
  for (let i = 0; i < 46; i++) {
    const x = rnd() * 200
    const top = 266 + 12 * ((x - 100) / 110) ** 2
    gold += `<ellipse cx="${n(x)}" cy="${n(top + 1 + rnd() * 8)}" rx="${n(1.6 + rnd() * 1.6)}" ry="${n(0.7 + rnd() * 0.6)}" opacity="${n(0.5 + rnd() * 0.5)}"/>`
  }
  return `<symbol id="art-hobbit2" viewBox="0 0 200 300"><defs>
<radialGradient id="art-hobbit2-g" gradientUnits="userSpaceOnUse" cx="100" cy="182" r="120"><stop offset="0" stop-color="#8a1f10"/><stop offset="1" stop-color="#1c0605"/></radialGradient>
<radialGradient id="art-hobbit2-i" gradientUnits="userSpaceOnUse" cx="100" cy="182" r="46"><stop offset="0" stop-color="#fff4c4"/><stop offset=".32" stop-color="#f7c650"/><stop offset=".78" stop-color="#e2672b"/><stop offset="1" stop-color="#8a240f"/></radialGradient>
<clipPath id="art-hobbit2-c"><path d="M42 182Q100 132 158 182Q100 232 42 182Z"/></clipPath>
</defs>
<rect width="200" height="300" fill="url(#art-hobbit2-g)"/>
<g fill="none" stroke="#4d120a" stroke-width="1.1">${scales}</g>
<path d="M28 182Q100 116 172 182Q100 248 28 182Z" fill="#120302"/>
<path d="M28 182Q100 116 172 182" fill="none" stroke="#a3301a" stroke-width="1.6"/>
<path d="M42 182Q100 132 158 182Q100 232 42 182Z" fill="url(#art-hobbit2-i)"/>
<g clip-path="url(#art-hobbit2-c)"><path d="${fibres}" stroke="#a8370f" stroke-width=".7" opacity=".45"/><ellipse cx="100" cy="182" rx="5.6" ry="34" fill="#120302"/></g>
<ellipse cx="86" cy="168" rx="5.4" ry="2.6" fill="#fffbe8" opacity=".85" transform="rotate(-20 86 168)"/>
<path d="M-10 300V278C30 268 60 274 100 266C140 274 170 268 210 278V300Z" fill="#3a1408"/>
<g fill="#f2b544">${gold}</g><path d="M-10 300V284C40 280 160 280 210 284V300Z" fill="#1c0605"/>
</symbol>`
}

// The Hobbit: The Battle of the Five Armies. The Lonely Mountain with light at its gate, eagles above and the five armies' banners below.
function hobbit3() {
  const rnd = random(5)
  let spears = ''
  for (let x = 2; x <= 198; x += 3.1) spears += `M${n(x)} 274V${n(262 - rnd() * 8)}`
  const bird = (x: number, y: number, s: number) => `M${n(x - 6 * s)} ${y}Q${n(x - 3 * s)} ${n(y - 3.4 * s)} ${x} ${y}Q${n(x + 3 * s)} ${n(y - 3.4 * s)} ${n(x + 6 * s)} ${y}`
  const birds = [bird(40, 112, 1.2), bird(64, 98, 0.9), bird(150, 104, 1.3), bird(172, 124, 0.9), bird(126, 90, 0.8)].join('')
  const banners = ['#e6b450', '#7fa36a', '#c0412a', '#3a3f4a', '#ece4d2']
    .map((c, i) => {
      const x = 30 + i * 35
      return `<path d="M${x} 274V244" stroke="#0b101b" stroke-width="1.1"/><path d="M${x} 244h10l-3.4 4.5l3.4 4.5h-10z" fill="${c}"/>`
    })
    .join('')
  return `<symbol id="art-hobbit3" viewBox="0 0 200 300"><defs>
<linearGradient id="art-hobbit3-s" gradientUnits="userSpaceOnUse" x1="0" y1="64" x2="0" y2="266"><stop offset="0" stop-color="#162036"/><stop offset=".45" stop-color="#3b4c6e"/><stop offset=".84" stop-color="#c26b3e"/><stop offset="1" stop-color="#eaa45d"/></linearGradient>
<radialGradient id="art-hobbit3-g" gradientUnits="userSpaceOnUse" cx="100" cy="238" r="96"><stop offset="0" stop-color="#ffc27a" stop-opacity=".55"/><stop offset="1" stop-color="#ffc27a" stop-opacity="0"/></radialGradient>
</defs>
<rect width="200" height="300" fill="url(#art-hobbit3-s)"/><rect width="200" height="300" fill="url(#art-hobbit3-g)"/>
${halftone({ x0: 0, x1: 200, y0: 150, y1: 240, step: 5, r0: 0.25, r1: 1.3, fill: '#162036', opacity: 0.25 })}
<path d="${birds}" fill="none" stroke="#121a29" stroke-width="1.5" stroke-linecap="round"/>
<path d="M6 266L58 196L68 200L84 172L92 176L104 134L114 168L122 162L142 196L150 192L196 266Z" fill="#121a29"/>
<path d="M104 134L97 156L103 151L107 160L114 168ZM84 172L79 184L86 181ZM122 162L127 173L120 170Z" fill="#dfe7f1" opacity=".9"/>
<circle cx="100" cy="258" r="14" fill="#ffb34a" opacity=".25"/><path d="M95 266V252Q100 245 105 252V266Z" fill="#f2b544"/>
<path d="M0 270C50 264 150 268 200 264V300H0Z" fill="#0b101b"/>
<path d="${spears}" stroke="#0b101b" stroke-width=".7"/>
${banners}
</symbol>`
}

const ART = [dune(), dune2(), lotr2(), lotr3(), hobbit1(), hobbit2(), hobbit3()]
export const EXTRA_SPRITE = `<svg width="0" height="0" style="position:absolute" aria-hidden="true" focusable="false">${ART.join('').replace(/\n/g, '')}</svg>`

export const EXTRA_TITLES: SampleTitle[] = [
  {
    id: 'dune',
    kind: 'movie',
    t: 'Dune',
    y: 2021,
    d: 'Denis Villeneuve',
    ts: 'wide',
    g: ['Bilim kurgu', 'Macera'],
    pal: { bg: '#45220f', surface: '#8b4422', tint: '#efb978', fg: '#fcf2dc', paper: '#efe2c6', accent: '#d9773f', ink: '#8b5a36', title: '#3a1d0f' },
    log: {
      tr: "Genç Paul Atreides ailesiyle birlikte evrenin en değerli maddesinin çıkarıldığı çöl gezegeni Arrakis'e gelir ve kendini büyük bir ihanetin ortasında bulur.",
      en: 'Young Paul Atreides arrives with his family on Arrakis, the desert planet that yields the most valuable substance in the universe, and is caught in a great betrayal.',
    },
    art: true,
  },
  {
    id: 'dune2',
    kind: 'movie',
    t: 'Dune: Part Two',
    pt: 'Dune',
    ps: 'PART TWO · 2024',
    y: 2024,
    d: 'Denis Villeneuve',
    ts: 'wide',
    g: ['Bilim kurgu', 'Macera'],
    pal: { bg: '#100403', surface: '#2a0f08', tint: '#f2662c', fg: '#f6dcc8', paper: '#100403', accent: '#f2662c', ink: '#b8573a', title: '#f2662c' },
    log: {
      tr: 'Paul Atreides, ailesini yok eden imparatorluğa karşı Fremenlerle birleşir; ama hakkındaki kehanet onu kutsal bir savaşın başına itmektedir.',
      en: 'Paul Atreides joins the Fremen against the empire that destroyed his family, while the prophecy around him pushes him toward leading a holy war.',
    },
    art: true,
  },
  {
    id: 'lotr2',
    kind: 'movie',
    t: 'The Lord of the Rings: The Two Towers',
    pt: 'The Two Towers',
    y: 2002,
    d: 'Peter Jackson',
    g: ['Fantastik', 'Macera'],
    pal: { bg: '#0b0d0a', surface: '#1d241c', tint: '#a8b28f', fg: '#e6ead8', paper: '#0b0d0a', accent: '#ff9a3c', ink: '#8f9a7c', title: '#e6b450' },
    log: {
      tr: "Kardeşlik dağılmıştır: Frodo ve Sam Mordor'a ilerlerken Aragorn, Legolas ve Gimli, Rohan halkını Saruman'ın ordusuna karşı savunur.",
      en: "With the Fellowship broken, Frodo and Sam press on toward Mordor while Aragorn, Legolas and Gimli help Rohan stand against Saruman's army.",
    },
    art: true,
  },
  {
    id: 'lotr3',
    kind: 'movie',
    t: 'The Lord of the Rings: The Return of the King',
    pt: 'The Return of the King',
    y: 2003,
    d: 'Peter Jackson',
    g: ['Fantastik', 'Macera'],
    pal: { bg: '#0a0e1a', surface: '#151c2e', tint: '#d9c27a', fg: '#eef0f5', paper: '#0a0e1a', accent: '#d9c27a', ink: '#8a93ab', title: '#e6b450' },
    log: {
      tr: "Frodo ve Sam Hüküm Dağı'na yaklaşırken Aragorn, Sauron'un ordularına karşı Gondor'u savunmak için tahtına sahip çıkar.",
      en: "As Frodo and Sam near Mount Doom, Aragorn claims his throne to defend Gondor against the armies of Sauron.",
    },
    art: true,
  },
  {
    id: 'hobbit1',
    kind: 'movie',
    t: 'The Hobbit: An Unexpected Journey',
    pt: 'An Unexpected Journey',
    y: 2012,
    d: 'Peter Jackson',
    g: ['Fantastik', 'Macera'],
    pal: { bg: '#1f3d24', surface: '#2f5d34', tint: '#e7b54e', fg: '#f6efdc', paper: '#f4ead3', accent: '#3f9a5a', ink: '#8a6a3a', title: '#2f6e42' },
    log: {
      tr: "Bilbo Baggins, büyücü Gandalf ve on üç cüceyle birlikte, bir ejderhanın ele geçirdiği Yalnız Dağ'ı geri almak için evinden ayrılır.",
      en: 'Bilbo Baggins leaves home with the wizard Gandalf and thirteen dwarves to win back the Lonely Mountain from a dragon.',
    },
    art: true,
  },
  {
    id: 'hobbit2',
    kind: 'movie',
    t: 'The Hobbit: The Desolation of Smaug',
    pt: 'The Desolation of Smaug',
    y: 2013,
    d: 'Peter Jackson',
    g: ['Fantastik', 'Macera'],
    pal: { bg: '#1c0605', surface: '#3a0b07', tint: '#f7c650', fg: '#f6e3c8', paper: '#f2e6cf', accent: '#e2672b', ink: '#8a5a3a', title: '#9e2414' },
    log: {
      tr: "Thorin'in topluluğu karanlık ormanı aşıp göl kıyısındaki kasabaya ulaşır; Bilbo dağın derinliklerinde ejderha Smaug'la yüz yüze gelir.",
      en: "Thorin's company crosses the dark forest to reach the town on the lake, and deep inside the mountain Bilbo comes face to face with the dragon Smaug.",
    },
    art: true,
  },
  {
    id: 'hobbit3',
    kind: 'movie',
    t: 'The Hobbit: The Battle of the Five Armies',
    pt: 'The Battle of the Five Armies',
    y: 2014,
    d: 'Peter Jackson',
    g: ['Fantastik', 'Macera'],
    pal: { bg: '#121a29', surface: '#24324a', tint: '#eaa45d', fg: '#eef2f6', paper: '#efe7d9', accent: '#e07a3c', ink: '#6f6a62', title: '#24324a' },
    log: {
      tr: "Smaug'un öfkesi göl kasabasını yakar; Yalnız Dağ'ın hazinesi için cüceler, elfler, insanlar ve orklar aynı savaş alanında karşılaşır.",
      en: "Smaug's fury burns the lake town, and dwarves, elves, men and orcs meet on one battlefield over the treasure of the Lonely Mountain.",
    },
    art: true,
  },
]

// "Recently added" order: titles added on the same day appear in this order.
export const EXTRA_ADDED: Record<string, string> = {
  dune2: '2026-11-02',
  lotr3: '2026-11-02',
  hobbit2: '2026-11-02',
  dune: '2026-11-02',
  lotr2: '2026-11-02',
  hobbit1: '2026-11-02',
  hobbit3: '2026-11-02',
}

// Turkish release titles. The sample catalog shows titles under their original names; search also matches these
// ("yüzüklerin efendisi", "çöl gezegeni", "denizin dişleri"). With TMDB, Turkish titles are searched anyway.
export const EXTRA_AKA: Record<string, string[]> = {
  lotr: ['Yüzüklerin Efendisi: Yüzük Kardeşliği'],
  lotr2: ['Yüzüklerin Efendisi: İki Kule'],
  lotr3: ['Yüzüklerin Efendisi: Kralın Dönüşü'],
  hobbit1: ['Hobbit: Beklenmedik Yolculuk'],
  hobbit2: ["Hobbit: Smaug'un Çorak Toprakları"],
  hobbit3: ['Hobbit: Beş Ordunun Savaşı'],
  dune: ['Dune: Çöl Gezegeni'],
  dune2: ['Dune: Çöl Gezegeni Bölüm İki'],
  jaws: ['Denizin Dişleri'],
  psycho: ['Sapık'],
  shining: ['Cinnet'],
  alien: ['Yaratık'],
  lambs: ['Kuzuların Sessizliği'],
  se7en: ['Yedi'],
  rearwindow: ['Arka Pencere'],
  halloween: ['Cadılar Bayramı'],
  getout: ['Kapan'],
  bladerunner: ['Bıçak Sırtı'],
  odyssey: ['2001: Bir Uzay Destanı'],
  ce3k: ['Üçüncü Türden Yakınlaşmalar'],
  bttf: ['Geleceğe Dönüş'],
  interstellar: ['Yıldızlararası'],
  starwars: ['Yıldız Savaşları'],
  t2: ['Terminatör 2: Mahşer Günü'],
  inception: ['Başlangıç'],
  raiders: ['Kutsal Hazine Avcıları'],
  spirited: ['Ruhların Kaçışı'],
  godfather: ['Baba'],
  pulp: ['Ucuz Roman'],
  fightclub: ['Dövüş Kulübü'],
  shawshank: ['Esaretin Bedeli'],
  taxi: ['Taksi Şoförü'],
  parasite: ['Parazit'],
  goodfellas: ['Sıkı Dostlar'],
  got: ['Taht Oyunları'],
  xfiles: ['Gizli Dosyalar'],
}
