import React from 'react'

// SVG 背景库：预置图库，14 种场景，全部纯矢量
// 每个 kind 用独立渐变 id 前缀，避免跨实例冲突

function Grad({ id, stops, x1 = 0, y1 = 0, x2 = 0, y2 = 1 }) {
  return (
    <linearGradient id={id} x1={x1} y1={y1} x2={x2} y2={y2}>
      {stops.map(([o, c]) => (
        <stop key={o} offset={o} stopColor={c} />
      ))}
    </linearGradient>
  )
}

const G = {
  classroom: (
    <defs>
      <Grad id="bg-class-sky" stops={[[0, '#aee3ff'], [1, '#e8f6ff']]} />
    </defs>
  ),
}

function Windows({ y = 30, h = 60 } = {}) {
  return (
    <g>
      {[40, 130, 220].map((x) => (
        <g key={x}>
          <rect x={x} y={y} width="60" height={h} rx="4" fill="#bfe6ff" stroke="#8aa8bf" strokeWidth="2" />
          <line x1={x + 30} y1={y} x2={x + 30} y2={y + h} stroke="#8aa8bf" strokeWidth="2" />
          <line x1={x} y1={y + h / 2} x2={x + 60} y2={y + h / 2} stroke="#8aa8bf" strokeWidth="2" />
        </g>
      ))}
    </g>
  )
}

export default function BgSVG({ kind, className, style }) {
  const inner = (() => {
    switch (kind) {
      case 'classroom':
        return (
          <g>
            {G.classroom}
            <rect width="320" height="180" fill="url(#bg-class-sky)" />
            <rect y="0" width="320" height="118" fill="#e9e2cf" />
            {Windows()}
            <rect y="118" width="320" height="62" fill="#c9a877" />
            <rect y="118" width="320" height="8" fill="#b8945f" />
            {[30, 110, 190, 270].map((x) => (
              <g key={x} fill="#8a6a45">
                <rect x={x} y="132" width="52" height="8" rx="2" />
                <rect x={x + 6} y="140" width="5" height="26" />
                <rect x={x + 41} y="140" width="5" height="26" />
              </g>
            ))}
          </g>
        )
      case 'hallway':
        return (
          <g>
            <defs>
              <Grad id="bg-hall" stops={[[0, '#d8d4c8'], [1, '#b8b2a2']]} />
            </defs>
            <rect width="320" height="180" fill="url(#bg-hall)" />
            <path d="M0 180 L130 60 L190 60 L320 180 Z" fill="#9a9284" />
            <path d="M0 0 L130 60 L190 60 L320 0 Z" fill="#c4bfae" />
            <rect x="20" y="40" width="70" height="110" rx="4" fill="#7a7264" />
            <rect x="230" y="40" width="70" height="110" rx="4" fill="#7a7264" />
            <rect x="140" y="10" width="40" height="10" rx="3" fill="#fff8dd" />
            <circle cx="160" cy="120" r="10" fill="#6a6254" />
          </g>
        )
      case 'rooftop':
        return (
          <g>
            <defs>
              <Grad id="bg-roof-sky" stops={[[0, '#7ec8f2'], [1, '#d9f0fb']]} />
            </defs>
            <rect width="320" height="180" fill="url(#bg-roof-sky)" />
            <circle cx="60" cy="42" r="18" fill="#fff" opacity="0.85" />
            <ellipse cx="220" cy="36" rx="42" ry="12" fill="#fff" opacity="0.7" />
            <g fill="#9fb4c4">
              <rect x="8" y="96" width="34" height="52" />
              <rect x="250" y="88" width="40" height="60" />
              <rect x="300" y="104" width="20" height="44" />
            </g>
            <rect y="104" width="320" height="10" fill="#98a8b4" />
            {Array.from({ length: 21 }).map((_, i) => (
              <line key={i} x1={i * 16} y1="104" x2={i * 16} y2="132" stroke="#7d8f9c" strokeWidth="3" />
            ))}
            <line y1="104" x2="320" y2="104" stroke="#6d8090" strokeWidth="4" />
            <rect y="130" width="320" height="50" fill="#b8c4cc" />
          </g>
        )
      case 'street_day':
      case 'street_dusk':
      case 'street_night': {
        const sky = { street_day: ['#8fc9ee', '#e6f4fb'], street_dusk: ['#f2a65e', '#7a5a8a'], street_night: ['#1c2440', '#3c3a5e'] }[kind]
        const id = `bg-st-${kind}`
        return (
          <g>
            <defs>
              <Grad id={id} stops={[[0, sky[0]], [1, sky[1]]]} />
            </defs>
            <rect width="320" height="180" fill={`url(#${id})`} />
            {kind === 'street_dusk' && <circle cx="240" cy="60" r="26" fill="#ffd9a0" opacity="0.9" />}
            {kind === 'street_night' &&
              Array.from({ length: 24 }).map((_, i) => (
                <circle key={i} cx={(i * 47) % 320} cy={(i * 29) % 80} r="1.4" fill="#fff" opacity="0.8" />
              ))}
            <g fill={kind === 'street_night' ? '#232a44' : '#8a94a4'}>
              <rect x="0" y="70" width="52" height="80" />
              <rect x="60" y="46" width="44" height="104" />
              <rect x="112" y="86" width="38" height="64" />
              <rect x="230" y="56" width="48" height="94" />
              <rect x="286" y="92" width="34" height="58" />
            </g>
            {kind === 'street_night' && (
              <g>
                <rect x="68" y="56" width="10" height="8" fill="#ffd76a" />
                <rect x="84" y="70" width="10" height="8" fill="#8ad0ff" />
                <rect x="238" y="66" width="10" height="8" fill="#ff8aa8" />
                <rect x="254" y="84" width="10" height="8" fill="#ffd76a" />
              </g>
            )}
            <rect y="150" width="320" height="30" fill={kind === 'street_night' ? '#2c3350' : '#5e6a78'} />
            <line y1="164" x2="320" y2="164" stroke={kind === 'street_night' ? '#8890b4' : '#c8d0d8'} strokeWidth="3" strokeDasharray="26 20" />
            <rect x="150" y="118" width="4" height="40" fill="#3a424e" />
            <circle cx="152" cy="116" r="7" fill={kind === 'street_night' ? '#ffe9a8' : '#f2f2f2'} />
          </g>
        )
      }
      case 'ramen':
        return (
          <g>
            <defs>
              <Grad id="bg-ramen" stops={[[0, '#4a2418'], [1, '#7a4028']]} />
            </defs>
            <rect width="320" height="180" fill="url(#bg-ramen)" />
            <circle cx="160" cy="36" r="20" fill="#e85a4a" />
            <circle cx="160" cy="36" r="20" fill="none" stroke="#ffd76a" strokeWidth="2" />
            <rect x="160" y="56" width="3" height="18" fill="#5a3a2a" />
            <rect y="118" width="320" height="14" fill="#8a4a30" />
            {[40, 100, 160, 220, 280].map((x) => (
              <rect key={x} x={x} y="104" width="30" height="14" rx="4" fill="#e8d8b8" />
            ))}
            <g stroke="#fff" strokeWidth="2.5" fill="none" opacity="0.5" strokeLinecap="round">
              <path d="M70 92 Q66 80 72 70" />
              <path d="M190 92 Q186 78 192 66" />
              <path d="M250 94 Q246 82 252 72" />
            </g>
            <rect y="132" width="320" height="48" fill="#3a1c12" />
          </g>
        )
      case 'gate':
        return (
          <g>
            <defs>
              <Grad id="bg-gate" stops={[[0, '#28324e'], [1, '#5a6a8a']]} />
            </defs>
            <rect width="320" height="180" fill="url(#bg-gate)" />
            <circle cx="248" cy="46" r="26" fill="#f2ecd8" opacity="0.95" />
            <path d="M0 140 Q60 96 120 140 Z" fill="#3c4664" />
            <path d="M200 140 Q260 88 320 140 Z" fill="#465272" />
            <path d="M80 148 Q160 108 240 148 Z" fill="#2e3854" />
            <g fill="#5a4a3a">
              <rect x="60" y="60" width="10" height="88" />
              <rect x="250" y="60" width="10" height="88" />
              <rect x="44" y="56" width="232" height="12" rx="4" />
              <rect x="56" y="84" width="208" height="8" rx="3" />
            </g>
            <rect y="148" width="320" height="32" fill="#7e8aa4" opacity="0.6" />
          </g>
        )
      case 'hall':
        return (
          <g>
            <defs>
              <Grad id="bg-hall2" stops={[[0, '#241c30'], [1, '#463a52']]} />
            </defs>
            <rect width="320" height="180" fill="url(#bg-hall2)" />
            {[36, 118, 200, 282].map((x) => (
              <g key={x}>
                <rect x={x} y="0" width="22" height="180" fill="#54466a" />
                <rect x={x} y="0" width="6" height="180" fill="#665478" />
                <circle cx={x + 11} cy="52" r="8" fill="#ffb85a" opacity="0.9" />
                <circle cx={x + 11} cy="52" r="14" fill="#ffb85a" opacity="0.25" />
              </g>
            ))}
            <ellipse cx="160" cy="176" rx="130" ry="18" fill="#8a7898" opacity="0.35" />
          </g>
        )
      case 'bamboo':
        return (
          <g>
            <defs>
              <Grad id="bg-bamboo" stops={[[0, '#2e4638'], [1, '#5a7a5e']]} />
            </defs>
            <rect width="320" height="180" fill="url(#bg-bamboo)" />
            {[24, 78, 150, 214, 268].map((x, i) => (
              <g key={x} stroke={i % 2 ? '#6a8a66' : '#51705002'} >
                <rect x={x} y="-10" width="10" height="200" rx="4" fill={i % 2 ? '#5d8058' : '#6f9468'} />
                {[36, 84, 132].map((y) => (
                  <line key={y} x1={x} y1={y} x2={x + 10} y2={y} stroke="#3c5a40" strokeWidth="2.5" />
                ))}
                <line x1={x + 5} y1="20" x2={x + 44} y2="2" stroke="#7aa272" strokeWidth="3" strokeLinecap="round" />
              </g>
            ))}
            <path d="M210 0 L320 0 L320 180 L290 180 Z" fill="#dff2d8" opacity="0.12" />
            <rect y="160" width="320" height="20" fill="#3c5a40" opacity="0.7" />
          </g>
        )
      case 'peak':
        return (
          <g>
            <defs>
              <Grad id="bg-peak" stops={[[0, '#141c34'], [1, '#32405e']]} />
            </defs>
            <rect width="320" height="180" fill="url(#bg-peak)" />
            <circle cx="70" cy="44" r="24" fill="#f2ecd8" />
            <circle cx="62" cy="38" r="22" fill="url(#bg-peak)" opacity="0.35" />
            <path d="M0 180 L70 84 L140 180 Z" fill="#1e2a44" />
            <path d="M110 180 L200 66 L290 180 Z" fill="#26334e" />
            <path d="M250 180 L310 110 L360 180 Z" fill="#1a2438" />
            <rect y="164" width="320" height="16" fill="#5a7a6a" opacity="0.35" />
            <circle cx="290" cy="140" r="4" fill="#ffd76a" />
            <circle cx="290" cy="140" r="10" fill="#ffd76a" opacity="0.25" />
          </g>
        )
      case 'convenience':
        return (
          <g>
            <defs>
              <Grad id="bg-cvs" stops={[[0, '#16203a'], [1, '#2e3c5e']]} />
            </defs>
            <rect width="320" height="180" fill="url(#bg-cvs)" />
            <rect x="30" y="30" width="260" height="120" rx="6" fill="#e8f0f6" />
            <rect x="30" y="30" width="260" height="26" rx="6" fill="#3aa06a" />
            <text x="160" y="49" textAnchor="middle" fontSize="15" fill="#fff" fontWeight="bold">CONVENIENCE</text>
            <rect x="44" y="64" width="110" height="78" rx="3" fill="#9fd0e8" />
            <g stroke="#e8f0f6" strokeWidth="3"><line x1="44" y1="90" x2="154" y2="90" /><line x1="44" y1="116" x2="154" y2="116" /></g>
            <g fill="#f2b8c8">
              <rect x="170" y="72" width="24" height="30" rx="2" />
              <rect x="200" y="72" width="24" height="30" rx="2" />
            </g>
            <g fill="#ffd76a">
              <rect x="170" y="110" width="24" height="30" rx="2" />
              <rect x="200" y="110" width="24" height="30" rx="2" />
            </g>
            <rect y="150" width="320" height="30" fill="#1a2440" />
            <rect x="36" y="148" width="248" height="6" rx="3" fill="#fff" opacity="0.7" />
          </g>
        )
      case 'overpass':
        return (
          <g>
            <defs>
              <Grad id="bg-over" stops={[[0, '#232c4e'], [1, '#4a3a5e']]} />
            </defs>
            <rect width="320" height="180" fill="url(#bg-over)" />
            {Array.from({ length: 18 }).map((_, i) => (
              <circle key={i} cx={(i * 53 + 17) % 320} cy={30 + ((i * 37) % 60)} r={3 + (i % 3) * 2.5} fill={['#ffd76a', '#8ad0ff', '#ff8aa8'][i % 3]} opacity="0.55" />
            ))}
            <path d="M0 118 L320 96 L320 180 L0 180 Z" fill="#3a4256" />
            <g stroke="#98a2b8" strokeWidth="3">
              {Array.from({ length: 13 }).map((_, i) => (
                <line key={i} x1={i * 26} y1="112" x2={i * 26 + 6} y2="84" />
              ))}
              <line x1="0" y1="96" x2="320" y2="76" strokeWidth="4" />
            </g>
            <line y1="140" x2="320" y2="140" stroke="#ffd76a" strokeWidth="2" strokeDasharray="18 14" opacity="0.6" />
            <rect x="272" y="86" width="4" height="60" fill="#202838" />
            <circle cx="274" cy="84" r="6" fill="#ffe9a8" />
          </g>
        )
      case 'train':
        return (
          <g>
            <defs>
              <Grad id="bg-train" stops={[[0, '#1a2236'], [1, '#2e3a5c']]} />
            </defs>
            <rect width="320" height="180" fill="url(#bg-train)" />
            <rect x="0" y="16" width="320" height="108" fill="#0e1526" />
            {Array.from({ length: 20 }).map((_, i) => (
              <circle key={i} cx={(i * 61 + 30) % 320} cy={30 + ((i * 23) % 70)} r="1.5" fill="#cdd8ff" opacity="0.7" />
            ))}
            <rect x="230" y="60" width="60" height="20" rx="4" fill="#ffd9a0" opacity="0.85" />
            <g fill="#3c4664">
              <rect x="0" y="124" width="320" height="10" />
              <rect x="24" y="96" width="72" height="34" rx="6" />
              <rect x="224" y="96" width="72" height="34" rx="6" />
            </g>
            <rect x="0" y="134" width="320" height="8" fill="#46527a" />
            <rect y="142" width="320" height="38" fill="#141c30" />
            <line y1="156" x2="320" y2="156" stroke="#8890b4" strokeWidth="2" strokeDasharray="30 24" opacity="0.5" />
          </g>
        )
      default:
        return <rect width="320" height="180" fill="#303644" />
    }
  })()
  return (
    <svg viewBox="0 0 320 180" preserveAspectRatio="xMidYMid slice" className={className} style={style}>
      {inner}
    </svg>
  )
}
