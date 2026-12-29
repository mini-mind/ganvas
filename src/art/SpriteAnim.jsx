import React, { useEffect, useState } from 'react'

// Sprite sheet 帧动画播放器：anim {sheet, fw, fh, frames, fps}
// 假设帧为方形格（fw≈fh），按 size 等比缩放，pixelated 渲染保持像素感
export default function SpriteAnim({ anim, size = 44, dim = false, className = '', onClick, style }) {
  const { sheet, frames = 4, fps = 8 } = anim || {}
  const [f, setF] = useState(0)
  useEffect(() => {
    setF(0)
    const t = setInterval(() => setF((v) => (v + 1) % frames), Math.max(60, 1000 / (fps || 8)))
    return () => clearInterval(t)
  }, [sheet, frames, fps])
  if (!anim?.sheet) return null
  return (
    <div
      className={className}
      onClick={onClick}
      style={{
        width: size,
        height: size,
        backgroundImage: `url(${sheet})`,
        backgroundSize: `${size * frames}px ${size}px`,
        backgroundPosition: `-${f * size}px 0px`,
        backgroundRepeat: 'no-repeat',
        imageRendering: 'pixelated',
        opacity: dim ? 0.55 : 1,
        transition: 'opacity .15s',
        cursor: onClick ? 'pointer' : 'default',
        ...style,
      }}
    />
  )
}
