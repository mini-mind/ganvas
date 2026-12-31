import React, { createContext, useContext, useEffect, useReducer, useRef } from 'react'
import LZString from 'lz-string'
import { newProject, applyActions, selectNode, addVersion, addUploadVersion, createAsset, createPreview, wireSlot, removeNode } from './agent/apply.js'
import { scriptTurn } from './agent/script.js'
import { llmTurn } from './agent/llm.js'
import { uid, isProcedural, rebuildVersion } from './pixel/version.js'
import { mutateParams } from './pixel/sprite.js'

const KEY = 'ganvas.v1'
const MAX_PROJECTS = 10

export const initialState = {
  projects: [],
  currentId: null,
  settings: { provider: 'openai', base: 'https://api.openai.com/v1', model: 'gpt-4o-mini', key: '' },
  ui: { playing: false, chatOpen: true, hand: false, dock: null, settingsOpen: false, addOpen: false, thinking: false, fit: 0, focus: null, toast: null },
}

export function load() {
  try {
    const s = JSON.parse(localStorage.getItem(KEY))
    return s ? { ...initialState, ...s, ui: { ...initialState.ui, chatOpen: s.ui?.chatOpen ?? true } } : initialState
  } catch {
    return initialState
  }
}

export function persist(state) {
  try {
    const projects = state.projects.map((p) => ({ ...p, nodes: p.nodes.map(({ measured, selected, dragging, ...n }) => n) }))
    localStorage.setItem(KEY, JSON.stringify({ projects, currentId: state.currentId, settings: state.settings, ui: { chatOpen: state.ui.chatOpen } }))
  } catch { /* 存满了就不存，当前会话仍可用 */ }
}

const cur = (s) => s.projects.find((p) => p.id === s.currentId)
const upd = (s, fn) => ({ ...s, projects: s.projects.map((p) => (p.id === s.currentId ? touch(fn(p)) : p)) })
const touch = (p) => ({ ...p, updatedAt: Date.now() })

// React Flow 的画布变更 → 节点数据（位置 / 选中 / 测量尺寸）
export function applyChanges(changes, nodes) {
  let out = nodes
  for (const ch of changes) {
    if (ch.type === 'position' && ch.position) out = out.map((n) => (n.id === ch.id ? { ...n, position: ch.position } : n))
    else if (ch.type === 'select') out = out.map((n) => (n.id === ch.id ? { ...n, selected: ch.selected } : ch.selected && n.selected ? { ...n, selected: false } : n))
    else if (ch.type === 'dimensions' && ch.dimensions) out = out.map((n) => (n.id === ch.id ? { ...n, measured: ch.dimensions } : n))
    else if (ch.type === 'replace' && ch.node) out = out.map((n) => (n.id === ch.id ? ch.node : n))
  }
  return out
}

function reducer(s, a) {
  switch (a.type) {
    case 'ui': return { ...s, ui: { ...s.ui, ...a.patch } }
    case 'settings': return { ...s, settings: { ...s.settings, ...a.patch } }
    case 'project/new': {
      const p = newProject(a)
      return { ...s, projects: [p, ...s.projects].slice(0, MAX_PROJECTS), currentId: p.id, ui: { ...s.ui, playing: false, dock: null, focus: null } }
    }
    case 'project/open': return { ...s, currentId: a.id, ui: { ...s.ui, playing: false, dock: null, focus: null } }
    case 'project/close': return { ...s, currentId: null, ui: { ...s.ui, playing: false, dock: null } }
    case 'project/delete': return { ...s, projects: s.projects.filter((p) => p.id !== a.id), currentId: s.currentId === a.id ? null : s.currentId }
    case 'project/rename': return upd(s, (p) => ({ ...p, title: a.title.slice(0, 40) }))
    case 'nodes/change': return upd(s, (p) => ({ ...p, nodes: applyChanges(a.changes, p.nodes) }))
    case 'select': return upd(s, (p) => selectNode(p, a.id))
    case 'chat/user': return upd(s, (p) => ({ ...p, chat: [...p.chat, { id: uid('m_'), kind: 'user', text: a.text, t: Date.now() }] }))
    case 'chat/resolve': return upd(s, (p) => ({ ...p, chat: p.chat.map((m) => (m.id === a.id ? { ...m, resolved: true, chosen: a.value } : m)) }))
    case 'chat/ref': return upd(s, (p) => ({ ...p, chat: [...p.chat, { id: uid('m_'), kind: 'ref', agent: a.agent, assetId: a.assetId, t: Date.now() }] }))
    case 'turn/apply': {
      let s2 = upd(s, (p) => applyActions({ ...p, chat: [...p.chat, ...a.out.messages] }, a.out.actions))
      const ui = { ...s2.ui }
      if (a.out.ui?.playing) ui.playing = true
      const created = (a.out.actions || []).find((x) => x.type === 'asset' || x.type === 'preview')
      if (created) {
        const cp = s2.projects.find((x) => x.id === s2.currentId)
        const pv = created.type === 'preview' ? [...cp.nodes].reverse().find((n) => n.type === 'preview') : null
        ui.fit += 1
        ui.focus = created.id || pv?.id || null
      }
      s2 = { ...s2, ui }
      return s2
    }
    case 'asset/select': return upd(s, (p) => ({ ...p, nodes: p.nodes.map((n) => (n.id === a.id ? { ...n, data: { ...n.data, sel: a.index } } : n)) }))
    case 'asset/patch': return upd(s, (p) => ({ ...p, nodes: p.nodes.map((n) => (n.id === a.id ? { ...n, data: { ...n.data, ...a.data } } : n)) }))
    case 'asset/version': return upd(s, (p) => addVersion(p, a.id, a.params, a.seed))
    case 'asset/upload': return upd(s, (p) => addUploadVersion(p, a.id, a.src))
    case 'asset/regen': {
      const p = cur(s)
      const n = p?.nodes.find((x) => x.id === a.id)
      if (!n) return s
      const v = n.data.versions[n.data.sel]
      if (v.gen === 'upload') return upd(s, (q) => selectNode(q, a.id))
      const params = n.data.kind === 'character' ? mutateParams(v.params) : { ...v.params }
      return upd(s, (q) => addVersion(q, a.id, params, n.data.kind === 'character' ? undefined : Math.floor(Math.random() * 1e6)))
    }
    case 'asset/remove': return upd(s, (p) => removeNode(p, a.id))
    case 'node/add': return upd(s, (p) => (a.node.type === 'preview' ? createPreview(p) : createAsset(p, a.node)))
    case 'preview/new': return upd(s, (p) => createPreview(p))
    case 'wire': return upd(s, (p) => wireSlot(p, a.previewId, a.slot, a.assetId))
    default: return s
  }
}

export function useProject() {
  const { state } = useStore()
  return state.projects.find((p) => p.id === state.currentId) || null
}

export async function send(state, dispatch, input) {
  const p = state.projects.find((x) => x.id === state.currentId)
  if (!p || state.ui.thinking) return
  if (input.choice) {
    const msg = [...p.chat].reverse().find((m) => m.kind === 'choices' && !m.resolved)
    if (msg) dispatch({ type: 'chat/resolve', id: msg.id, value: input.choice })
  }
  if (input.text) dispatch({ type: 'chat/user', text: input.text })
  dispatch({ type: 'ui', patch: { thinking: true } })
  try {
    const out = state.settings.key ? await llmTurn(p, state.settings, input) : await scriptTurn(p, input)
    dispatch({ type: 'turn/apply', out })
  } catch (e) {
    dispatch({ type: 'turn/apply', out: { messages: [{ id: uid('m_'), kind: 'error', text: e.message || '出错了', t: Date.now() }], actions: [] } })
  } finally {
    dispatch({ type: 'ui', patch: { thinking: false } })
  }
}

export function shareURL(p) {
  const q = {
    ...p, active: null,
    nodes: p.nodes.map((n) => (n.type === 'asset' ? { ...n, selected: false, measured: undefined, data: { ...n.data, versions: n.data.versions.map((v) => (isProcedural(v) ? { ...v, src: undefined, portrait: undefined } : v)) } } : { ...n, selected: false, measured: undefined })),
  }
  return location.origin + location.pathname + '#p=' + LZString.compressToEncodedURIComponent(JSON.stringify(q))
}

export function hydrate(p) {
  return { ...p, active: null, nodes: (p.nodes || []).map((n) => (n.type === 'asset' ? { ...n, selected: false, measured: undefined, data: { ...n.data, versions: n.data.versions.map(rebuildVersion) } } : { ...n, selected: false, measured: undefined })) }
}

export function fromHash() {
  const m = location.hash.match(/#p=(.+)/)
  if (!m) return null
  try { return hydrate(JSON.parse(LZString.decompressFromEncodedURIComponent(m[1]))) } catch { return null }
}

const StoreContext = createContext(null)
export const useStore = () => useContext(StoreContext)

export function StoreProvider({ initState, children }) {
  const [state, dispatch] = useReducer(reducer, initState)
  const first = useRef(true)
  useEffect(() => {
    if (first.current) { first.current = false; return }
    persist(state)
  }, [state.projects, state.currentId, state.settings, state.ui.chatOpen])
  return <StoreContext.Provider value={{ state, dispatch }}>{children}</StoreContext.Provider>
}
