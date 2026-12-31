import React, { useEffect, useMemo, useRef } from 'react'
import { Handle, Position } from '@xyflow/react'
import { useStore } from '../store.jsx'
import { AGENTS } from '../agent/agents.js'
import { MiniGame, toAsset } from '../lib/MiniGame.js'
import { makeTilemap } from '../pixel/scene.js'

const W = 368, H = 221, DPR = 2

// 试玩卡：引用各槽位素材的选定版本，换版本即时同步
export function usePreviewAssets(slots) {
  const { state } = useStore()
  const p = state.projects.find((x) => x.id === state.currentId)
  const node = (sid) => p?.nodes.find((n) => n.id === sid && n.type === 'asset')
  const ver = (sid) => { const n = node(sid); return n ? n.data.versions[n.data.sel] : null }
  const sceneNode = node(slots.scene)
  const sceneVer = sceneNode?.data.versions[sceneNode.data.sel]
  const assets = useMemo(() => ({ hero: toAsset(ver(slots.hero)), npc: toAsset(ver(slots.npc)), scene: toAsset(ver(slots.scene)), vfx: toAsset(ver(slots.vfx)) }), [slots, p])
  const map = useMemo(() => makeTilemap(sceneVer?.params || { theme: 'village' }), [sceneVer?.params, sceneVer?.src])
  return { assets, map }
}

export default function PreviewNode({ id, data, selected }) {
  const ref = useRef(null)
  const game = useRef(null)
  const { assets, map } = usePreviewAssets(data.slots)
  useEffect(() => {
    const g = new MiniGame(ref.current, { auto: true, viewW: 224 })
    game.current = g
    g.start()
    return () => g.stop()
  }, [])
  useEffect(() => { game.current?.setAssets(assets, map) }, [assets, map])
  const ag = AGENTS.preview
  return (
    <div className={`pcard ${selected ? 'sel' : ''}`} style={{ '--ag': ag.color }} tabIndex={0}>
      <Handle type="target" position={Position.Left} id="in" className="hdl" />
      <div className="pcard-head"><i />{ag.name} · {data.name}<span className="hint">点一下用方向键走</span></div>
      <canvas ref={ref} width={W * DPR} height={H * DPR} style={{ width: W, height: H }} />
    </div>
  )
}
