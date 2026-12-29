import React, { useMemo, useCallback } from 'react'
import {
  ReactFlow, ReactFlowProvider, Background, BackgroundVariant, Controls, MiniMap,
  Handle, Position, useConnection, useReactFlow,
} from '@xyflow/react'
import { useStore } from '../store.jsx'
import { mark } from '../lib/timing.js'
import { getChoices, getDialog, getTitle } from '../schema/galgameSchema.js'
import BgSVG from '../art/BgSVG.jsx'

// 幕卡片节点：左=入线，右=每个分支选项的出线（拖线连接，粗粒度幕节点 + 逻辑层分离）
function SceneNode({ data, selected }) {
  const { scene, index, game } = data
  const cardOf = (id) => game.cards.find((c) => c.id === id)
  const choices = getChoices(scene)
  const dialog = getDialog(scene)
  return (
    <div className={`scene-node ${selected ? 'sel' : ''} ${scene.isEnd ? 'is-end' : ''}`}>
      <Handle type="target" position={Position.Left} id="in" className="in-handle" />
      <div className="sn-head">
        <span className="sn-idx">{index + 1}</span>
        <span className="sn-title">{getTitle(scene)}</span>
        {scene.isEnd && <span className="end-tag">完</span>}
      </div>
      <div className="sn-bg"><BgSVG kind={scene.bg} /></div>
      <div className="sn-dialog">
        <i style={{ background: cardOf(dialog.cardId)?.accent || '#888' }} />
        {dialog.text}
      </div>
      <div className="sn-choices">
        {choices.length === 0 && <div className="sn-nochoice">{scene.isEnd ? '结局幕' : '无分支'}</div>}
        {choices.map((c, i) => (
          <div key={i} className="sn-choice">
            <span className="sn-choice-text">{c.text}</span>
            <span className={`sn-next ${c.next ? 'ok' : 'no'}`}>{c.next ? `→ ${game.scenes.findIndex((s) => s.id === c.next) + 1}` : '→ ?'}</span>
            <Handle type="source" position={Position.Right} id={`c-${i}`} className="src-handle" />
          </div>
        ))}
      </div>
    </div>
  )
}

const nodeTypes = { scene: SceneNode }

function FlowInner() {
  const { state, dispatch } = useStore()
  const { game, currentSceneId } = state
  const { screenToFlowPosition } = useReactFlow()
  const connection = useConnection()

  const nodes = useMemo(
    () =>
      game.scenes.map((s, i) => ({
        id: s.id,
        type: 'scene',
        position: s.pos || { x: 40 + (i % 4) * 270, y: 40 + Math.floor(i / 4) * 210 },
        data: { scene: s, index: i, game },
        selected: s.id === currentSceneId,
      })),
    [game, currentSceneId],
  )

  const edges = useMemo(
    () =>
      game.scenes.flatMap((s) =>
        getChoices(s)
          .filter((c) => c.next)
          .map((c) => ({
            id: `e-${s.id}-${getChoices(s).indexOf(c)}`,
            source: s.id,
            sourceHandle: `c-${getChoices(s).indexOf(c)}`,
            target: c.next,
            targetHandle: 'in',
            type: 'smoothstep',
            deletable: false,
            animated: true,
            style: { stroke: '#7c6cff', strokeWidth: 2 },
          })),
      ),
    [game],
  )

  // 防错三件套 ①：硬性拒绝非法连接（只有分支出口→幕入口；禁自环）
  const isValidConnection = useCallback((c) => Boolean(c.sourceHandle?.startsWith('c-')) && c.source !== c.target, [])

  const onConnect = useCallback(
    (c) => {
      if (!isValidConnection(c)) return
      const idx = Number(c.sourceHandle.slice(2))
      dispatch({ type: 'setNext', sceneId: c.source, index: idx, next: c.target })
      mark('连线')
    },
    [dispatch, isValidConnection],
  )

  // 防错三件套 ②：双击连线断开分支
  const onEdgeDoubleClick = useCallback(
    (e, edge) => {
      const idx = Number(edge.sourceHandle.slice(2))
      dispatch({ type: 'setNext', sceneId: edge.source, index: idx, next: null })
      dispatch({ type: 'toast', text: '已断开该分支（可重新拖线）', tone: 'warn' })
    },
    [dispatch],
  )

  const onNodeDragStop = useCallback((e, node) => dispatch({ type: 'patchScene', id: node.id, patch: { pos: node.position } }), [dispatch])

  const onNodeClick = useCallback((e, node) => dispatch({ type: 'gotoScene', id: node.id }), [dispatch])

  function addScene() {
    const last = game.scenes[game.scenes.length - 1]
    dispatch({ type: 'addScene', afterId: currentSceneId || last?.id })
    mark('新幕')
  }

  return (
    <div className={`flow-canvas ${connection.inProgress ? 'connecting' : ''}`}>
      <ReactFlow
        nodes={nodes}
        edges={edges}
        nodeTypes={nodeTypes}
        onConnect={onConnect}
        isValidConnection={isValidConnection}
        onEdgeDoubleClick={onEdgeDoubleClick}
        onNodeDragStop={onNodeDragStop}
        onNodeClick={onNodeClick}
        fitView
        minZoom={0.4}
        proOptions={{ hideAttribution: true }}
      >
        <Background variant={BackgroundVariant.Dots} gap={22} size={1.4} color="#2a3242" />
        <MiniMap pannable zoomable nodeStrokeWidth={3} nodeColor={() => '#3a4256'} />
        <Controls showInteractive={false} />
      </ReactFlow>
      <div className="flow-toolbar">
        <span className="flow-tip">从选项右侧圆点 <b>拖线到目标幕左侧</b> · 双击连线断开 · 防错：只有合法连接会亮</span>
        <button className="btn accent" onClick={addScene}>＋ 新幕</button>
      </div>
    </div>
  )
}

export default function FlowView() {
  return (
    <ReactFlowProvider>
      <FlowInner />
    </ReactFlowProvider>
  )
}
