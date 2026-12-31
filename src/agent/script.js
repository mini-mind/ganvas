// 演示模式的"脚本脑"：不调用 AI，按预设流程推进，把中文修改意见解析成程序化参数
import { AGENTS, AGENT_FOR_KIND } from './agents.js'
import { uid } from '../pixel/version.js'
import { randomParams, describeParams, HAIR, CLOTH, HAIR_STYLES, HATS, ITEMS } from '../pixel/sprite.js'
import { THEMES, TIMES, describeScene } from '../pixel/scene.js'
import { VFX, describeVfx } from '../pixel/vfx.js'
import { STYLES } from '../pixel/style.js'

const M = (agent, kind, extra = {}) => ({ id: uid('m_'), agent, kind, t: Date.now(), ...extra })
const text = (agent, s) => M(agent, 'text', { text: s })
const ref = (agent, assetId) => M(agent, 'ref', { assetId })
const choices = (agent, options) => M(agent, 'choices', { options })
const keyOf = (obj, v) => Object.keys(obj).find((k) => obj[k] === v) || v
const sleep = (ms) => new Promise((r) => setTimeout(r, ms))

const STYLE_OPTS = Object.entries(STYLES).map(([k, v]) => ({ label: v.name, value: k }))
const COLORS = /(红|蓝|绿|黄|紫|白|黑|粉|橙|银|金|棕|青|灰)色?/g
const colorsIn = (s) => [...(s || '').matchAll(COLORS)].map((m) => m[1])
const clauseWith = (t, re) => t.split(/[，,。；;、\s]+/).find((c) => re.test(c)) || ''

export function parseCharMod(p, t) {
  const q = { ...p }, changes = []
  const styleHit = [['long', /长发/], ['short', /短发/], ['ponytail', /马尾/], ['bald', /光头|秃/], ['spiky', /竖发|刺猬头|冲天|莫西干/]].find(([, re]) => re.test(t))
  if (styleHit) { q.hairStyle = styleHit[0]; changes.push(keyOf(HAIR_STYLES, styleHit[0])) }
  const hairClause = clauseWith(t, /头发|发色|发型|^发|长发|短发|马尾|竖发|光头/)
  if (hairClause) { const c = colorsIn(hairClause)[0]; if (c in HAIR) { q.hair = c; changes.push(`${c}色头发`) } }
  if (/帽|王冠|头盔/.test(t)) {
    const hit = [['none', /不戴|去掉|不要|摘掉/], ['cap', /鸭舌帽|棒球帽/], ['hood', /兜帽|连帽/], ['helmet', /头盔/], ['crown', /王冠|皇冠/], ['straw', /草帽/]].find(([, re]) => re.test(t))
    if (hit) { q.hat = hit[0]; changes.push(hit[0] === 'none' ? '不戴帽子' : `戴${keyOf(HATS, hit[0])}`) }
    const hc = colorsIn(clauseWith(t, /帽|王冠/))[0]
    if (hc in CLOTH) { q.hatColor = hc; changes.push(`${hc}色帽子`) }
  }
  const topClause = clauseWith(t, /衣服|上衣|衬衫|T恤|外套|披风|衣/)
  if (topClause) { const c = colorsIn(topClause)[0]; if (c in CLOTH) { q.top = c; changes.push(`${c}色上衣`) } }
  const botClause = clauseWith(t, /裤|裙/)
  if (botClause) { const c = colorsIn(botClause)[0]; if (c in CLOTH) { q.bottom = c; changes.push(`${c}色裤子`) } }
  if (/剑|盾|围巾|背包|杖|道具/.test(t)) {
    const hit = [['none', /不要|去掉|不带|拿掉/], ['sword', /剑/], ['shield', /盾/], ['scarf', /围巾/], ['backpack', /背包/], ['wand', /魔杖|法杖/]].find(([, re]) => re.test(t))
    if (hit) { q.item = hit[0]; changes.push(hit[0] === 'none' ? '去掉道具' : `带${keyOf(ITEMS, hit[0])}`) }
  }
  const skinHit = [['古铜', /古铜|黑人|黑皮肤|深色皮肤/], ['深', /深色|小麦|晒黑/], ['浅', /白皮肤|浅色皮肤|白皙/]].find(([, re]) => re.test(t) && /皮肤|肤色/.test(t))
  if (skinHit) { q.skin = skinHit[0]; changes.push(`${skinHit[0]}肤色`) }
  if (!changes.length) { const c = colorsIn(t)[0]; if (c in CLOTH) { q.top = c; changes.push(`${c}色上衣`) } }
  return { params: q, changes }
}

export function parseSceneMod(p, t) {
  const q = { ...p }, changes = []
  const th = [['village', /村庄|村子|村落|村里|农村/], ['forest', /森林|树林|林间|丛林/], ['cave', /洞窟|洞穴|地洞|矿洞|山洞/], ['snow', /雪|冰原|冰川/], ['desert', /沙漠|荒漠|黄沙/], ['town', /城镇|城市|街道|城里|小镇/]].find(([, re]) => re.test(t))
  if (th && th[0] !== q.theme) { q.theme = th[0]; changes.push(keyOf(THEMES, th[0])) }
  const tm = [['night', /夜|晚上|夜晚|午夜/], ['sunset', /黄昏|日落|夕阳|傍晚/], ['day', /白天|早晨|清晨|正午|晴天/]].find(([, re]) => re.test(t))
  if (tm) { q.time = tm[0]; changes.push(keyOf(TIMES, tm[0])) }
  if (/树多|密|茂密|茂盛|更多树/.test(t)) { q.density = 1.5; changes.push('更密') }
  if (/空旷|稀疏|少树|开阔/.test(t)) { q.density = 0.6; changes.push('更空旷') }
  return { params: q, changes }
}

export function parseVfxMod(p, t) {
  const hit = [['fireball', /火|炎|烈焰|燃烧/], ['slash', /斩|砍|剑气|刀光|挥/], ['ice', /冰|霜|冻/], ['thunder', /雷|电|闪电/], ['heal', /治愈|治疗|回复|恢复|补血/], ['explosion', /爆炸|爆|轰/]].find(([, re]) => re.test(t))
  if (!hit || hit[0] === p.kind) return { params: p, changes: [] }
  return { params: { ...p, kind: hit[0] }, changes: [`换成${keyOf(VFX, hit[0])}`] }
}

const lastOf = (p, kind) => [...p.nodes].reverse().find((n) => n.type === 'asset' && n.data.kind === kind)

function nextChoices(p) {
  if (p.stage === 'character') return [{ label: '满意，去做场景', value: 'ok:environment' }, { label: '我要修改', value: 'edit' }]
  if (p.stage === 'environment') return [{ label: '满意，去做特效', value: 'ok:vfx' }, { label: '我要修改', value: 'edit' }]
  if (p.stage === 'vfx') return [{ label: '满意，组装试玩', value: 'ok:preview' }, { label: '我要修改', value: 'edit' }]
  return [{ label: '去试玩', value: 'play' }, { label: '再加一个 NPC', value: 'npc' }]
}

function modifyAsset(p, node, t) {
  const v = node.data.versions[node.data.sel]
  if (v.gen === 'upload') return null
  const kind = node.data.kind
  const r = kind === 'character' ? parseCharMod(v.params, t) : kind === 'scene' ? parseSceneMod(v.params, t) : parseVfxMod(v.params, t)
  if (!r.changes.length) return null
  const agent = AGENT_FOR_KIND[kind]
  const n = node.data.versions.length + 1
  return {
    messages: [text(agent, `改好了：${r.changes.join('、')}。第 ${n} 版已经替换到画布上，试玩里也会同步。`), ref(agent, node.id), choices(agent, nextChoices(p))],
    actions: [{ type: 'stage', stage: agent, agent }, { type: 'version', assetId: node.id, params: r.params, seed: v.seed }],
  }
}

function enterCharacter(p, first) {
  const params = randomParams()
  const id = uid('a_')
  return {
    messages: [
      text('character', first ? `我是角色设计师。主角的第一版出来了：${describeParams(params)}。提示词已经填在卡片里，想改外观直接告诉我，比如「蓝色长发，戴草帽，带剑」。` : `又一版主角：${describeParams(params)}。`),
      ref('character', id),
      choices('character', [{ label: '满意，去做场景', value: 'ok:environment' }, { label: '我要修改', value: 'edit' }, ...(first ? [] : [{ label: '再来一个', value: 'again' }])]),
    ],
    actions: [{ type: 'stage', stage: 'character', agent: 'character' }, { type: 'group', agent: 'character' }, { type: 'asset', id, kind: 'character', name: '主角', params, agent: 'character' }],
  }
}

function enterScene(p) {
  const m = Object.keys(THEMES).find((k) => k.length > 1 && (p.meta.text || '').includes(k))
  const params = { theme: m ? THEMES[m] : 'village', time: 'day', density: 1 }
  const id = uid('a_')
  return {
    messages: [
      text('environment', `我是场景设计师。开场场景第一版：${describeScene(params)}。提示词填在卡片里；想换主题（森林 / 洞窟 / 雪原 / 沙漠 / 城镇）或时段（黄昏 / 夜晚）直接说。`),
      ref('environment', id),
      choices('environment', [{ label: '满意，去做特效', value: 'ok:vfx' }, { label: '我要修改', value: 'edit' }]),
    ],
    actions: [{ type: 'stage', stage: 'environment', agent: 'environment' }, { type: 'group', agent: 'environment' }, { type: 'asset', id, kind: 'scene', name: '开场场景', params, agent: 'environment' }],
  }
}

function enterVfx(p) {
  const params = { kind: 'fireball' }
  const id = uid('a_')
  return {
    messages: [
      text('vfx', `我是特效师。触发特效第一版：${describeVfx('fireball')}，8 帧、32×32、帧率 10。想换类型（斩击 / 冰霜 / 雷电 / 治愈 / 爆炸）直接说。`),
      ref('vfx', id),
      choices('vfx', [{ label: '满意，组装试玩', value: 'ok:preview' }, { label: '我要修改', value: 'edit' }]),
    ],
    actions: [{ type: 'stage', stage: 'vfx', agent: 'vfx' }, { type: 'group', agent: 'vfx' }, { type: 'asset', id, kind: 'vfx', name: '触发特效', params, agent: 'vfx' }],
  }
}

function enterPreview(p) {
  const ex = p.nodes.find((n) => n.type === 'preview')
  return {
    messages: [
      text('preview', ex ? '试玩场景已经在了。换任何素材的版本，这里会立刻跟着变。' : '试玩场景搭好了：主角、场景、特效的「选定版本」都接进去了。点卡片用方向键走两步，踩到发光的地板就触发特效；在素材卡上换版本，这里会立刻跟着变。'),
      choices('preview', [{ label: '去试玩', value: 'play' }, { label: '再加一个 NPC', value: 'npc' }]),
    ],
    actions: [{ type: 'stage', stage: 'preview', agent: 'preview' }, ...(ex ? [{ type: 'select', id: ex.id }] : [{ type: 'preview' }])],
  }
}

function onChoice(p, c) {
  if (STYLE_OPTS.some((o) => o.value === c)) {
    const head = { messages: [text('director', `好，${STYLES[c].name}。我把角色设计师叫进来，先出一版主角。`)], actions: [{ type: 'style', style: c }] }
    const next = enterCharacter({ ...p, style: c }, true)
    return { messages: [...head.messages, ...next.messages], actions: [...head.actions, ...next.actions] }
  }
  if (c === 'edit') return { messages: [text(p.agent, '好，直接告诉我要改哪里。')], actions: [] }
  if (c === 'again') return enterCharacter(p, false)
  if (c === 'ok:environment') return enterScene(p)
  if (c === 'ok:vfx') return enterVfx(p)
  if (c === 'ok:preview') return enterPreview(p)
  if (c === 'play') return { messages: [text('preview', '试玩窗口开了：方向键 / WASD 移动，踩发光地板触发特效，撞一下 NPC 会说话，Esc 退出。')], actions: [], ui: { playing: true } }
  if (c === 'npc') {
    const params = randomParams()
    const id = uid('a_')
    return {
      messages: [text('character', `村民加好了：${describeParams(params)}，站在右边，走过去撞一下会跟你说话。`), ref('character', id), choices('preview', [{ label: '去试玩', value: 'play' }])],
      actions: [{ type: 'group', agent: 'character' }, { type: 'asset', id, kind: 'character', name: '村民', params, agent: 'character' }, { type: 'wire', slot: 'npc', assetId: id }],
    }
  }
  return { messages: [text('director', '这个选项我还没学会，直接打字告诉我吧。')], actions: [] }
}

function hint(kind) {
  if (kind === 'character') return '角色能改：颜色（红 / 蓝 / 绿 / 黄 / 紫 / 白 / 黑 / 粉 / 橙…）、发型（长发 / 短发 / 马尾 / 光头 / 竖发）、帽子（鸭舌帽 / 兜帽 / 头盔 / 王冠 / 草帽）、道具（剑 / 盾 / 围巾 / 背包 / 魔杖）。'
  if (kind === 'scene') return '场景能改：主题（村庄 / 森林 / 洞窟 / 雪原 / 沙漠 / 城镇）、时段（白天 / 黄昏 / 夜晚）、密度（更密 / 更空旷）。'
  return '特效能换：火球 / 斩击 / 冰霜 / 雷电 / 治愈 / 爆炸。'
}

function extraAsset(p, kind) {
  const agent = AGENT_FOR_KIND[kind]
  const params = kind === 'scene' ? { theme: Object.values(THEMES)[Math.floor(Math.random() * 6)], time: Object.values(TIMES)[Math.floor(Math.random() * 3)], density: 1 } : { kind: Object.values(VFX)[Math.floor(Math.random() * 6)] }
  const id = uid('a_')
  const desc = kind === 'scene' ? describeScene(params) : describeVfx(params.kind)
  return { messages: [text(agent, `新${kind === 'scene' ? '场景' : '特效'}：${desc}。`), ref(agent, id), choices(agent, nextChoices(p))], actions: [{ type: 'group', agent }, { type: 'asset', id, kind, name: kind === 'scene' ? desc : `${desc}特效`, params, agent }] }
}

function onText(p, t) {
  // 先按名字找（"主角改成…"），再按当前选中
  const named = p.nodes.find((n) => n.type === 'asset' && n.data.name.length >= 2 && t.includes(n.data.name))
  const active = named || p.nodes.find((n) => n.id === p.active && n.type === 'asset')
  if (active) { const r = modifyAsset(p, active, t); if (r) return r }
  const want = /特效|技能|魔法|火球|斩击|剑气|冰|霜|雷|闪电|治愈|治疗|爆炸/.test(t) ? 'vfx' : /场景|背景|地图|村庄|森林|洞窟|雪|沙漠|城镇|夜晚|黄昏|白天/.test(t) ? 'scene' : /角色|主角|精灵|人物|发型|头发|长发|短发|马尾|光头|竖发|帽|头盔|王冠|草帽|衣服|上衣|裤子|剑|盾|围巾|背包|魔杖|皮肤|村民|法师|战士|骑士|弓箭手/.test(t) ? 'character' : null
  const create = /再来一个|再加一个|加一个|新增|换一个|另一个|NPC|来一个/.test(t)
  const stageKind = { character: 'character', environment: 'scene', vfx: 'vfx' }[p.stage]
  if (create) {
    const kind = want || stageKind
    if (kind === 'character') return enterCharacter(p, false)
    if (kind === 'scene') return extraAsset(p, 'scene')
    if (kind === 'vfx') return extraAsset(p, 'vfx')
  }
  if (want) {
    const target = lastOf(p, want)
    if (target) { const r = modifyAsset(p, target, t); if (r) return r }
    return want === 'character' ? enterCharacter(p, false) : want === 'scene' ? enterScene(p) : enterVfx(p)
  }
  if (stageKind) { const target = lastOf(p, stageKind); if (target) { const v = target.data.versions[target.data.sel]; if (v.gen !== 'upload') return { messages: [text(AGENT_FOR_KIND[stageKind], `这句我没解析出要改什么。${hint(stageKind)}`)], actions: [{ type: 'select', id: target.id }] } } }
  if (/试玩|预览|运行|玩一下/.test(t)) return enterPreview(p)
  if (p.stage === 'preview') return { messages: [text('preview', '试玩场景已经搭好。想继续改，就点画布上的卡片，或者直接说要改角色、场景还是特效。')], actions: [] }
  return { messages: [text('director', `演示模式是脚本在跑，能听懂这些：${hint('character')}${hint('scene')}${hint('vfx')}接入你自己的模型后就能自由对话。`)], actions: [] }
}

export async function scriptTurn(p, input = {}) {
  await sleep(450 + Math.random() * 450)
  if (input.choice) return onChoice(p, input.choice)
  if (input.text && input.text.trim()) return onText(p, input.text.trim())
  if (p.mode === 'free') return { messages: [text('director', '自由画布模式。点画布下方的「添加」放角色 / 场景 / 特效 / 试玩卡；也可以直接告诉我你想要什么，比如「来一个蓝头发的法师」「夜晚的森林」「换个冰霜特效」。')], actions: [] }
  if (p.mode === 'char') return enterCharacter(p, true)
  if (!p.style) return { messages: [text('director', `${p.meta.text ? `收到：「${p.meta.text}」。` : ''}项目建好了，我是游戏总监。先定画风——这会决定后面所有素材的调色。`), choices('director', STYLE_OPTS)], actions: [] }
  return enterCharacter(p, true)
}
