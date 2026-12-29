import LZString from 'lz-string'

// 纯前端分享：游戏数据压缩进 URL hash，零后端依赖
export function encodeGame(game) {
  return LZString.compressToEncodedURIComponent(JSON.stringify(game))
}

export function decodeGame(code) {
  try {
    const json = LZString.decompressFromEncodedURIComponent(code)
    return json ? JSON.parse(json) : null
  } catch {
    return null
  }
}

export function shareURL(game) {
  return `${location.origin}${location.pathname}#g=${encodeGame(game)}`
}

export function gameFromHash() {
  const m = location.hash.match(/#g=(.+)/)
  return m ? decodeGame(m[1]) : null
}
