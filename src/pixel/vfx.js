// 程序化特效：类型 → 8 帧单行 sprite sheet
import { mulberry } from './sprite.js'

export const VFX = { 火球: 'fireball', 斩击: 'slash', 冰霜: 'ice', 雷电: 'thunder', 治愈: 'heal', 爆炸: 'explosion' }
const C = 32
const keyOf = (obj, v) => Object.keys(obj).find((k) => obj[k] === v) || v

function draw(ctx, kind, t, sp) {
  const R = (x, y, w, h, c) => { ctx.fillStyle = c; ctx.fillRect(x | 0, y | 0, Math.max(1, Math.round(w)), Math.max(1, Math.round(h))) }
  const circ = (cx, cy, rad, c) => { for (let dy = -rad; dy <= rad; dy++) { const w = Math.round(Math.sqrt(Math.max(0, rad * rad - dy * dy))); if (w) R(cx - w, cy + dy, 2 * w, 1, c) } }
  const cx = 16, cy = 16
  if (kind === 'fireball') {
    const rad = 3 + t * 9
    circ(cx, cy, rad, t > 0.8 ? `rgba(255,90,40,${1 - (t - 0.8) * 5})` : '#ff5a28')
    circ(cx, cy, rad * 0.72, '#ff9a2e'); circ(cx, cy, rad * 0.42, '#ffe36b'); if (t < 0.5) circ(cx, cy, rad * 0.2, '#fff8d0')
    sp.forEach((s, i) => { const d = 6 + t * (8 + s.d * 6); R(cx + Math.cos(s.a) * d, cy + Math.sin(s.a) * d, 1 + (1 - t), 1 + (1 - t), i % 2 ? '#ffd66b' : '#ff7a2e') })
  }
  if (kind === 'slash') {
    const a0 = -2.2 + t * 3.2, len = 0.5 + t * 0.9
    for (let k = 0; k < 24; k++) {
      const a = a0 - k * 0.07 * len, rad = 12 - k * 0.08, al = 1 - k / 24
      R(cx + Math.cos(a) * rad, cy + Math.sin(a) * rad, k < 4 ? 3 : 2, k < 4 ? 3 : 2, k < 3 ? '#ffffff' : `rgba(120,200,255,${al * (1 - t * 0.5)})`)
    }
  }
  if (kind === 'ice') {
    const L = 4 + t * 11
    for (let i = 0; i < 6; i++) { const a = (i * Math.PI) / 3 + 0.3; for (let d = 2; d < L; d++) R(cx + Math.cos(a) * d, cy + Math.sin(a) * d, 1, 1, d > L - 3 ? '#ffffff' : d > L * 0.5 ? '#9ad8ff' : '#4aa8f0') }
    circ(cx, cy, 3 - t * 2, '#dff4ff')
  }
  if (kind === 'thunder') {
    if (t < 0.15) R(0, 0, 32, 32, 'rgba(255,255,200,0.35)')
    let x = 14 + (sp[0].a > 3 ? 4 : 0), y = 0
    while (y < 26) { const h = 2 + Math.floor(Math.random() * 3); R(x, y, 2, h, '#fff27a'); R(x + 1, y, 1, h, '#ffffff'); y += h; x += Math.random() < 0.5 ? -3 : 3; x = Math.max(8, Math.min(22, x)) }
    if (t < 0.3) circ(x, y + 2, 4, '#fff8b0')
    if (t < 0.15) circ(x, y + 2, 7, 'rgba(255,240,140,0.5)')
  }
  if (kind === 'heal') {
    const rad = 2 + t * 12
    for (let a = 0; a < Math.PI * 2; a += 0.12) R(cx + Math.cos(a) * rad, cy + Math.sin(a) * rad * 0.6 + 6, 2, 2, `rgba(110,230,140,${1 - t})`)
    sp.slice(0, 6).forEach((s, i) => { const d = 4 + (1 - t) * 10, yy = cy + 8 - ((t * 14 + i * 4) % 20); R(cx + Math.cos(s.a) * d, yy, 1, 1, '#c8ffd6'); R(cx + Math.cos(s.a) * d - 1, yy, 3, 1, '#7ae69a'); R(cx + Math.cos(s.a) * d, yy - 1, 1, 3, '#7ae69a') })
    if (t < 0.3) circ(cx, cy, 4 * (1 - t), '#b0ffd0')
  }
  if (kind === 'explosion') {
    const rad = 4 + t * 11
    if (t < 0.35) { circ(cx, cy, rad, '#ff7a2e'); circ(cx, cy, rad * 0.7, '#ffd66b'); circ(cx, cy, rad * 0.4, '#fff8d0') }
    else {
      const k = (t - 0.35) / 0.65
      sp.slice(0, 7).forEach((s, i) => { const d = 4 + k * 10 * s.d; circ(cx + Math.cos(s.a) * d, cy + Math.sin(s.a) * d, 4 - k * 2, `rgba(${i % 2 ? '90,90,100' : '140,140,150'},${1 - k})`) })
      if (t < 0.55) circ(cx, cy, rad * 0.5, `rgba(255,120,40,${1 - (t - 0.35) * 5})`)
    }
  }
}

export function vfxCanvas(kind, { frames = 8, scale = 3, seed = 1 } = {}) {
  const cell = C * scale
  const c = document.createElement('canvas')
  c.width = cell * frames; c.height = cell
  const ctx = c.getContext('2d')
  ctx.imageSmoothingEnabled = false
  const r = mulberry(seed)
  const sp = Array.from({ length: 10 }, () => ({ a: r() * Math.PI * 2, d: 0.5 + r() }))
  for (let f = 0; f < frames; f++) {
    const fr = document.createElement('canvas')
    fr.width = fr.height = C
    draw(fr.getContext('2d'), kind, f / (frames - 1), sp)
    ctx.drawImage(fr, f * cell, 0, cell, cell)
  }
  return c
}

export const VFX_FRAME = { fw: 96, fh: 96, cols: 8, rows: 1, fps: 10 }

export function describeVfx(kind) {
  return keyOf(VFX, kind)
}

const EN = { fireball: 'fireball', slash: 'sword slash', ice: 'ice shards', thunder: 'lightning bolt', heal: 'healing aura', explosion: 'explosion' }
export function vfxPrompt(kind, styleName = '16-bit farm RPG style') {
  return `pixel art VFX sprite sheet, ${EN[kind] || 'magic'} effect, 8 frames in a single row, 32x32 cells, ${styleName}, transparent background, no text`
}
