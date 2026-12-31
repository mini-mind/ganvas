// Agent 的"动作"落到项目数据上：建分组 / 建素材卡 / 加版本 / 组装试玩 / 接线
import { buildVersion, uploadVersion, uid, promptFor } from '../pixel/version.js'
import { AGENTS, AGENT_FOR_KIND } from './agents.js'
import { CARD, PREVIEW, layoutGroup, nextGroupX } from '../canvas/layout.js'

export function newProject({ title, mode = 'rpg', text = '', style = null }) {
  return {
    id: uid('p_'), title: title || '未命名项目', mode, style, meta: { text },
    stage: mode === 'char' ? 'character' : mode === 'free' ? 'free' : 'director',
    agent: mode === 'char' ? 'character' : 'director',
    active: null, chat: [], nodes: [], edges: [], createdAt: Date.now(), updatedAt: Date.now(),
  }
}

function withGroupSized(p, gid) {
  if (!gid) return p
  const { pos, width, height } = layoutGroup(p.nodes, gid)
  return { ...p, nodes: p.nodes.map((n) => (n.id === gid ? { ...n, width, height, style: { ...n.style, width, height } } : pos[n.id] ? { ...n, position: pos[n.id] } : n)) }
}

export function ensureGroup(p, agentId) {
  const ag = AGENTS[agentId]
  if (!ag?.group) return [p, null]
  const ex = p.nodes.find((n) => n.type === 'group' && n.data.agent === agentId)
  if (ex) return [p, ex.id]
  const gid = uid('g_')
  const g = { id: gid, type: 'group', position: { x: nextGroupX(p.nodes), y: 60 }, width: 400, height: 200, style: { width: 400, height: 200 }, data: { name: ag.group, agent: agentId } }
  return [{ ...p, nodes: [...p.nodes, g] }, gid]
}

export function selectNode(p, id) {
  return { ...p, active: id, nodes: p.nodes.map((n) => ({ ...n, selected: n.id === id })) }
}

export function createAsset(p, a) {
  const agentId = a.agent || AGENT_FOR_KIND[a.kind] || 'character'
  let [q, gid] = a.position ? [p, null] : ensureGroup(p, agentId)
  const id = a.id || uid('a_')
  const v = a.upload ? uploadVersion(a.upload) : buildVersion(a.kind, a.params || {}, a.style || p.style, a.seed)
  const node = {
    id, type: 'asset', parentId: gid || undefined, extent: gid ? 'parent' : undefined,
    position: a.position || { x: 20, y: 48 },
    data: { kind: a.kind, name: a.name || '未命名', agent: agentId, prompt: a.prompt || (a.upload ? '' : promptFor(a.kind, a.params || {}, a.style || p.style)), versions: [v], sel: 0 },
  }
  let r = { ...q, nodes: [...q.nodes, node] }
  if (gid) r = withGroupSized(r, gid)
  return selectNode(r, id)
}

export function addVersion(p, assetId, params, seed) {
  const node = p.nodes.find((n) => n.id === assetId)
  if (!node) return p
  const cur = node.data.versions[node.data.sel]
  const merged = { ...(cur?.gen !== 'upload' ? cur?.params : {}), ...params }
  const v = buildVersion(node.data.kind, merged, cur?.style || p.style, seed ?? cur?.seed ?? (node.data.kind === 'character' ? undefined : Math.floor(Math.random() * 1e6)))
  const versions = [...node.data.versions.slice(-11), v]
  return selectNode({ ...p, nodes: p.nodes.map((n) => (n.id === assetId ? { ...n, data: { ...n.data, versions, sel: versions.length - 1 } } : n)) }, assetId)
}

export function addUploadVersion(p, assetId, src) {
  const node = p.nodes.find((n) => n.id === assetId)
  if (!node) return p
  const versions = [...node.data.versions.slice(-11), uploadVersion(src)]
  return selectNode({ ...p, nodes: p.nodes.map((n) => (n.id === assetId ? { ...n, data: { ...n.data, versions, sel: versions.length - 1 } } : n)) }, assetId)
}

export function createPreview(p) {
  const last = (kind) => [...p.nodes].reverse().find((n) => n.type === 'asset' && n.data.kind === kind)?.id || null
  const chars = p.nodes.filter((n) => n.type === 'asset' && n.data.kind === 'character')
  const id = uid('n_')
  const slots = { hero: last('character'), npc: chars.length > 1 ? chars[chars.length - 2].id : null, scene: last('scene'), vfx: last('vfx') }
  const node = { id, type: 'preview', position: { x: nextGroupX(p.nodes), y: 60 }, width: PREVIEW.w, height: PREVIEW.h, style: { width: PREVIEW.w, height: PREVIEW.h }, data: { name: '试玩场景', slots } }
  const edges = Object.entries(slots).filter(([, s]) => s).map(([slot, s]) => ({ id: uid('e_'), source: s, target: id, sourceHandle: 'out', targetHandle: 'in', data: { slot } }))
  return selectNode({ ...p, nodes: [...p.nodes, node], edges: [...p.edges, ...edges] }, id)
}

export function wireSlot(p, previewId, slot, assetId) {
  if (!previewId) return p
  const edges = p.edges.filter((e) => !(e.target === previewId && e.data?.slot === slot))
  if (assetId) edges.push({ id: uid('e_'), source: assetId, target: previewId, sourceHandle: 'out', targetHandle: 'in', data: { slot } })
  return { ...p, edges, nodes: p.nodes.map((n) => (n.id === previewId ? { ...n, data: { ...n.data, slots: { ...n.data.slots, [slot]: assetId } } } : n)) }
}

export function removeNode(p, id) {
  const node = p.nodes.find((n) => n.id === id)
  if (!node) return p
  let nodes = p.nodes.filter((n) => n.id !== id && n.parentId !== id)
  const edges = p.edges.filter((e) => e.source !== id && e.target !== id)
  nodes = nodes.map((n) => (n.type === 'preview' ? { ...n, data: { ...n.data, slots: Object.fromEntries(Object.entries(n.data.slots).map(([k, v]) => [k, v === id ? null : v])) } } : n))
  let r = { ...p, nodes, edges, active: p.active === id ? null : p.active }
  if (node.parentId) r = withGroupSized(r, node.parentId)
  return r
}

export function applyActions(p, actions) {
  return (actions || []).reduce((q, a) => applyOne(q, a), p)
}

function applyOne(p, a) {
  if (!a) return p
  switch (a.type) {
    case 'stage': return { ...p, stage: a.stage, agent: a.agent || p.agent }
    case 'style': return { ...p, style: a.style }
    case 'select': return selectNode(p, a.id)
    case 'group': return ensureGroup(p, a.agent)[0]
    case 'asset': return createAsset(p, a)
    case 'version': return addVersion(p, a.assetId, a.params, a.seed)
    case 'preview': return createPreview(p)
    case 'wire': return wireSlot(p, a.previewId || p.nodes.find((n) => n.type === 'preview')?.id, a.slot, a.assetId)
    default: return p
  }
}
