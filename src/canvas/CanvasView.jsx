import React, { useCallback, useEffect, useRef } from 'react'
import { ReactFlow, Background, BackgroundVariant, useReactFlow, useViewport, getViewportForBounds } from '@xyflow/react'
import { useStore, useProject } from '../store.jsx'
import { AGENTS, AGENT_FOR_KIND, STAGES } from '../agent/agents.js'
import { STYLES } from '../pixel/style.js'
import { randomParams } from '../pixel/sprite.js'
import { fileToDataURL } from '../lib/img.js'
import AssetNode from './AssetNode.jsx'
import GroupNode from './GroupNode.jsx'
import PreviewNode from './PreviewNode.jsx'

const nodeTypes = { asset: AssetNode, group: GroupNode, preview: PreviewNode }
const PAD = { left: '150px', right: '70px', top: '60px', bottom: '90px' }
const ADDS = [
  { id: 'character', icon: '🧑‍🎨', label: '角色', agent: 'character' },
  { id: 'scene', icon: '🏞️', label: '场景', agent: 'environment' },
  { id: 'vfx', icon: '✨', label: '特效', agent: 'vfx' },
  { id: 'preview', icon: '🕹️', label: '试玩', agent: 'preview' },
  { id: 'upload', icon: '🖼️', label: '上传图片', agent: 'character' },
]

export default function CanvasView() {
  const { state, dispatch } = useStore()
  const p = useProject()
  const rf = useReactFlow()
  const { zoom } = useViewport()
  const ui = state.ui
  const wrap = useRef(null)
  const fileRef = useRef(null)
  const firstFit = useRef(true)

  const onNodesChange = useCallback((changes) => dispatch({ type: 'nodes/change', changes }), [dispatch])

  // 把一组节点放进视野，避开左上阶段导航 / 右上胶囊 / 底部工具条
  const fitNodes = useCallback((ids, duration = 400) => {
    let tries = 0
    const run = () => {
      const ready = ids.filter((id) => rf.getInternalNode(id)?.measured?.width)
      if (ready.length < ids.length) { if (++tries < 20) setTimeout(run, 60); return }
      const r = wrap.current.getBoundingClientRect()
      const bounds = rf.getNodesBounds(ready.map((id) => ({ id })))
      const vp = getViewportForBounds(bounds, r.width, r.height, 0.15, 1, PAD)
      rf.setViewport(vp, { duration })
    }
    run()
  }, [rf])

  const allIds = () => p.nodes.filter((n) => n.type !== 'group' || !p.nodes.some((k) => k.parentId === n.id)).map((n) => n.id)

  useEffect(() => {
    if (firstFit.current) {
      firstFit.current = false
      const t = setTimeout(() => { if (p.nodes.length) fitNodes(allIds(), 0) }, 60)
      return () => clearTimeout(t)
    }
  }, [fitNodes])

  // Agent 新建素材 / 阶段跳转时把镜头移过去
  useEffect(() => {
    if (!ui.fit) return
    const t = setTimeout(() => {
      const n = p.nodes.find((x) => x.id === ui.focus)
      fitNodes(n ? (n.parentId ? [n.parentId] : [n.id]) : allIds())
    }, 60)
    return () => clearTimeout(t)
  }, [ui.fit, fitNodes])

  const fitStage = (sid) => {
    if (sid === 'overview') return fitNodes(allIds())
    const ids = p.nodes.filter((n) => (n.type === 'group' && n.data.agent === sid) || (n.type === 'preview' && sid === 'preview') || (n.type === 'asset' && !n.parentId && AGENT_FOR_KIND[n.data.kind] === sid)).map((n) => n.id)
    if (!ids.length) return dispatch({ type: 'ui', patch: { toast: { id: Date.now(), text: '这一步还没有素材' } } })
    fitNodes(ids)
  }

  // 以视口中心为基准，按已有散落卡片数错开，避免叠在一起
  const center = () => {
    const r = wrap.current?.getBoundingClientRect() || { width: 800, height: 600 }
    const c = rf.screenToFlowPosition({ x: r.left + r.width / 2, y: r.top + r.height / 2 })
    const i = p.nodes.filter((n) => n.type !== 'group' && !n.parentId).length
    return { x: c.x - 150 + ((i % 3) - 1) * 360, y: c.y - 120 + Math.floor(i / 3) * 300 }
  }

  const add = (item) => {
    dispatch({ type: 'ui', patch: { addOpen: false } })
    if (item.id === 'upload') return fileRef.current?.click()
    if (item.id === 'preview') return dispatch({ type: 'preview/new' })
    const pos = center()
    dispatch({ type: 'node/add', node: { kind: item.id, agent: item.agent, name: item.label, params: item.id === 'character' ? randomParams() : item.id === 'scene' ? { theme: 'village', time: 'day', density: 1 } : { kind: 'fireball' }, position: pos } })
  }

  const onFile = async (e) => {
    const f = e.target.files?.[0]
    e.target.value = ''
    if (!f) return
    try {
      const { src, w, h } = await fileToDataURL(f, 384)
      const pos = center()
      const kind = w / h > 1.5 ? 'scene' : 'character'
      dispatch({ type: 'node/add', node: { kind, agent: AGENT_FOR_KIND[kind], name: f.name.replace(/\.\w+$/, ''), upload: src, position: pos } })
    } catch {
      dispatch({ type: 'ui', patch: { toast: { id: Date.now(), text: '图片读取失败' } } })
    }
  }

  useEffect(() => {
    const onKey = (e) => {
      const tag = e.target?.tagName
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || e.target?.isContentEditable) return
      if ((e.key === 'Delete' || e.key === 'Backspace') && p.active && p.nodes.some((n) => n.id === p.active && n.type !== 'group')) {
        e.preventDefault()
        dispatch({ type: 'asset/remove', id: p.active })
      }
      if (e.key === 'Escape') dispatch({ type: 'ui', patch: { dock: null, addOpen: false } })
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [p.active, p.nodes, dispatch])

  const activeStage = STAGES.find((s) => s.id === p.stage) ? p.stage : 'overview'

  return (
    <div className="cv" ref={wrap}>
      <ReactFlow
        nodes={p.nodes}
        edges={p.edges}
        onNodesChange={onNodesChange}
        nodeTypes={nodeTypes}
        defaultEdgeOptions={{ style: { stroke: 'rgba(255,255,255,0.42)', strokeWidth: 1.5 } }}
        onNodeClick={(e, n) => { if (n.type !== 'group') dispatch({ type: 'ui', patch: { dock: n.id } }) }}
        onPaneClick={() => dispatch({ type: 'ui', patch: { dock: null, addOpen: false } })}
        panOnDrag
        nodesDraggable={!ui.hand}
        selectionOnDrag={false}
        deleteKeyCode={null}
        minZoom={0.15}
        maxZoom={2.5}
        fitView={false}
      >
        <Background variant={BackgroundVariant.Dots} gap={28} size={1.6} color="#262626" />
      </ReactFlow>

      <div className="stage-rail">
        {STAGES.map((s) => (
          <button key={s.id} className={`stage ${activeStage === s.id ? 'on' : ''}`} onClick={() => fitStage(s.id)}>{s.label}</button>
        ))}
      </div>

      <div className="cv-top">
        {p.style && <span className="pill">🎨 {STYLES[p.style]?.name}</span>}
        <button className="pill" onClick={() => dispatch({ type: 'ui', patch: { settingsOpen: true } })}>
          <i style={{ width: 6, height: 6, borderRadius: 99, background: state.settings.key ? 'var(--ok)' : 'var(--dim)', display: 'inline-block' }} />
          {state.settings.key ? `${state.settings.model} · 已接入` : '演示模式 · 接入模型'}
        </button>
        <button className="avatar" title="设置" onClick={() => dispatch({ type: 'ui', patch: { settingsOpen: true } })} />
      </div>

      {ui.addOpen && (
        <div className="addmenu">
          {ADDS.map((a) => <button key={a.id} style={{ '--ag': AGENTS[a.agent].color }} onClick={() => add(a)}><i>{a.icon}</i>{a.label}</button>)}
        </div>
      )}
      <input ref={fileRef} type="file" accept="image/*" hidden onChange={onFile} />

      {!ui.dock && <div className="cv-tools">
        <button className="pill" onClick={() => dispatch({ type: 'ui', patch: { addOpen: !ui.addOpen } })}>＋ 添加</button>
        <div className="seg">
          <button className={`icon-btn ${ui.chatOpen ? 'on' : ''}`} title="对话面板" onClick={() => dispatch({ type: 'ui', patch: { chatOpen: !ui.chatOpen } })}>💬</button>
          <button className={`icon-btn ${!ui.hand ? 'on' : ''}`} title="选择 / 拖动卡片" onClick={() => dispatch({ type: 'ui', patch: { hand: false } })}>➤</button>
          <button className={`icon-btn ${ui.hand ? 'on' : ''}`} title="平移画布" onClick={() => dispatch({ type: 'ui', patch: { hand: true } })}>✋</button>
          <div className="zoom">
            <button className="icon-btn" onClick={() => rf.zoomOut({ duration: 150 })}>−</button>
            <span>{Math.round(zoom * 100)}%</span>
            <button className="icon-btn" onClick={() => rf.zoomIn({ duration: 150 })}>+</button>
          </div>
        </div>
      </div>}
    </div>
  )
}
