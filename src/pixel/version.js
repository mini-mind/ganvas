// 版本 = 一次生成的结果。程序化版本只存参数，分享时可去掉图片按参数重建。
import { walkSheetCanvas, portraitCanvas, charPrompt } from './sprite.js'
import { sceneCanvas, scenePrompt } from './scene.js'
import { vfxCanvas, vfxPrompt, VFX_FRAME } from './vfx.js'
import { styleCanvas, STYLES } from './style.js'

export const uid = (p = 'v_') => p + Math.random().toString(36).slice(2, 8)

export function buildVersion(kind, params, style = 'farm', seed = Math.floor(Math.random() * 1e6)) {
  const t = Date.now()
  if (kind === 'character') {
    return { id: uid(), gen: 'char', params, style, seed, src: styleCanvas(walkSheetCanvas(params, 4), style).toDataURL('image/png'), portrait: styleCanvas(portraitCanvas(params, 6), style).toDataURL('image/png'), frame: { fw: 64, fh: 64, cols: 3, rows: 3, fps: 6 }, t }
  }
  if (kind === 'scene') {
    const p = { ...params, seed }
    return { id: uid(), gen: 'scene', params: p, style, src: styleCanvas(sceneCanvas(p, 3), style).toDataURL('image/png'), t }
  }
  return { id: uid(), gen: 'vfx', params, style, seed, src: styleCanvas(vfxCanvas(params.kind, { seed }), style).toDataURL('image/png'), frame: VFX_FRAME, t }
}

export function uploadVersion(src) {
  return { id: uid(), gen: 'upload', src, t: Date.now() }
}

// 分享链接里不带程序化图片，打开时按参数重建
export function isProcedural(v) {
  return v.gen === 'char' || v.gen === 'scene' || v.gen === 'vfx'
}

export function rebuildVersion(v) {
  if (v.gen === 'char') {
    return { ...v, src: styleCanvas(walkSheetCanvas(v.params, 4), v.style).toDataURL('image/png'), portrait: styleCanvas(portraitCanvas(v.params, 6), v.style).toDataURL('image/png') }
  }
  if (v.gen === 'scene') return { ...v, src: styleCanvas(sceneCanvas(v.params, 3), v.style).toDataURL('image/png') }
  if (v.gen === 'vfx') return { ...v, src: styleCanvas(vfxCanvas(v.params.kind, { seed: v.seed }), v.style).toDataURL('image/png') }
  return v
}

export function promptFor(kind, params, style = 'farm') {
  const sp = STYLES[style]?.prompt || STYLES.farm.prompt
  if (kind === 'character') return charPrompt(params, sp)
  if (kind === 'scene') return scenePrompt(params, sp)
  return vfxPrompt(params.kind, sp)
}

// 当前选中版本的图（统一出口）
export function versionSrc(node) {
  const v = node.data.versions[node.data.sel]
  if (!v) return null
  return node.data.kind === 'character' ? v.portrait || v.src : v.src
}
