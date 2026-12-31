// 程序化场景：主题 × 时段 → 256×144 像素背景 + 20×12 逻辑网格
import { mulberry, shade } from './sprite.js'

export const THEMES = { 村庄: 'village', 森林: 'forest', 洞窟: 'cave', 雪原: 'snow', 沙漠: 'desert', 城镇: 'town' }
export const TIMES = { 白天: 'day', 黄昏: 'sunset', 夜晚: 'night' }

const W = 256, H = 144, T = 16, HORIZON = 64

const PAL = {
  day: { sky: ['#4fa8e8', '#6fbcf2', '#93d0f8', '#bfe4ff'], path: '#d9b98a', tint: null },
  sunset: { sky: ['#ff8e5e', '#ff6f7d', '#d9609a', '#7a4a8a'], path: '#d4a878', tint: 'rgba(255,120,60,0.12)' },
  night: { sky: ['#0a1030', '#121c46', '#1a2a5e', '#243a78'], path: '#9a8a6a', tint: 'rgba(10,20,60,0.24)' },
}
const GROUND = {
  village: { g: '#5cb85c', g2: '#54ad54' }, forest: { g: '#4a9a4a', g2: '#428e42' }, cave: { g: '#3c3c4c', g2: '#343442' },
  snow: { g: '#eef3f8', g2: '#e3ebf3' }, desert: { g: '#e8c878', g2: '#dfbd6c' }, town: { g: '#8a8a96', g2: '#7e7e8a' },
}

function skyFor(theme, time) {
  if (theme === 'cave') return ['#14141c', '#181824', '#1c1c2a', '#202030']
  if (theme === 'snow') return time === 'night' ? PAL.night.sky : ['#9ec4e4', '#bcd8ee', '#d8e8f6', '#eef6fc']
  if (theme === 'desert') return time === 'night' ? PAL.night.sky : time === 'sunset' ? ['#ff9a4a', '#ff7a5a', '#d95a7a', '#8a4a7a'] : ['#f0c080', '#f5cf95', '#fadfb0', '#ffe9c4']
  return PAL[time].sky
}

export function sceneParams(theme = 'village', time = 'day', density = 1, seed = 1) {
  return { theme, time, density, seed }
}

const keyOf = (obj, v) => Object.keys(obj).find((k) => obj[k] === v) || v

export function drawScene(ctx, p) {
  const R = (x, y, w, h, c) => { ctx.fillStyle = c; ctx.fillRect(x | 0, y | 0, Math.ceil(w), Math.ceil(h)) }
  const circ = (cx, cy, rad, c) => { for (let dy = -rad; dy <= rad; dy++) { const w = Math.round(Math.sqrt(Math.max(0, rad * rad - dy * dy))); if (w) R(cx - w, cy + dy, 2 * w, 1, c) } }
  const r = mulberry(p.seed || 1)
  const theme = p.theme, time = p.time || 'day', density = p.density ?? 1
  const sky = skyFor(theme, time), g = GROUND[theme] || GROUND.village
  const lit = time === 'night' || time === 'sunset'

  const tree = (x, y) => { R(x, y - 10, 6, 10, '#6b4226'); R(x, y - 10, 2, 10, '#5a3620'); R(x - 6, y - 28, 18, 18, '#2e8b3d'); R(x - 4, y - 34, 14, 10, '#3cb054'); R(x - 2, y - 38, 8, 6, '#4fc464'); R(x - 6, y - 14, 18, 4, '#267a34') }
  const pine = (x, y) => { R(x + 5, y - 8, 6, 8, '#5a3620'); R(x, y - 20, 16, 12, '#1f6a3a'); R(x + 2, y - 28, 12, 8, '#267a46'); R(x + 4, y - 36, 8, 8, '#2e8a50'); R(x + 2, y - 27, 12, 3, '#f0f6fc'); R(x + 4, y - 36, 8, 3, '#f0f6fc') }
  const house = (x, y, w = 48, h = 30, wall = '#d9b38c', roof = '#b5452f') => {
    R(x, y - h, w, h, wall); R(x, y - h, w, 4, shade(wall, -0.15))
    for (let i = 0; i < 14; i++) R(x - 4 + i, y - h - 14 + i, w + 8 - 2 * i, 1, i % 2 ? roof : shade(roof, -0.12))
    R(x + w / 2 - 6, y - 12, 12, 12, '#6b4226'); R(x + w / 2 + 2, y - 7, 2, 2, '#e8c15a')
    const wc = lit ? '#ffd66b' : '#8ad0f0'
    R(x + 6, y - h + 10, 10, 8, wc); R(x + w - 16, y - h + 10, 10, 8, wc)
    R(x + 10, y - h + 10, 2, 8, '#5a3620'); R(x + 6, y - h + 13, 10, 2, '#5a3620'); R(x + w - 12, y - h + 10, 2, 8, '#5a3620'); R(x + w - 16, y - h + 13, 10, 2, '#5a3620')
  }
  const building = (x, y, w, h, wall) => {
    R(x, y - h, w, h, wall); R(x + w - 6, y - h, 6, h, shade(wall, -0.2)); R(x, y - h, w, 3, shade(wall, -0.3))
    for (let wy = y - h + 8; wy < y - 14; wy += 12) for (let wx = x + 5; wx < x + w - 12; wx += 11) { R(wx, wy, 7, 7, lit && r() < 0.7 ? '#ffd66b' : '#6a90b0'); R(wx + 3, wy, 1, 7, '#2a2a34') }
    R(x + w / 2 - 5, y - 14, 10, 14, '#3a3a48'); R(x + w / 2 + 2, y - 7, 2, 2, '#e8c15a')
  }
  const cactus = (x, y) => { R(x + 6, y - 28, 8, 28, '#3a8a3a'); R(x + 6, y - 28, 3, 28, '#4aa64a'); R(x, y - 20, 6, 4, '#3a8a3a'); R(x, y - 26, 4, 8, '#3a8a3a'); R(x + 14, y - 16, 6, 4, '#3a8a3a'); R(x + 16, y - 22, 4, 8, '#3a8a3a') }
  const crystal = (x, y, c, glow) => { R(x - 8, y - 36, 32, 36, glow); R(x + 4, y - 24, 8, 24, c); R(x + 6, y - 30, 4, 6, c); R(x + 4, y - 24, 3, 24, shade(c, 0.3)); R(x, y - 12, 4, 12, shade(c, -0.2)); R(x + 12, y - 10, 4, 10, shade(c, -0.2)) }
  const rock = (x, y, s = 1) => { R(x, y - 8 * s, 16 * s, 8 * s, '#8a8a96'); R(x + 2 * s, y - 12 * s, 10 * s, 4 * s, '#9a9aa6'); R(x, y - 4 * s, 16 * s, 4 * s, '#6a6a76') }
  const fence = (x, y, n) => { for (let i = 0; i < n; i++) { R(x + i * 8, y - 12, 3, 12, '#b08a5a'); R(x + i * 8, y - 13, 3, 1, '#8a6a40') } R(x, y - 9, n * 8 - 5, 2, '#c9a070'); R(x, y - 5, n * 8 - 5, 2, '#c9a070') }
  const lamp = (x, y) => { R(x + 3, y - 28, 2, 28, '#3a3a44'); R(x, y - 32, 8, 6, '#3a3a44'); R(x + 2, y - 30, 4, 3, lit ? '#ffd66b' : '#8a8a96'); if (lit) R(x - 8, y - 40, 24, 20, 'rgba(255,214,107,0.16)') }
  const flower = (x, y, c) => { R(x + 2, y - 6, 1, 6, '#3a8a3a'); R(x, y - 8, 5, 3, c); R(x + 2, y - 7, 1, 1, '#ffe9a0') }
  const mushroom = (x, y) => { R(x + 2, y - 5, 3, 5, '#f0e0d0'); R(x, y - 9, 7, 4, '#d8383e'); R(x + 1, y - 8, 1, 1, '#fff'); R(x + 4, y - 7, 1, 1, '#fff') }
  const well = (x, y) => { R(x, y - 14, 24, 14, '#8a8a96'); R(x + 2, y - 12, 20, 10, '#5a5a66'); R(x + 2, y - 12, 20, 4, '#2a4a8a'); R(x + 2, y - 30, 2, 16, '#6b4226'); R(x + 20, y - 30, 2, 16, '#6b4226'); R(x - 2, y - 34, 28, 4, '#b5452f') }
  const snowman = (x, y) => { circ(x + 8, y - 6, 7, '#fff'); circ(x + 8, y - 18, 5, '#fff'); R(x + 5, y - 20, 2, 2, '#1a1a22'); R(x + 9, y - 20, 2, 2, '#1a1a22'); R(x + 8, y - 17, 3, 1, '#f08a2e') }
  const sign = (x, y) => { R(x + 5, y - 16, 2, 16, '#6b4226'); R(x, y - 24, 12, 8, '#b08a5a'); R(x + 2, y - 22, 8, 1, '#5a3620'); R(x + 2, y - 19, 6, 1, '#5a3620') }
  const cloud = (x, y) => { R(x, y, 24, 6, '#fff'); R(x + 4, y - 4, 12, 4, '#fff'); R(x + 2, y + 6, 18, 2, '#e8eef4') }
  const bush = (x, y) => { R(x, y - 8, 20, 8, '#2e8b3d'); R(x + 3, y - 11, 12, 3, '#3cb054'); R(x, y - 3, 20, 3, '#267a34') }

  // 天空
  for (let i = 0; i < 4; i++) R(0, (i * HORIZON) / 4, W, HORIZON / 4, sky[i])
  if (theme !== 'cave') {
    if (time === 'night') for (let i = 0; i < 40; i++) R(r() * W, r() * 50, 1, 1, r() < 0.3 ? '#fff' : '#c9d2ff')
    if (time === 'day') { circ(214, 20, 9, '#ffe27a'); circ(214, 20, 6, '#fff0a8') }
    if (time === 'sunset') { circ(200, 52, 12, '#ffb347'); circ(200, 52, 8, '#ffd27a') }
    if (time === 'night') { circ(214, 20, 8, '#f0f0e0'); circ(217, 18, 7, sky[1]) }
    const nc = theme === 'desert' ? 1 : 3
    for (let i = 0; i < nc; i++) cloud(20 + r() * 200, 10 + r() * 30)
    if (theme === 'desert') { R(0, 48, W, 16, '#d4a860'); circ(60, 60, 24, '#d4a860'); circ(190, 58, 30, '#dcb26a') }
    else if (theme !== 'snow') { R(0, 48, W, 16, shade(g.g, -0.35)); circ(40, 56, 20, shade(g.g, -0.35)); circ(110, 54, 26, shade(g.g, -0.3)); circ(200, 58, 22, shade(g.g, -0.35)) }
    else { R(0, 48, W, 16, '#c8d8e8'); circ(40, 56, 20, '#d0dfee'); circ(110, 54, 26, '#dbe7f3'); circ(200, 58, 22, '#c8d8e8') }
  } else {
    for (let i = 0; i < 10; i++) { const x = i * 26 + r() * 8, len = 8 + r() * 22; for (let j = 0; j < len; j++) R(x + j / 2, j, Math.max(1, 10 - j * 0.5), 1, j % 4 ? '#3a3a4a' : '#2e2e3c') }
  }

  // 地面
  R(0, HORIZON, W, H - HORIZON, g.g)
  for (let ty = HORIZON; ty < H; ty += T) for (let tx = 0; tx < W; tx += T) if (((tx + ty) / T) % 2) R(tx, ty, T, T, g.g2)
  for (let i = 0; i < 120; i++) R(r() * W, HORIZON + r() * (H - HORIZON), 1, 1, shade(g.g, -0.25))
  R(0, HORIZON, W, 2, shade(g.g, -0.15))

  // 路径
  const path = theme === 'town' ? '#a0a0ac' : theme === 'cave' ? '#4a4a5c' : PAL[time].path
  for (let y = HORIZON + 16; y < H; y += 2) { const w = 10 + (y - HORIZON) * 0.2; R(124 - w / 2, y, w, 2, path) }
  for (let i = 0; i < 24; i++) R(116 + r() * 26, HORIZON + 20 + r() * 56, 2, 1, shade(path, -0.15))

  // 主题道具
  if (theme === 'village') {
    house(24, 98); house(176, 100, 56, 34, '#e3c09a', '#3e6fa8'); well(52, 126); fence(146, 128, 6); lamp(116, 100); sign(136, 112)
    for (let i = 0; i < 3 * density; i++) tree(10 + r() * 230, 76 + r() * 12)
    for (let i = 0; i < 14; i++) flower(r() * W, HORIZON + 20 + r() * 56, ['#f28bb8', '#ffd66b', '#ffffff', '#c98af0'][i % 4])
  }
  if (theme === 'forest') {
    const pts = Array.from({ length: Math.round(11 * density) }, () => [r() * 230, 80 + r() * 60]).sort((a, b) => a[1] - b[1])
    pts.forEach(([x, y]) => (Math.abs(x - 124) > 26 || y < 96 ? tree(x, y) : bush(x, y)))
    for (let i = 0; i < 6; i++) mushroom(r() * W, HORIZON + 24 + r() * 52)
  }
  if (theme === 'cave') {
    const cs = [['#5fe0f0', 'rgba(95,224,240,0.1)'], ['#c98af0', 'rgba(201,138,240,0.1)'], ['#5fe0f0', 'rgba(95,224,240,0.1)'], ['#7af0b0', 'rgba(122,240,176,0.1)']]
    for (let i = 0; i < 6; i++) crystal(16 + r() * 220, 76 + r() * 60, ...cs[i % 4])
    for (let i = 0; i < 4; i++) rock(20 + r() * 210, 90 + r() * 50, 1 + (i % 2) * 0.5)
    for (let i = 0; i < 2; i++) R(40 + r() * 160, 100 + r() * 30, 26, 10, '#2a4a8a')
  }
  if (theme === 'snow') {
    const pts = Array.from({ length: Math.round(8 * density) }, () => [r() * 230, 80 + r() * 58]).sort((a, b) => a[1] - b[1])
    pts.forEach(([x, y]) => (Math.abs(x - 124) > 30 || y < 96 ? pine(x, y) : null))
    snowman(170, 120); for (let i = 0; i < 3; i++) R(30 + r() * 200, 90 + r() * 40, 18, 8, '#cfe4f5')
  }
  if (theme === 'desert') {
    for (let i = 0; i < 4; i++) cactus(20 + r() * 210, 84 + r() * 52)
    for (let i = 0; i < 3; i++) rock(30 + r() * 200, 100 + r() * 36, 1 + (i % 2))
    for (let i = 0; i < 5; i++) R(20 + r() * 200, 80 + r() * 56, 30, 2, '#d4a860')
  }
  if (theme === 'town') {
    building(12, 92, 56, 50, '#c9746a'); building(80, 86, 50, 44, '#7a8aa0'); building(180, 96, 60, 54, '#b89a6a')
    lamp(150, 112); sign(160, 126); for (let i = 0; i < 3; i++) tree(20 + r() * 220, 76 + r() * 10)
  }

  if (theme === 'snow') R(0, 0, W, H, 'rgba(200,220,255,0.08)')
  const tint = PAL[time].tint
  if (tint && theme !== 'cave') R(0, 0, W, H, tint)
}

export function sceneCanvas(p, scale = 3) {
  const base = document.createElement('canvas')
  base.width = W; base.height = H
  drawScene(base.getContext('2d'), p)
  const out = document.createElement('canvas')
  out.width = W * scale; out.height = H * scale
  const ctx = out.getContext('2d')
  ctx.imageSmoothingEnabled = false
  ctx.drawImage(base, 0, 0, out.width, out.height)
  return out
}

const BLOCKS = {
  village: [[2, 2, 4, 2], [14, 2, 4, 2], [3, 7, 2, 1], [10, 7, 1, 1]], forest: [[2, 2, 3, 2], [15, 2, 3, 2], [8, 3, 3, 1], [13, 6, 2, 1], [5, 6, 1, 1]],
  cave: [[2, 2, 3, 2], [15, 2, 3, 2], [8, 2, 4, 1], [14, 6, 1, 1]], snow: [[2, 2, 3, 2], [15, 2, 3, 2], [9, 3, 2, 1], [13, 6, 1, 1]],
  desert: [[2, 3, 2, 1], [15, 3, 2, 1], [8, 2, 1, 1], [12, 6, 2, 1]], town: [[2, 1, 5, 3], [13, 1, 5, 3], [8, 2, 2, 1]],
}
export const TRIGGER = { x: 10, y: 8 }
export const HERO_START = { x: 4, y: 8 }
export const NPC_POS = { x: 14, y: 8 }

export function makeTilemap(p) {
  const rows = Array.from({ length: 12 }, () => Array(20).fill('.'))
  for (let x = 0; x < 20; x++) { rows[0][x] = '#'; rows[11][x] = '#' }
  for (let y = 0; y < 12; y++) { rows[y][0] = '#'; rows[y][19] = '#' }
  for (const [x, y, w, h] of BLOCKS[p.theme] || BLOCKS.village) for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) rows[y + j][x + i] = '#'
  return rows.map((r) => r.join(''))
}

export function describeScene(p) {
  return `${keyOf(TIMES, p.time)}的${keyOf(THEMES, p.theme)}`
}

const THEME_EN = { village: 'village', forest: 'forest', cave: 'cave', snow: 'snowfield', desert: 'desert', town: 'town' }
const TIME_EN = { day: 'daytime', sunset: 'sunset', night: 'night' }
export function scenePrompt(p, styleName = '16-bit farm RPG style') {
  return `pixel art game background, top-down RPG ${THEME_EN[p.theme] || 'village'} at ${TIME_EN[p.time] || 'daytime'}, ${styleName}, 256x144, clean tiles, no characters, no text, no UI`
}
