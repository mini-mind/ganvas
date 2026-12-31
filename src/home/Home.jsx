import React, { useEffect, useState } from 'react'
import { useStore } from '../store.jsx'
import { STYLES, STYLE_KEYS } from '../pixel/style.js'
import { fmtTime } from '../lib/img.js'

const MODES = [
  { id: 'rpg', label: '像素 RPG 开工', tip: 'Agent 陪跑：定画风 → 角色 → 场景 → 特效 → 试玩' },
  { id: 'char', label: '角色精灵设计', tip: '直接进角色设计师，出一个四方向行走表' },
  { id: 'free', label: '自由画布', tip: '空白画布，自己加卡片，Agent 随叫随到' },
]

export default function Home() {
  const { state, dispatch } = useStore()
  const [text, setText] = useState('')
  const [mode, setMode] = useState('rpg')
  const [style, setStyle] = useState('farm')

  const go = () => {
    const t = text.trim()
    dispatch({ type: 'project/new', title: t ? t.slice(0, 24) : MODES.find((m) => m.id === mode).label, mode, text: t, style: mode === 'free' ? 'farm' : style })
  }
  const cover = (p) => {
    const s = p.nodes.find((n) => n.type === 'asset' && n.data.kind === 'scene')
    if (s) return s.data.versions[s.data.sel].src
    const c = p.nodes.find((n) => n.type === 'asset')
    return c ? c.data.versions[c.data.sel].src : null
  }

  return (
    <div className="home">
      <header className="home-top">
        <span className="wordmark">Ganvas</span>
        <div className="home-top-r">
          <button className="pill ghost" onClick={() => dispatch({ type: 'ui', patch: { settingsOpen: true } })}>
            <i style={{ width: 6, height: 6, borderRadius: 99, background: state.settings.key ? 'var(--ok)' : 'var(--dim)', display: 'inline-block' }} />
            {state.settings.key ? `${state.settings.model} · 已接入` : '接入模型'}
          </button>
          <a className="pill ghost" href="https://github.com/mini-mind/ganvas" target="_blank" rel="noreferrer">GitHub ↗</a>
          <button className="avatar" title="设置" onClick={() => dispatch({ type: 'ui', patch: { settingsOpen: true } })} />
        </div>
      </header>

      <main className="home-main">
        <div className="home-box">
          <textarea value={text} onChange={(e) => setText(e.target.value)} onKeyDown={(e) => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); go() } }} placeholder="想做个什么样的像素游戏？比如：一个蓝发剑士的村庄冒险，踩到机关会触发火焰特效" autoFocus />
          <div className="home-box-row">
            <button className="style-chip" title="切换初始画风" onClick={() => setStyle(STYLE_KEYS[(STYLE_KEYS.indexOf(style) + 1) % STYLE_KEYS.length])}>
              <span className={`sw ${style}`} />{STYLES[style].name}
            </button>
            <span style={{ fontSize: 12, color: 'var(--dim)' }}>画风决定所有素材的调色</span>
            <span className="spacer" />
            <button className="send" onClick={go} title="开始">↑</button>
          </div>
        </div>
        <div className="modes">
          {MODES.map((m) => <button key={m.id} className={`mode ${mode === m.id ? 'on' : ''}`} title={m.tip} onClick={() => setMode(m.id)}>✦ {m.label}</button>)}
        </div>

        <section className="home-recent">
          <div className="home-recent-head">
            <h2>最近项目</h2>
          </div>
          <div className="plist">
            <button className="newcard" onClick={go}>＋ 新建项目</button>
            {state.projects.map((p) => (
              <div key={p.id} className="pcard-home" onClick={() => dispatch({ type: 'project/open', id: p.id })}>
                <div className="cover" style={cover(p) ? { backgroundImage: `url(${cover(p)})` } : null} />
                <div className="meta"><b>{p.title}</b><span>{fmtTime(p.updatedAt)} · {p.nodes.filter((n) => n.type === 'asset').length} 个素材</span></div>
                <button className="del" title="删除" onClick={(e) => { e.stopPropagation(); dispatch({ type: 'project/delete', id: p.id }) }}>✕</button>
              </div>
            ))}
          </div>
        </section>
      </main>
    </div>
  )
}
