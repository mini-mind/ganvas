import React from 'react'
import { Handle, Position, NodeToolbar } from '@xyflow/react'
import { useStore } from '../store.jsx'
import { AGENTS } from '../agent/agents.js'
import { CARD } from './layout.js'
import { download } from '../lib/img.js'
import SpritePreview from './SpritePreview.jsx'

// 素材卡：Agent 色标签 / 缩略动画 / 历史版本条（绿框 = 交给试玩的版本）
export default function AssetNode({ id, data, selected }) {
  const { state, dispatch } = useStore()
  const ag = AGENTS[data.agent] || AGENTS.character
  const v = data.versions[data.sel] || {}
  const W = CARD[data.kind]?.w || 200
  const isChar = data.kind === 'character', isScene = data.kind === 'scene', isVfx = data.kind === 'vfx'
  const thumbH = isChar ? 152 : isScene ? 160 : 100
  const thumb = (vv) => (isChar ? vv.portrait || vv.src : vv.src)
  const open = () => dispatch({ type: 'ui', patch: { dock: id } })
  const toChat = () => dispatch({ type: 'chat/ref', agent: data.agent, assetId: id })
  return (
    <div className={`acard ${selected ? 'sel' : ''}`} style={{ '--ag': ag.color }}>
      <Handle type="source" position={Position.Right} id="out" className="hdl" />
      <div className="acard-tag"><i />{ag.name} · {data.name}</div>
      <div className="acard-thumb" style={{ height: thumbH }} onClick={open} title="打开编辑">
        <SpritePreview version={v} kind={data.kind} width={isScene || isVfx ? W - 16 : 120} height={isScene || isVfx ? thumbH : 120} />
      </div>
      <div className="acard-foot">
        <span className="ver">v{data.sel + 1}</span>
        <div className="hist">
          {data.versions.map((vv, i) => (
            <button key={vv.id} className={`hcell ${i === data.sel ? 'on' : ''}`} style={{ backgroundImage: `url(${thumb(vv)})` }} title={`第 ${i + 1} 版`} onClick={(e) => { e.stopPropagation(); dispatch({ type: 'asset/select', id, index: i }) }} />
          ))}
        </div>
        <span className="cnt">{data.versions.length} 版</span>
      </div>
      <NodeToolbar isVisible={!!selected} position={Position.Top} offset={10}>
        <div className="ntool" style={{ '--ag': ag.color }}>
          <button title="重新生成" onClick={() => dispatch({ type: 'asset/regen', id })}>↻</button>
          <button title="添加到对话" onClick={toChat}>💬</button>
          <button title="下载当前版本" onClick={() => download(`${data.name}-v${data.sel + 1}.png`, v.src)}>⤓</button>
          <button title="删除" className="del" onClick={() => dispatch({ type: 'asset/remove', id })}>✕</button>
        </div>
      </NodeToolbar>
    </div>
  )
}
