import React from 'react'
import CharacterSVG from './CharacterSVG.jsx'

// 角色卡立绘统一出口：card.image（用户上传真图，dataURL，零后端）优先，否则参数化 SVG
// 角色卡立绘统一出口：card.image（用户上传，本地压缩）优先，否则参数化 SVG
export default function CardPortrait({ card, expr = 'normal', size = 200, dim = false, className = '', onClick, style }) {
  if (card?.image) {
    return (
      <img
        src={card.image}
        alt={card?.name || '立绘'}
        className={className}
        onClick={onClick}
        style={{ width: size, height: 'auto', display: 'block', opacity: dim ? 0.55 : 1, transition: 'opacity .15s', cursor: onClick ? 'pointer' : 'default', ...style }}
      />
    )
  }
  return (
    <CharacterSVG
      params={card ? { ...card.params, accent: card.accent } : {}}
      expr={expr}
      size={size}
      dim={dim}
      className={className}
      onClick={onClick}
      style={style}
    />
  )
}
