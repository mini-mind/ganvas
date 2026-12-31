import React, { useEffect, useRef, useState } from 'react'
import { useStore, useProject, send } from '../store.jsx'
import { AGENTS } from '../agent/agents.js'
import { STYLES } from '../pixel/style.js'
import { fileToDataURL, copyText, fmtTime } from '../lib/img.js'
import { shareURL } from '../store.jsx'
import SpritePreview from './SpritePreview.jsx'

function RefCard({ m }) {
  const { state, dispatch } = useStore()
  const p = useProject()
  const n = p.nodes.find((x) => x.id === m.assetId)
  if (!n) return null
  const v = n.data.versions[n.data.sel]
  const isChar = n.data.kind === 'character'
  return (
    <div className="refcard" onClick={() => { dispatch({ type: 'select', id: n.id }); dispatch({ type: 'ui', patch: { dock: n.id, fit: state.ui.fit + 1, focus: n.id } }) }}>
      <div className="th"><img src={isChar ? v.portrait || v.src : v.src} alt="" /></div>
      <div className="info"><b>{n.data.name}</b><span>v{n.data.sel + 1} · 共 {n.data.versions.length} 版 · {AGENTS[n.data.agent]?.name}</span></div>
      <span className="go">细节 ›</span>
    </div>
  )
}

export default function ChatPanel({ onResize }) {
  const { state, dispatch } = useStore()
  const p = useProject()
  const ui = state.ui
  const [text, setText] = useState('')
  const [over, setOver] = useState(false)
  const [menu, setMenu] = useState(false)
  const [renaming, setRenaming] = useState(false)
  const listRef = useRef(null)
  const taRef = useRef(null)
  const fileRef = useRef(null)
  const ag = AGENTS[p.agent] || AGENTS.director

  useEffect(() => { listRef.current?.scrollTo({ top: 1e6, behavior: 'smooth' }) }, [p.chat.length, ui.thinking])
  useEffect(() => { if (taRef.current) taRef.current.style.height = Math.min(160, taRef.current.scrollHeight) + 'px' }, [text])

  const submit = async (e) => {
    e.preventDefault()
    const t = text.trim()
    if (!t || ui.thinking) return
    setText('')
    await send(state, dispatch, { text: t })
  }
  const onChoice = (m, o) => { if (!ui.thinking) send(state, dispatch, { choice: o.value ?? o.label }) }

  const importImage = async (file) => {
    if (!file) return
    try {
      const { src, w, h } = await fileToDataURL(file, 384)
      const target = p.nodes.find((n) => n.id === p.active && n.type === 'asset')
      if (target) {
        dispatch({ type: 'asset/upload', id: target.id, src })
        dispatch({ type: 'chat/ref', agent: target.data.agent, assetId: target.id })
      } else {
        const kind = w / h > 1.5 ? 'scene' : 'character'
        dispatch({ type: 'node/add', node: { kind, name: file.name.replace(/\.\w+$/, ''), upload: src } })
      }
    } catch {
      dispatch({ type: 'ui', patch: { toast: { id: Date.now(), text: '图片读取失败' } } })
    }
  }
  const onDrop = (e) => { e.preventDefault(); setOver(false); importImage(e.dataTransfer.files?.[0]) }
  const onPaste = (e) => { const f = [...(e.clipboardData?.items || [])].find((i) => i.kind === 'file')?.getAsFile(); if (f) { e.preventDefault(); importImage(f) } }

  const share = async () => { const ok = await copyText(shareURL(p)); dispatch({ type: 'ui', patch: { toast: { id: Date.now(), text: ok ? '分享链接已复制' : '复制失败，请手动复制地址栏' } } }) }

  return (
    <aside className="chat" style={{ '--ag': ag.color }}>
      <div className="chat-resize" onPointerDown={onResize} />
      <div className="chat-head">
        {renaming ? (
          <input autoFocus defaultValue={p.title} onBlur={(e) => { dispatch({ type: 'project/rename', title: e.target.value }); setRenaming(false) }} onKeyDown={(e) => { if (e.key === 'Enter') e.target.blur() }} />
        ) : (
          <div className="title" title={p.title} onDoubleClick={() => setRenaming(true)}>{p.title}</div>
        )}
        <button className="pill sm ghost" onClick={share}>⇪ 分享</button>
        <div style={{ position: 'relative' }}>
          <button className="icon-btn" onClick={() => setMenu(!menu)}>···</button>
          {menu && (
            <div className="menu">
              <button onClick={() => { setMenu(false); setRenaming(true) }}>重命名</button>
              <button onClick={() => { setMenu(false); dispatch({ type: 'project/close' }) }}>回首页</button>
              <button className="danger" onClick={() => { setMenu(false); dispatch({ type: 'project/delete', id: p.id }) }}>删除项目</button>
            </div>
          )}
        </div>
      </div>
      <button className={`chat-mode ${state.settings.key ? 'on' : ''}`} onClick={() => dispatch({ type: 'ui', patch: { settingsOpen: true } })} title="接入你自己的模型">
        <i />{state.settings.key ? `${state.settings.model} · 直连你的 Key` : '演示模式 · 脚本生成，未接入模型'} <span style={{ opacity: .6 }}>›</span>
      </button>

      <div className="chat-body" ref={listRef}>
        {p.chat.map((m) => {
          if (m.kind === 'user') return <div key={m.id} className="msg user">{m.text}</div>
          const a = AGENTS[m.agent] || AGENTS.director
          return (
            <div key={m.id} className="msg agent" style={{ '--ag': a.color }}>
              {m.kind === 'text' && <><div className="who"><i />{a.name}</div><p>{m.text}</p></>}
              {m.kind === 'error' && <p className="err">⚠ {m.text}</p>}
              {m.kind === 'ref' && <RefCard m={m} />}
              {m.kind === 'choices' && (
                <div className="opts">
                  {m.options.map((o) => <button key={o.value ?? o.label} className={`opt ${m.resolved ? (m.chosen === (o.value ?? o.label) ? 'on' : 'dim') : ''}`} disabled={m.resolved} onClick={() => onChoice(m, o)}>{o.label}</button>)}
                </div>
              )}
            </div>
          )
        })}
        {ui.thinking && <div className="thinking" style={{ '--ag': ag.color }}><span className="dots"><i /><i /><i /></span>{ag.name} 正在思考</div>}
      </div>

      <form className="chat-foot" onSubmit={submit} onDragOver={(e) => { e.preventDefault(); setOver(true) }} onDragLeave={() => setOver(false)} onDrop={onDrop}>
        <div className={`chat-input ${over ? 'over' : ''}`}>
          <textarea ref={taRef} rows={1} value={text} onChange={(e) => setText(e.target.value)} onKeyDown={(e) => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); submit(e) } }} onPaste={onPaste} placeholder="拖拽 / 粘贴图片到这里，或直接描述你想改的地方" />
          <div className="chat-input-row">
            <button type="button" className="icon-btn" title="上传图片：加到当前素材的版本里" onClick={() => fileRef.current?.click()}>＋</button>
            <button type="button" className="icon-btn" title="当前画风" style={{ pointerEvents: 'none' }}>🎨</button>
            {p.style && <span className="style-chip" style={{ height: 24 }}>{STYLES[p.style]?.name}</span>}
            <span className="spacer" />
            <span style={{ fontSize: 11, color: 'var(--dim)' }}>{fmtTime(p.updatedAt).slice(11)}</span>
            <button className="send" type="submit" disabled={!text.trim() || ui.thinking} title="发送">↑</button>
          </div>
        </div>
        <input ref={fileRef} type="file" accept="image/*" hidden onChange={(e) => importImage(e.target.files?.[0])} />
      </form>
    </aside>
  )
}
