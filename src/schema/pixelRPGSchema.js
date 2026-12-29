// ===== 像素 RPG：第二组 Schema + Runtime（验收三件套扩展性）=====
// 数据 = 手工预置关卡（本 demo 不含地图编辑器/事件系统/战斗/背包/存档）
// tiles 图例：'#' 岩壁(阻挡)  '~' 水(阻挡)  'T' 草丛  'f' 花  '.' 草地
// triggers：'npc'（撞上触发对话，占格阻挡）/ 'sign'（路牌，同格触发读取）

export const PIXELRPG_SCHEMA = {
  id: 'pixelrpg',
  label: '像素 RPG',
  rendererId: 'rpgGrid',
  fields: { level: 'level' },
  solidTiles: ['#', '~'],
}

const isSolid = (schema, ch) => schema.solidTiles.includes(ch)

export const F = PIXELRPG_SCHEMA.fields

export function getLevel(game) {
  return game[F.level]
}

export const runtime = {
  tileAt(level, x, y) {
    const row = level.rows[y]
    return row ? row[x] : undefined
  },
  inBounds(level, x, y) {
    return y >= 0 && y < level.rows.length && x >= 0 && x < (level.rows[0] || '').length
  },
  npcAt(level, x, y) {
    return (level.triggers || []).find((t) => t.kind === 'npc' && t.x === x && t.y === y) || null
  },
  walkable(level, x, y) {
    if (!this.inBounds(level, x, y)) return false
    if (isSolid(PIXELRPG_SCHEMA, this.tileAt(level, x, y))) return false
    if (this.npcAt(level, x, y)) return false
    return true
  },
  // 方向键一步：返回 {moved:true,x,y} / {bump:npcTrigger} / {moved:false}
  step(level, pos, dx, dy) {
    const nx = pos.x + dx
    const ny = pos.y + dy
    const npc = this.npcAt(level, nx, ny)
    if (npc) return { bump: npc }
    if (!this.walkable(level, nx, ny)) return { moved: false }
    return { moved: true, x: nx, y: ny }
  },
}
