import React, { useEffect, useRef, useState } from 'react'
import { useStore, useProject, send } from '../store.jsx'
import { AGENTS, AGENT_FOR_KIND } from '../agent/agents.js'
import { copyText, download, fileToDataURL } from '../lib/img.js'
import { promptFor } from '../pixel/version.js'
import SpritePreview from './SpritePreview.jsx'
import { usePreviewAssets } from './PreviewNode.jsx'

const SLOTS = [['hero', '主角'], ['npc', 'NPC'], ['scene', '场景'], ['vfx', '特效']]
const SLOT_KIND = { hero: 'character', npc: 'character', scene: 'scene', vfx: 'vfx' }

function AssetDock({ node }) {
  const { state, dispatch } = useStore()
  const p = useProject()
  const [tab, setTab] = useState('quick')
  const [text, setText] = useState('')
  const [prompt, setPrompt] = useState(node.data.prompt)
  const fileRef = useRef(null)
  const taRef = useRef(null)
  const ag = AGENTS[node.data.agent]
  const v = node.data.versions[node.data.sel]
  const isChar = node.data.kind === 'character'
  useEffect(() => { setPrompt(node.data.prompt) }, [node.data.prompt])
  useEffect(() => { if (tab === 'quick') taRef.current?.focus() }, [tab, node.id])

  const submit = async (e) => {
    e.preventDefault()
    const t = text.trim()
    if (!t || state.ui.thinking) return
    setText('')
    dispatch({ type: 'select', id: node.id })
    await send(state, dispatch, { text: t })
  }
  const upload = async (f) => {
    if (!f) return
    try { const { src } = await fileToDataURL(f, 384); dispatch({ type: 'asset/upload', id: node.id, src }) }
    catch { dispatch({ type: 'ui', patch: { toast: { id: Date.now(), text: '图片读取失败' } } }) }
  }
  const copy = async () => { const ok = await copyText(prompt); dispatch({ type: 'ui', patch: { toast: { id: Date.now(), text: ok ? '提示词已复制，去生成器里粘贴吧' : '复制失败' } } }) }
  const rebuildPrompt = () => setPrompt(promptFor(node.data.kind, v.params || {}, v.style || p.style))

  return (
    <div className="dock" style={{ '--ag': ag.color }}>
      <div className="dock-tabs">
        <button className={tab === 'quick' ? 'on' : ''} onClick={() => setTab('quick')}>快速修改</button>
        <button className={tab === 'prompt' ? 'on' : ''} onClick={() => setTab('prompt')}>提示词</button>
        <span className="who"><i />{ag.name} · {node.data.name}</span>
        <button className="icon-btn" onClick={() => dispatch({ type: 'ui', patch: { dock: null } })}>✕</button>
      </div>

      {tab === 'quick' && (
        <form onSubmit={submit}>
          <div className="dock-row">
            <div className="dock-thumbs">
              {node.data.versions.map((vv, i) => (
                <button key={vv.id} className={`hcell ${i === node.data.sel ? 'on' : ''}`} style={{ backgroundImage: `url(${isChar ? vv.portrait || vv.src : vv.src})` }} title={`第 ${i + 1} 版`} onClick={() => dispatch({ type: 'asset/select', id: node.id, index: i })} />
              ))}
              <button type="button" className="dock-plus" title="上传一张作为新版本" onClick={() => fileRef.current?.click()}>＋</button>
            </div>
            <div className="dock-input">
              <textarea ref={taRef} rows={1} value={text} onChange={(e) => setText(e.target.value)} onKeyDown={(e) => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); submit(e) } }} placeholder={`描述你想怎么改${node.data.name}…`} />
              <button className="send" type="submit" disabled={!text.trim() || state.ui.thinking}>↑</button>
            </div>
          </div>
          <div className="dock-hint">绿框 = 交给试玩的版本 · {state.settings.key ? '已接入模型，自由描述即可' : '演示模式能听懂颜色 / 发型 / 帽子 / 道具 / 场景主题 / 时段 / 特效类型'}</div>
          <input ref={fileRef} type="file" accept="image/*" hidden onChange={(e) => upload(e.target.files?.[0])} />
        </form>
      )}

      {tab === 'prompt' && (
        <>
          <textarea className="prompt" value={prompt} onChange={(e) => setPrompt(e.target.value)} onBlur={() => dispatch({ type: 'asset/patch', id: node.id, data: { prompt } })} spellCheck={false} />
          <div className="dock-actions">
            <button className="pill sm" onClick={copy}>复制提示词</button>
            <button className="pill sm" onClick={rebuildPrompt}>按参数重写</button>
            <button className="pill sm" onClick={() => dispatch({ type: 'asset/regen', id: node.id })}>↻ 重新生成</button>
            <button className="pill sm" onClick={() => fileRef.current?.click()}>替换：上传图片</button>
            <button className="pill sm ghost" onClick={() => download(`${node.data.name}-v${node.data.sel + 1}.png`, v.src)}>⤓ 下载</button>
            <span className="spacer" style={{ flex: 1 }} />
            <SpritePreview version={v} kind={node.data.kind} width={node.data.kind === 'vfx' ? 96 : 48} height={48} />
          </div>
          <div className="dock-hint">生成归外部工具（即梦 / Midjourney / agent-sprite-forge …），把生成结果拖回这张卡就是新版本；接进试玩 instantly 见效。</div>
          <input ref={fileRef} type="file" accept="image/*" hidden onChange={(e) => upload(e.target.files?.[0])} />
        </>
      )}
    </div>
  )
}

function PreviewDock({ node }) {
  const { state, dispatch } = useStore()
  const p = useProject()
  const { assets, map } = usePreviewAssets(node.data.slots)
  const assetsOf = (kind) => p.nodes.filter((n) => n.type === 'asset' && n.data.kind === kind)
  return (
    <div className="dock" style={{ '--ag': AGENTS.preview.color }}>
      <div className="dock-tabs">
        <button className="on">试玩场景</button>
        <span className="who"><i />{AGENTS.preview.name} · {node.data.name}</span>
        <button className="icon-btn" onClick={() => dispatch({ type: 'ui', patch: { dock: null } })}>✕</button>
      </div>
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '8px 16px' }}>
        {SLOTS.map(([slot, label]) => (
          <div className="slot" key={slot}>
            <label>{label}</label>
            <select value={node.data.slots[slot] || ''} onChange={(e) => dispatch({ type: 'wire', previewId: node.id, slot, assetId: e.target.value || null })}>
              <option value="">（空）</option>
              {assetsOf(SLOT_KIND[slot]).map((n) => <option key={n.id} value={n.id}>{n.data.name} · v{n.data.sel + 1}</option>)}
            </select>
          </div>
        ))}
      </div>
      <div className="dock-actions">
        <button className="pill sm pink" onClick={() => dispatch({ type: 'ui', patch: { playing: true } })}>🕹 全屏试玩</button>
        <span className="dock-hint" style={{ margin: 0 }}>试玩引用的是各素材的「选定版本」，换版本这里立刻变</span>
      </div>
    </div>
  )
}

export default function Dock() {
  const { state, dispatch } = useStore()
  const p = useProject()
  const id = state.ui.dock
  const node = p.nodes.find((n) => n.id === id && n.type !== 'group')
  if (!node) return null
  return node.type === 'preview' ? <PreviewDock node={node} /> : <AssetDock node={node} />
}
