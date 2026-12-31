import React, { useEffect, useRef } from 'react'
import { ReactFlowProvider } from '@xyflow/react'
import { useStore, useProject, send } from '../store.jsx'
import { AGENTS } from '../agent/agents.js'
import ChatPanel from './ChatPanel.jsx'
import CanvasView from './CanvasView.jsx'
import Dock from './Dock.jsx'
import PlayMode from './PlayMode.jsx'

function Rail({ ag }) {
  const { dispatch } = useStore()
  return (
    <nav className="rail">
      <div className="logo">Gan</div>
      <div className="sep" />
      <button className="icon-btn" title="回首页" onClick={() => dispatch({ type: 'project/close' })}>🏠</button>
      <div className="orb" style={{ '--ag': ag.color }} title={ag.name}>{ag.icon}</div>
      <div className="raillabel">{ag.name.slice(0, 2)}</div>
      <div className="spacer" />
      <button className="new" title="新建项目（回首页）" onClick={() => dispatch({ type: 'project/close' })}>＋</button>
    </nav>
  )
}

export default function CanvasPage() {
  const { state, dispatch } = useStore()
  const p = useProject()
  const ag = AGENTS[p.agent] || AGENTS.director
  const page = useRef(null)
  const started = useRef(false)

  // 新项目：Agent 先开口
  useEffect(() => {
    if (started.current) return
    started.current = true
    if (p.chat.length === 0) send(state, dispatch, {})
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  // 对话面板可拖宽
  const startResize = (e) => {
    e.preventDefault()
    const el = page.current
    const onMove = (ev) => {
      const r = el.getBoundingClientRect()
      el.style.setProperty('--chat-w', Math.max(300, Math.min(r.width - 380, ev.clientX - r.left)) + 'px')
    }
    const onUp = () => {
      window.removeEventListener('pointermove', onMove)
      window.removeEventListener('pointerup', onUp)
    }
    window.addEventListener('pointermove', onMove)
    window.addEventListener('pointerup', onUp)
  }

  return (
    <div className={`canvas-page ${state.ui.chatOpen ? '' : 'no-chat'}`} ref={page}>
      <Rail ag={ag} />
      {state.ui.chatOpen && <ChatPanel onResize={startResize} />}
      <div className="cv-wrap">
        <ReactFlowProvider>
          <CanvasView />
        </ReactFlowProvider>
        <Dock />
      </div>
      {state.ui.playing && <PlayMode />}
    </div>
  )
}
