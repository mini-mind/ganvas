// 画风后处理：对生成结果做像素级调色
export const STYLES = {
  farm: { name: '16-bit 农场风', prompt: '16-bit farm RPG style, bright and saturated, clean pixel clusters' },
  gb: { name: '复古掌机 GB 风', prompt: 'Game Boy 4-shade green palette, retro handheld, dithered' },
  dark: { name: '暗黑地牢风', prompt: 'dark dungeon palette, moody and desaturated, limited colors' },
}
export const STYLE_KEYS = Object.keys(STYLES)

const GB = [[15, 56, 15], [48, 98, 48], [139, 172, 15], [155, 188, 15]]

export function styleCanvas(canvas, style) {
  if (!style || style === 'farm' || !canvas) return canvas
  const ctx = canvas.getContext('2d')
  const { width: w, height: h } = canvas
  const img = ctx.getImageData(0, 0, w, h), d = img.data
  for (let i = 0; i < d.length; i += 4) {
    if (!d[i + 3]) continue
    if (style === 'gb') {
      const lum = 0.299 * d[i] + 0.587 * d[i + 1] + 0.114 * d[i + 2]
      let best = 0, bd = 1e9
      GB.forEach((c, k) => { const dist = Math.abs(lum - (0.299 * c[0] + 0.587 * c[1] + 0.114 * c[2])); if (dist < bd) { bd = dist; best = k } })
      d[i] = GB[best][0]; d[i + 1] = GB[best][1]; d[i + 2] = GB[best][2]
    } else if (style === 'dark') {
      const avg = (d[i] + d[i + 1] + d[i + 2]) / 3
      d[i] = Math.round((d[i] * 0.6 + avg * 0.4) * 0.8)
      d[i + 1] = Math.round((d[i + 1] * 0.6 + avg * 0.4) * 0.8)
      d[i + 2] = Math.round((d[i + 2] * 0.6 + avg * 0.4) * 0.82)
    }
  }
  ctx.putImageData(img, 0, 0)
  return canvas
}
