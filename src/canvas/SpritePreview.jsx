import React, { useEffect, useState } from 'react'

// 素材版本 → 卡片缩略动画（程序化版本按帧参数步进；上传图原样显示）
export default function SpritePreview({ version, kind, width, height, fps, style }) {
  const [f, setF] = useState(0)
  const fr = version?.frame
  const animate = version && version.gen !== 'upload' && fr && fr.cols > 1
  useEffect(() => {
    if (!animate) return
    const t = setInterval(() => setF((x) => x + 1), 1000 / (fps || fr.fps || 8))
    return () => clearInterval(t)
  }, [animate, version?.src, fps])
  const base = { width, height, imageRendering: 'pixelated', backgroundRepeat: 'no-repeat', flex: 'none', ...style }
  if (!version?.src) return <div style={base} />
  if (!animate) return <div style={{ ...base, backgroundImage: `url(${version.src})`, backgroundSize: 'contain', backgroundPosition: 'center' }} />
  let scale, cols, rows, col, row
  if (kind === 'vfx') {
    scale = height / fr.fh
    col = f % Math.max(1, fr.cols - 2)
    row = 0
    cols = 3
    rows = 1
  } else {
    scale = width / fr.fw
    col = [1, 0, 2, 0][f % 4]
    row = 0
    cols = fr.cols
    rows = fr.rows
  }
  const cw = fr.fw * scale, ch = fr.fh * scale
  return <div style={{ ...base, backgroundImage: `url(${version.src})`, backgroundSize: `${fr.fw * fr.cols * scale}px ${fr.fh * fr.rows * scale}px`, backgroundPosition: `-${col * cw}px -${row * ch}px` }} />
}
