// 画布布局常量：卡片尺寸 / 分组网格 / 预览节点
export const CARD = {
  character: { w: 184, h: 256 },
  scene: { w: 300, h: 244 },
  vfx: { w: 300, h: 216 },
}
export const PREVIEW = { w: 384, h: 250 }
const PAD = 20, HEAD = 48

export function layoutGroup(nodes, gid) {
  const kids = nodes.filter((n) => n.parentId === gid)
  const kind = kids[0]?.data?.kind || 'scene'
  const cols = kind === 'character' ? 3 : 2
  const { w, h } = CARD[kind]
  const pos = {}
  kids.forEach((k, i) => { pos[k.id] = { x: PAD + (i % cols) * (w + PAD), y: HEAD + Math.floor(i / cols) * (h + PAD) } })
  const rows = Math.max(1, Math.ceil(kids.length / cols))
  return { pos, width: PAD + cols * (w + PAD), height: HEAD + rows * (h + PAD) + 8 }
}

// 分组横向排开：新分组 / 试玩节点放在所有分组和试玩节点右侧
export function nextGroupX(nodes) {
  const gs = nodes.filter((n) => n.type === 'group' || n.type === 'preview')
  if (!gs.length) return 60
  return Math.max(...gs.map((n) => n.position.x + (n.style?.width || 400))) + 60
}
