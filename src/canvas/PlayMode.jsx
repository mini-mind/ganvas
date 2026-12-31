import React, { useEffect, useRef } from 'react'
import { useStore, useProject } from '../store.jsx'
import { MiniGame } from '../lib/MiniGame.js'
import { usePreviewAssets } from './PreviewNode.jsx'

// 全屏试玩：整数倍放大保证像素清晰
export default function PlayMode() {
  const { dispatch } = useStore()
  const p = useProject()
  const pv = p.nodes.find((n) => n.type === 'preview')
  const { assets, map } = usePreviewAssets(pv?.data.slots || {})
  const ref = useRef(null)
  const game = useRef(null)

  useEffect(() => {
    const c = ref.current
    const k = Math.max(1, Math.floor(Math.min(window.innerWidth / 320, (window.innerHeight - 80) / 192)))
    c.width = 320 * k
    c.height = 192 * k
    const g = new MiniGame(c, { auto: false })
    game.current = g
    g.setAssets(assets, map)
    g.start()
    c.focus()
    const onKey = (e) => { if (e.key === 'Escape') dispatch({ type: 'ui', patch: { playing: false } }) }
    window.addEventListener('keydown', onKey)
    return () => { g.stop(); window.removeEventListener('keydown', onKey) }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  useEffect(() => { game.current?.setAssets(assets, map) }, [assets, map])

  if (!pv) return null
  return (
    <div className="play">
      <div className="play-hud">
        <span className="tip">{p.title} · 试玩</span>
        <span className="tip">方向键 / WASD 移动 · 踩发光地板触发特效 · 撞 NPC 对话 · Esc 退出</span>
        <button className="pill" onClick={() => dispatch({ type: 'ui', patch: { playing: false } })}>关闭 ✕</button>
      </div>
      <canvas ref={ref} />
    </div>
  )
}
