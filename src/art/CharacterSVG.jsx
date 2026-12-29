import React from 'react'

// 参数化立绘生成器：纯前端预置结果，可由真图导入替换（见 CardPortrait）
// params { skin, hair, hairStyle, outfit, accessory } × expr { normal | happy | angry }

const HAIR_STYLES = ['long', 'short', 'twin', 'bun', 'ponytail']
const PALETTE = {
  hair: ['#4a5a8a', '#33363e', '#2e4638', '#7a3550', '#6b4a3a', '#8a6a3a', '#3d6b5e', '#5b4a7a'],
  outfit: ['#5b7cfa', '#4fae7a', '#e26d5a', '#8a63d2', '#d2a24a', '#5a6b7c', '#c25a8a', '#3d6b5e'],
  skin: ['#ffd9c4', '#f6c9a8', '#e8b890'],
  accessory: ['none', 'ribbon', 'glasses', 'headphones', 'hairpin'],
}

function shade(hex, amt) {
  const n = parseInt(hex.slice(1), 16)
  const cl = (v) => Math.max(0, Math.min(255, v))
  const r = cl((n >> 16) + amt), g = cl(((n >> 8) & 255) + amt), b = cl((n & 255) + amt)
  return '#' + ((r << 16) | (g << 8) | b).toString(16).padStart(6, '0')
}

export function randomParams() {
  const pick = (arr) => arr[Math.floor(Math.random() * arr.length)]
  return {
    skin: pick(PALETTE.skin),
    hair: pick(PALETTE.hair),
    hairStyle: pick(HAIR_STYLES),
    outfit: pick(PALETTE.outfit),
    accessory: pick(PALETTE.accessory),
  }
}

export function mutateParams(p) {
  const out = { ...p }
  const fields = ['hair', 'hairStyle', 'outfit', 'accessory', 'skin']
  // 每次变 2-3 个字段：既看得出差异，又像"同一个角色的另一套方案"
  const n = 2 + Math.floor(Math.random() * 2)
  const shuffled = fields.sort(() => Math.random() - 0.5).slice(0, n)
  const cand = randomParams()
  for (const f of shuffled) out[f] = cand[f]
  return out
}

function BackHair({ style, dark }) {
  switch (style) {
    case 'long':
      return <path d="M56 92 Q46 220 72 252 L128 252 Q154 220 144 92 Q128 52 100 52 Q72 52 56 92 Z" fill={dark} />
    case 'twin':
      return (
        <g fill={dark}>
          <path d="M58 92 Q50 190 66 210 Q100 226 134 210 Q150 190 142 92 Q128 52 100 52 Q72 52 58 92 Z" />
          <ellipse cx="38" cy="168" rx="15" ry="40" />
          <ellipse cx="162" cy="168" rx="15" ry="40" />
        </g>
      )
    case 'bun':
      return (
        <g fill={dark}>
          <path d="M58 92 Q50 170 68 190 Q100 206 132 190 Q150 170 142 92 Q128 52 100 52 Q72 52 58 92 Z" />
          <circle cx="100" cy="44" r="17" />
        </g>
      )
    case 'ponytail':
      return (
        <g fill={dark}>
          <path d="M58 92 Q50 170 68 190 Q100 206 132 190 Q150 170 142 92 Q128 52 100 52 Q72 52 58 92 Z" />
          <path d="M140 96 Q176 120 168 190 Q160 226 148 232 Q156 180 144 120 Z" />
        </g>
      )
    default: // short
      return <path d="M56 96 Q50 160 72 172 Q100 184 128 172 Q150 160 144 96 Q128 52 100 52 Q72 52 56 96 Z" fill={dark} />
  }
}

function Face({ expr }) {
  const ink = '#2c2c34'
  const blushOp = expr === 'happy' ? 0.55 : expr === 'normal' ? 0.25 : 0.15
  return (
    <g>
      {/* 腮红 */}
      <ellipse cx="68" cy="128" rx="9" ry="5" fill="#ff9e9e" opacity={blushOp} />
      <ellipse cx="132" cy="128" rx="9" ry="5" fill="#ff9e9e" opacity={blushOp} />
      {/* 眉 */}
      {expr === 'angry' ? (
        <g stroke={ink} strokeWidth="2.5" strokeLinecap="round">
          <line x1="72" y1="99" x2="90" y2="104" />
          <line x1="128" y1="99" x2="110" y2="104" />
        </g>
      ) : (
        <g stroke={ink} strokeWidth="2" strokeLinecap="round" fill="none">
          <path d="M73 100 Q80 96 88 100" />
          <path d="M112 100 Q120 96 127 100" />
        </g>
      )}
      {/* 眼 */}
      {expr === 'happy' ? (
        <g stroke={ink} strokeWidth="2.5" fill="none" strokeLinecap="round">
          <path d="M74 114 Q81 107 88 114" />
          <path d="M112 114 Q119 107 126 114" />
        </g>
      ) : (
        <g>
          <ellipse cx="81" cy="114" rx="5" ry={expr === 'angry' ? 4.5 : 6.5} fill={ink} />
          <ellipse cx="119" cy="114" rx="5" ry={expr === 'angry' ? 4.5 : 6.5} fill={ink} />
          <circle cx="83" cy="111" r="1.6" fill="#fff" />
          <circle cx="121" cy="111" r="1.6" fill="#fff" />
        </g>
      )}
      {/* 嘴 */}
      {expr === 'happy' ? (
        <path d="M91 136 Q100 148 109 136 Q100 141 91 136 Z" fill="#b04a4a" />
      ) : expr === 'angry' ? (
        <line x1="94" y1="139" x2="106" y2="137" stroke={ink} strokeWidth="2.2" strokeLinecap="round" />
      ) : (
        <path d="M93 137 Q100 142 107 137" stroke={ink} strokeWidth="2" fill="none" strokeLinecap="round" />
      )}
    </g>
  )
}

function Accessory({ kind, accent }) {
  switch (kind) {
    case 'ribbon':
      return (
        <g fill={accent}>
          <path d="M126 72 L138 64 L138 78 Z" />
          <path d="M152 72 L140 64 L140 78 Z" />
          <circle cx="139" cy="71" r="4" />
        </g>
      )
    case 'glasses':
      return (
        <g stroke="#e8e8f0" strokeWidth="2" fill="none">
          <circle cx="81" cy="114" r="12" />
          <circle cx="119" cy="114" r="12" />
          <line x1="93" y1="114" x2="107" y2="114" />
        </g>
      )
    case 'headphones':
      return (
        <g>
          <path d="M56 108 Q56 58 100 58 Q144 58 144 108" stroke="#2b2b33" strokeWidth="7" fill="none" />
          <rect x="48" y="100" width="14" height="22" rx="6" fill="#2b2b33" />
          <rect x="138" y="100" width="14" height="22" rx="6" fill="#2b2b33" />
        </g>
      )
    case 'hairpin':
      return <rect x="130" y="74" width="16" height="6" rx="3" fill="#ffd76a" transform="rotate(-18 138 77)" />
    default:
      return null
  }
}

export default function CharacterSVG({ params, expr = 'normal', size = 200, dim = false, className = '', onClick, style }) {
  const { skin, hair, hairStyle, outfit, accessory } = params
  const dark = shade(hair, -24)
  const light = shade(hair, 26)
  return (
    <svg
      viewBox="0 0 200 260"
      width={size}
      className={className}
      onClick={onClick}
      style={{ opacity: dim ? 0.55 : 1, transition: 'opacity .15s', cursor: onClick ? 'pointer' : 'default', ...style }}
    >
      <defs>
        <linearGradient id={`outfit-g-${outfit.slice(1)}-${hairStyle}`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor={shade(outfit, 16)} />
          <stop offset="1" stopColor={shade(outfit, -14)} />
        </linearGradient>
        <radialGradient id={`cheek-g-${skin.slice(1)}`} cx="0.5" cy="0.5" r="0.5">
          <stop offset="0" stopColor="#ffb08a" stopOpacity="0.45" />
          <stop offset="1" stopColor="#ffb08a" stopOpacity="0" />
        </radialGradient>
      </defs>
      <BackHair style={hairStyle} dark={dark} />
      {/* 颈与身体（精修：锁骨阴影 + 轮廓线） */}
      <rect x="90" y="138" width="20" height="34" rx="8" fill={shade(skin, -18)} />
      <ellipse cx="100" cy="146" rx="11" ry="6" fill={shade(skin, -30)} opacity="0.7" />
      <path d="M40 260 L40 206 Q40 176 76 166 L124 166 Q160 176 160 206 L160 260 Z" fill={`url(#outfit-g-${outfit.slice(1)}-${hairStyle})`} stroke={shade(outfit, -38)} strokeWidth="1.5" />
      <path d="M84 166 L100 188 L116 166 Q108 174 100 174 Q92 174 84 166 Z" fill="#f3f4f8" />
      <path d="M100 188 L100 206" stroke={shade(outfit, -30)} strokeWidth="1.5" opacity="0.6" />
      {/* 头（精修：下颌阴影 + 轮廓） */}
      <ellipse cx="100" cy="108" rx="40" ry="45" fill={skin} />
      <ellipse cx="100" cy="140" rx="30" ry="14" fill={shade(skin, -12)} opacity="0.5" />
      <ellipse cx="100" cy="108" rx="40" ry="45" fill="none" stroke={shade(skin, -36)} strokeWidth="1.2" opacity="0.5" />
      {/* 腮红底光 */}
      <ellipse cx="66" cy="128" rx="12" ry="9" fill={`url(#cheek-g-${skin.slice(1)})`} />
      <ellipse cx="134" cy="128" rx="12" ry="9" fill={`url(#cheek-g-${skin.slice(1)})`} />
      {/* 刘海（精修：双高光） */}
      <path d="M60 104 Q60 60 100 58 Q140 60 140 104 Q136 80 118 84 Q124 68 100 70 Q76 68 82 84 Q64 80 60 104 Z" fill={hair} stroke={dark} strokeWidth="1" />
      <path d="M100 58 Q120 60 126 78" stroke={light} strokeWidth="2.5" fill="none" opacity="0.65" strokeLinecap="round" />
      <path d="M88 62 Q80 68 76 84" stroke={light} strokeWidth="1.6" fill="none" opacity="0.45" strokeLinecap="round" />
      <Face expr={expr} />
      <Accessory kind={accessory} accent={params.accent || '#e26d5a'} />
    </svg>
  )
}
