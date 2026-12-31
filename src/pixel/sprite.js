// 程序化 16×16 四方向行走精灵：参数 → 像素网格 → 行走表 PNG
const N = 16
export const OUT = '#14141c'
const SHOE = '#2a2a34'

export const HAIR = { 黑: '#1c1c26', 棕: '#6b4226', 金: '#e8c15a', 红: '#d0432e', 蓝: '#3b6fe0', 绿: '#3aa655', 紫: '#8a4fd0', 白: '#f0f0f0', 粉: '#f28bb8', 银: '#c9ccd6', 橙: '#f08a2e', 青: '#2ab7c9' }
export const CLOTH = { 红: '#d8383e', 蓝: '#3b6fe0', 绿: '#3aa655', 黄: '#e8c15a', 紫: '#8a4fd0', 白: '#ececec', 黑: '#26262e', 橙: '#f08a2e', 青: '#2ab7c9', 棕: '#6b4226', 粉: '#f28bb8', 灰: '#8a8a96' }
export const SKIN = { 浅: '#f6d4b4', 中: '#e9b98e', 深: '#c98a5e', 古铜: '#8d5a3a' }
export const HAIR_STYLES = { 短发: 'short', 长发: 'long', 马尾: 'ponytail', 光头: 'bald', 竖发: 'spiky' }
export const HATS = { 无: 'none', 鸭舌帽: 'cap', 兜帽: 'hood', 头盔: 'helmet', 王冠: 'crown', 草帽: 'straw' }
export const ITEMS = { 无: 'none', 剑: 'sword', 盾: 'shield', 围巾: 'scarf', 背包: 'backpack', 魔杖: 'wand' }

export function shade(hex, amt) {
  const n = parseInt(hex.slice(1), 16)
  const f = (c) => Math.max(0, Math.min(255, Math.round(amt < 0 ? c * (1 + amt) : c + (255 - c) * amt)))
  return '#' + [f(n >> 16), f((n >> 8) & 255), f(n & 255)].map((v) => v.toString(16).padStart(2, '0')).join('')
}

export function mulberry(seed) {
  let a = seed >>> 0
  return () => {
    a = (a + 0x6d2b79f5) >>> 0
    let t = a
    t = Math.imul(t ^ (t >>> 15), t | 1)
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61)
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

const pick = (r, obj) => obj[Object.keys(obj)[Math.floor(r() * Object.keys(obj).length)]]

export function randomParams(seed = Math.floor(Math.random() * 1e9)) {
  const r = mulberry(seed)
  return {
    skin: pick(r, SKIN), hair: pick(r, HAIR), hairStyle: pick(r, HAIR_STYLES),
    hat: r() < 0.45 ? 'none' : pick(r, HATS), hatColor: pick(r, CLOTH),
    top: pick(r, CLOTH), bottom: pick(r, CLOTH), item: r() < 0.4 ? 'none' : pick(r, ITEMS),
  }
}

export function mutateParams(p, seed = Math.floor(Math.random() * 1e9)) {
  const r = mulberry(seed)
  const q = { ...p }
  const slots = ['hair', 'hairStyle', 'hat', 'top', 'bottom', 'item', 'hatColor']
  const k = slots[Math.floor(r() * slots.length)]
  if (k === 'hat' || k === 'hatColor') q.hat = pick(r, HATS)
  if (k === 'hatColor') q.hatColor = pick(r, CLOTH)
  if (k === 'hair') q.hair = pick(r, HAIR)
  if (k === 'hairStyle') q.hairStyle = pick(r, HAIR_STYLES)
  if (k === 'top') q.top = pick(r, CLOTH)
  if (k === 'bottom') q.bottom = pick(r, CLOTH)
  if (k === 'item') q.item = pick(r, ITEMS)
  return q
}

const keyOf = (obj, v) => Object.keys(obj).find((k) => obj[k] === v) || v
// 提示词用的英文词
export const EN = {
  HAIR: { 黑: 'black', 棕: 'brown', 金: 'blonde', 红: 'red', 蓝: 'blue', 绿: 'green', 紫: 'purple', 白: 'white', 粉: 'pink', 银: 'silver', 橙: 'orange', 青: 'cyan' },
  CLOTH: { 红: 'red', 蓝: 'blue', 绿: 'green', 黄: 'yellow', 紫: 'purple', 白: 'white', 黑: 'black', 橙: 'orange', 青: 'cyan', 棕: 'brown', 粉: 'pink', 灰: 'gray' },
  SKIN: { 浅: 'light', 中: 'medium', 深: 'dark', 古铜: 'tanned' },
  HAIR_STYLES: { 短发: 'short', 长发: 'long', 马尾: 'ponytail', 光头: 'bald', 竖发: 'spiky' },
  HATS: { 鸭舌帽: 'baseball cap', 兜帽: 'hood', 头盔: 'helmet', 王冠: 'crown', 草帽: 'straw hat' },
  ITEMS: { 剑: 'sword', 盾: 'shield', 围巾: 'scarf', 背包: 'backpack', 魔杖: 'wand' },
}

// dir: 0 下 1 上 2 右（左 = 右镜像）；frame: 0 站立 1 迈步A 2 迈步B
export function drawChar(p, dir = 0, frame = 0) {
  const g = Array.from({ length: N }, () => Array(N).fill(null))
  const P = (x, y, w, h, c) => { for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) if (g[y + j]) g[y + j][x + i] = c }
  const hair = HAIR[p.hair] || '#1c1c26', hairD = shade(hair, -0.3)
  const skin = SKIN[p.skin] || '#e9b98e', top = CLOTH[p.top] || '#d8383e', topD = shade(top, -0.22)
  const bot = CLOTH[p.bottom] || '#3b6fe0', botD = shade(bot, -0.22)
  const hatC = p.hat === 'helmet' ? '#b8bec9' : p.hat === 'crown' ? '#e8c15a' : p.hat === 'straw' ? '#e0c070' : CLOTH[p.hatColor] || '#d8383e'
  const side = dir === 2, up = dir === 1
  const style = p.hairStyle || 'short'
  const bob = frame ? -1 : 0

  // 腿
  if (!side) {
    P(5, 13, 2, 2, bot); P(9, 13, 2, 2, bot); P(5, 14, 2, 1, SHOE); P(9, 14, 2, 1, SHOE)
    if (frame === 1) { P(5, 13, 2, 1, SHOE); P(5, 14, 2, 1, null) }
    if (frame === 2) { P(9, 13, 2, 1, SHOE); P(9, 14, 2, 1, null) }
  } else if (frame === 0) {
    P(6, 13, 2, 2, bot); P(8, 13, 2, 2, bot); P(6, 14, 2, 1, SHOE); P(8, 14, 2, 1, SHOE)
  } else {
    P(9, 13, 2, 2, bot); P(9, 14, 2, 1, SHOE); P(5, 13, 2, 1, botD); P(5, 14, 2, 1, SHOE)
  }

  // 身体
  const bx = side ? 5 : 4, bw = side ? 6 : 8
  P(bx, 9 + bob, bw, 4, top); P(bx, 12 + bob, bw, 1, topD)
  if (!side) {
    P(3, 9 + bob, 1, 3, topD); P(12, 9 + bob, 1, 3, topD); P(3, 12 + bob, 1, 1, skin); P(12, 12 + bob, 1, 1, skin)
  } else {
    P(7, 10 + bob, 2, 2, topD); P(7, 12 + bob, 2, 1, skin)
  }

  // 头
  P(4, 2 + bob, 8, 7, skin)
  if (up) {
    if (style !== 'bald') P(4, 2 + bob, 8, 7, hair)
  } else {
    if (style !== 'bald') {
      P(4, 2 + bob, 8, 2, hair)
      if (!side) { P(4, 4 + bob, 1, 2, hair); P(11, 4 + bob, 1, 2, hair); P(5, 4 + bob, 1, 1, hair); P(7, 4 + bob, 1, 1, hair); P(10, 4 + bob, 1, 1, hair) }
      else P(4, 3 + bob, 4, 5, hair)
    }
    if (style === 'long') { if (!side) { P(3, 4 + bob, 1, 6, hair); P(12, 4 + bob, 1, 6, hair) } else P(3, 3 + bob, 2, 8, hair) }
    if (style === 'ponytail') { if (side) P(2, 5 + bob, 2, 6, hairD); else if (up) P(6, 1 + bob, 3, 2, hairD); else P(6, 1 + bob, 3, 1, hairD) }
    if (style === 'spiky') { P(5, 1 + bob, 1, 1, hair); P(8, 1 + bob, 1, 1, hair); P(10, 1 + bob, 1, 1, hair); P(4, 0 + bob, 1, 1, hair) }
    if (style !== 'bald' && side) P(4, 2 + bob, 8, 1, shade(hair, 0.2))
  }

  // 帽子
  if (p.hat === 'cap') { P(4, 1 + bob, 8, 2, hatC); P(4, 3 + bob, 8, 1, shade(hatC, -0.2)); if (!up) P(side ? 10 : 5, 3 + bob, side ? 4 : 7, 1, hatC) }
  if (p.hat === 'hood') { P(3, 1 + bob, 10, 2, hatC); P(3, 3 + bob, 1, 6, hatC); P(12, 3 + bob, 1, 6, hatC); if (up) P(4, 3 + bob, 8, 6, hatC); else P(4, 1 + bob, 8, 1, shade(hatC, 0.15)) }
  if (p.hat === 'helmet') { P(4, 1 + bob, 8, 3, hatC); P(4, 4 + bob, 8, 1, '#7a8090'); P(side ? 9 : 6, 5 + bob, side ? 3 : 4, 1, '#2a2a34') }
  if (p.hat === 'crown') { P(4, 2 + bob, 8, 1, hatC); P(4, 1 + bob, 1, 1, hatC); P(7, 1 + bob, 1, 1, hatC); P(10, 1 + bob, 1, 1, hatC); P(7, 2 + bob, 1, 1, '#d8383e') }
  if (p.hat === 'straw') { P(2, 3 + bob, 12, 1, hatC); P(5, 1 + bob, 6, 2, '#e8c878'); P(5, 2 + bob, 6, 1, '#c9a050') }

  // 眼睛
  if (!up) { const ec = p.eye || '#1a1a22'; if (!side) { P(6, 6 + bob, 1, 1, ec); P(9, 6 + bob, 1, 1, ec) } else P(10, 6 + bob, 1, 1, ec) }

  // 道具
  if (p.item === 'sword') { if (side) { P(12, 7 + bob, 1, 5, '#d0d4dc'); P(11, 11 + bob, 3, 1, '#8a5a2a'); P(12, 12 + bob, 1, 1, '#6b4226') } else { P(13, 8 + bob, 1, 5, '#d0d4dc'); P(12, 12 + bob, 3, 1, '#8a5a2a'); P(13, 13 + bob, 1, 1, '#6b4226') } }
  if (p.item === 'shield') { if (side) { P(5, 9 + bob, 2, 3, '#8a5a2a'); P(5, 10 + bob, 2, 1, '#c9a050') } else { P(3, 9 + bob, 1, 3, '#8a5a2a'); P(12, 9 + bob, 1, 3, '#8a5a2a') } }
  if (p.item === 'scarf') { P(5, 8 + bob, side ? 5 : 6, 1, '#d8383e'); if (side) P(4, 9 + bob, 1, 2, '#b8282e'); else P(11, 9 + bob, 1, 2, '#b8282e') }
  if (p.item === 'backpack') { if (up) P(6, 9 + bob, 4, 3, '#8a5a2a'); else { P(5, 9 + bob, 1, 3, '#6b4226'); P(10, 9 + bob, 1, 3, '#6b4226') } }
  if (p.item === 'wand') { if (side) { P(12, 6 + bob, 1, 6, '#8a5a2a'); P(11, 5 + bob, 3, 1, '#f28bb8') } else { P(13, 7 + bob, 1, 6, '#8a5a2a'); P(12, 6 + bob, 3, 1, '#f28bb8') } }
  return g
}

function gridToCanvas(grid, scale) {
  const base = document.createElement('canvas')
  base.width = base.height = N
  const ctx = base.getContext('2d')
  const img = ctx.createImageData(N, N)
  const at = (x, y) => (x < 0 || y < 0 || x >= N || y >= N) ? null : grid[y][x]
  const hex = (c) => [parseInt(c.slice(1, 3), 16), parseInt(c.slice(3, 5), 16), parseInt(c.slice(5, 7), 16)]
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
    const c = at(x, y) || ((at(x + 1, y) || at(x - 1, y) || at(x, y + 1) || at(x, y - 1)) ? OUT : null)
    if (!c) continue
    const [r, g, b] = hex(c), i = (y * N + x) * 4
    img.data[i] = r; img.data[i + 1] = g; img.data[i + 2] = b; img.data[i + 3] = 255
  }
  ctx.putImageData(img, 0, 0)
  const out = document.createElement('canvas')
  out.width = out.height = N * scale
  const o = out.getContext('2d')
  o.imageSmoothingEnabled = false
  o.drawImage(base, 0, 0, N * scale, N * scale)
  return out
}

// 行走表：3 行（下 / 上 / 右）× 3 列（站 / 迈A / 迈B），返回 canvas
export function walkSheetCanvas(p, scale = 4) {
  const cell = N * scale
  const c = document.createElement('canvas')
  c.width = cell * 3; c.height = cell * 3
  const ctx = c.getContext('2d')
  for (let d = 0; d < 3; d++) for (let f = 0; f < 3; f++) ctx.drawImage(gridToCanvas(drawChar(p, d, f), scale), f * cell, d * cell)
  return c
}

export function portraitCanvas(p, scale = 6) {
  return gridToCanvas(drawChar(p, 0, 0), scale)
}

export function describeParams(p) {
  const s = []
  if (p.hairStyle !== 'bald') s.push(`${keyOf(HAIR, p.hair) || ''}色${keyOf(HAIR_STYLES, p.hairStyle)}`)
  else s.push('光头')
  if (p.hat && p.hat !== 'none') s.push(`戴${keyOf(HATS, p.hat)}${['helmet', 'crown', 'straw'].includes(p.hat) ? '' : `（${keyOf(CLOTH, p.hatColor)}）`}`)
  s.push(`${keyOf(CLOTH, p.top)}上衣`); s.push(`${keyOf(CLOTH, p.bottom)}裤子`)
  if (p.item && p.item !== 'none') s.push(`带${keyOf(ITEMS, p.item)}`)
  return s.join('、')
}

export function charPrompt(p, styleName = '16-bit farm RPG style') {
  const hat = p.hat && p.hat !== 'none' ? `, wearing a ${EN.HATS[keyOf(HATS, p.hat)]} (${EN.CLOTH[keyOf(CLOTH, p.hatColor)] || 'red'})` : ''
  const item = p.item && p.item !== 'none' ? `, carrying a ${EN.ITEMS[keyOf(ITEMS, p.item)]}` : ''
  const hair = p.hairStyle === 'bald' ? 'bald' : `${EN.HAIR[keyOf(HAIR, p.hair)]} ${EN.HAIR_STYLES[keyOf(HAIR_STYLES, p.hairStyle)]} hair`
  return `pixel art overworld character sprite sheet, ${styleName}, 4-direction walk cycle (down/up/left/right), 3 frames each, 16x16 grid, ${hair}${hat}, ${EN.CLOTH[keyOf(CLOTH, p.top)]} shirt, ${EN.CLOTH[keyOf(CLOTH, p.bottom)]} pants${item}, ${EN.SKIN[keyOf(SKIN, p.skin)]} skin, clean 1px dark outline, transparent background, no text`
}
