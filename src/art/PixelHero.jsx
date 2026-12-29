import React from 'react'

// 8-bit 风主角（rect 拼装，无素材依赖）；facing=1 朝右，-1 朝左（镜像）
export default function PixelHero({ facing = 1, size = 40 }) {
  return (
    <svg
      viewBox="0 0 16 20"
      width={size}
      style={{ transform: facing === -1 ? 'scaleX(-1)' : 'none', imageRendering: 'pixelated', display: 'block' }}
      shapeRendering="crispEdges"
    >
      <rect x="4" y="0" width="8" height="2" fill="#3a2a1a" />
      <rect x="3" y="2" width="10" height="4" fill="#f6c9a8" />
      <rect x="3" y="2" width="10" height="1" fill="#3a2a1a" />
      <rect x="4" y="4" width="2" height="1" fill="#2c2c34" />
      <rect x="10" y="4" width="2" height="1" fill="#2c2c34" />
      <rect x="2" y="6" width="12" height="7" fill="#4a6b3a" />
      <rect x="5" y="6" width="6" height="2" fill="#f3f4f8" />
      <rect x="2" y="7" width="12" height="1" fill="#3d5530" />
      <rect x="1" y="6" width="1" height="6" fill="#f6c9a8" />
      <rect x="14" y="6" width="1" height="6" fill="#f6c9a8" />
      <rect x="4" y="13" width="3" height="4" fill="#2e3a4e" />
      <rect x="9" y="13" width="3" height="4" fill="#2e3a4e" />
      <rect x="3" y="17" width="4" height="2" fill="#5a3a2a" />
      <rect x="9" y="17" width="4" height="2" fill="#5a3a2a" />
    </svg>
  )
}
