import React, { useState } from 'react'
import { useStore } from '../store.jsx'
import { shareURL } from '../lib/share.js'
import { mark, summary, clearTimings } from '../lib/timing.js'

export default function TopBar() {
  const { state, dispatch } = useStore()
  const { game, view, playFromShare } = state
  const [timingOpen, setTimingOpen] = useState(false)
  const sum = timingOpen ? summary() : null

  function doShare() {
    const url = shareURL(game)
    const done = () => {
      mark('分享')
      dispatch({ type: 'toast', text: '分享链接已复制 — 发到群里，打开即玩' })
    }
    if (navigator.clipboard?.writeText) {
      navigator.clipboard.writeText(url).then(done).catch(() => fallbackCopy(url, done))
    } else fallbackCopy(url, done)
  }

  function fallbackCopy(text, done) {
    const ta = document.createElement('textarea')
    ta.value = text
    document.body.appendChild(ta)
    ta.select()
    try {
      document.execCommand('copy')
      done()
    } catch {
      dispatch({ type: 'toast', text: '复制失败，链接见控制台', tone: 'warn' })
      console.log(url)
    }
    ta.remove()
  }

  return (
    <header className="topbar">
      <div className="brand">◈ Ganvas <span className="dim">demo</span></div>
      <div className="tabs">
        {game.schemaId === 'pixelrpg' ? (
          <button className="tab on">🌍 世界</button>
        ) : (
          <>
            <button className={`tab ${view === 'stage' ? 'on' : ''}`} onClick={() => { dispatch({ type: 'setView', view: 'stage' }); mark('切舞台') }}>🎭 舞台</button>
            <button className={`tab ${view === 'flow' ? 'on' : ''}`} onClick={() => { dispatch({ type: 'setView', view: 'flow' }); mark('切流图') }}>🕸 流程</button>
          </>
        )}
      </div>
      <div className="sp" />
      <span className="tpl-chip" style={{ borderColor: '#7c6cff' }}>{game.title}{playFromShare ? ' · 分享副本' : ''}</span>
      <button className="btn ghost" title="回到模板选择页（当前作品存档将被覆盖）" onClick={() => { if (window.confirm('新建将覆盖当前存档，确定？')) { try { localStorage.removeItem('ganvas.game') } catch {} dispatch({ type: 'newGame' }); mark('新建') } }}>🏠 新建</button>
      <div className="tb-actions">
        <div className="timing-wrap">
          <button className="btn ghost" title="操作统计" onClick={() => setTimingOpen((v) => !v)}>⏱</button>
          {timingOpen && (
            <div className="timing-pop">
              <b>操作统计</b>
              <div className="timing-rows">
                {Object.entries(sum.by).map(([cat, v]) => (
                  <div key={cat} className="timing-row"><span>{cat}</span><b>{v.count} 次</b></div>
                ))}
                {sum.total === 0 && <div className="dim">还没有记录</div>}
              </div>
              <button className="btn ghost" onClick={() => { clearTimings(); setTimingOpen(false) }}>清空</button>
            </div>
          )}
        </div>
        <button className="btn ghost" onClick={doShare}>↗ 分享</button>
        {game.schemaId !== 'pixelrpg' && (
          <button className="btn accent" onClick={() => { dispatch({ type: 'play', open: true }); mark('试玩') }}>▶ 试玩</button>
        )}
      </div>
    </header>
  )
}
