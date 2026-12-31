// 接入模型脑：用户自己的 API Key（只存浏览器 localStorage），请求直连服务商，不经过任何服务器
import { AGENTS, AGENT_FOR_KIND } from './agents.js'
import { uid } from '../pixel/version.js'
import { STYLES } from '../pixel/style.js'

const VOCAB = `素材参数词汇（actions 里的 params 只能用这些值）：
- character: { skin: 浅|中|深|古铜, hair: 黑|棕|金|红|蓝|绿|紫|白|粉|银|橙|青, hairStyle: 短发|长发|马尾|光头|竖发, hat: 无|鸭舌帽|兜帽|头盔|王冠|草帽, hatColor: 红|蓝|绿|黄|紫|白|黑|橙|青|棕|粉|灰, top: 同 hatColor, bottom: 同 hatColor, item: 无|剑|盾|围巾|背包|魔杖 }
- scene: { theme: 村庄|森林|洞窟|雪原|沙漠|城镇, time: 白天|黄昏|夜晚, density: 0.4~1.6 }
- vfx: { kind: 火球|斩击|冰霜|雷电|治愈|爆炸 }`

function summary(p) {
  const assets = p.nodes.filter((n) => n.type === 'asset').map((n) => {
    const v = n.data.versions[n.data.sel]
    return `- id=${n.id} kind=${n.data.kind} name=${n.data.name} versions=${n.data.versions.length} 当前参数=${JSON.stringify(v?.params || {})}${v?.gen === 'upload' ? '（用户上传的图，不能程序化修改，只能换新上传或基于它写提示词）' : ''}${n.id === p.active ? ' ← 当前选中' : ''}`
  })
  return `项目：${p.title}\n画风：${STYLES[p.style]?.name || '未定'}\n当前阶段：${p.stage}\n画布素材：\n${assets.join('\n') || '（空）'}`
}

export function systemPrompt(p) {
  const ag = AGENTS[p.agent] || AGENTS.director
  return `你是 Ganvas（游戏素材画布）里的「${ag.name}」，职责：${ag.desc}。
Ganvas 是一张无限画布：Agent 对话在左，素材卡片在右。用户只做质量把控，你负责推进流程：
1 收到需求 → 用 asset 动作在画布上建素材卡（params 用词汇表里的值，prompt 写一段英文生图提示词给外部生成器用）
2 每建一个素材，问用户是否满意，choices 给 ["满意，继续下一步", "我要修改"]
3 用户满意 → 用 stage 动作交给下一位 Agent（总监 → 角色设计师 → 场景设计师 → 特效师 → 试玩工程师）
4 用户提修改 → 用 version 动作在原素材上加新版本（params 写完整参数）
5 特效确认后用 preview 动作组装试玩场景，再用 play 动作打开试玩

${VOCAB}

只输出 JSON，不要输出其他文字：
{"reply":"给用户看的短句（≤80字，中文）","choices":["选项1","选项2"],"actions":[{"type":"...","..."}]}
actions 可用：
- {"type":"stage","stage":"director|character|environment|vfx|preview","agent":"同 stage"}
- {"type":"asset","id":"a_新id","kind":"character|scene|vfx","name":"中文名","params":{...},"prompt":"英文生图提示词"}
- {"type":"version","assetId":"a_已有id","params":{...完整参数...}}
- {"type":"preview"}  // 建试玩场景并接入最近的角色/场景/特效
- {"type":"wire","slot":"hero|npc|scene|vfx","assetId":"a_素材id"}
- {"type":"select","id":"a_素材id"}  // 把某素材设为当前选中
- {"type":"play"}  // 打开全屏试玩
新 id 用 "a_" + 6 位小写字母。一次只推进一步，actions 不要超过 3 个。`
}

export function userMessage(p, input) {
  return `${input.choice ? `用户点击了选项：「${input.choice}」` : `用户说：「${input.text}」`}\n\n${summary(p)}`
}

function friendly(status, j) {
  const msg = j?.error?.message || j?.message || ''
  if (status === 401 || status === 403) return `API Key 无效或无权限（${status}）`
  if (status === 404) return `接口地址或模型名不对（404）${msg ? '：' + msg : ''}`
  if (status === 429) return '额度不足或请求太频繁（429）'
  return `服务商返回 ${status}：${msg || '未知错误'}`
}

export async function chat(settings, messages) {
  const base = (settings.base || '').replace(/\/+$/, '')
  const ctrl = new AbortController()
  const timer = setTimeout(() => ctrl.abort(), 90000)
  try {
    if (settings.provider === 'anthropic') {
      const res = await fetch(base + '/messages', {
        method: 'POST', signal: ctrl.signal,
        headers: { 'content-type': 'application/json', 'x-api-key': settings.key, 'anthropic-version': '2023-06-01', 'anthropic-dangerous-direct-browser-access': 'true' },
        body: JSON.stringify({ model: settings.model, max_tokens: 1500, system: messages[0].content, messages: [{ role: 'user', content: messages[1].content }] }),
      })
      const j = await res.json()
      if (!res.ok) throw new Error(friendly(res.status, j))
      return j.content?.map((c) => c.text || '').join('') || ''
    }
    const res = await fetch(base + '/chat/completions', {
      method: 'POST', signal: ctrl.signal,
      headers: { 'content-type': 'application/json', authorization: 'Bearer ' + settings.key },
      body: JSON.stringify({ model: settings.model, messages, temperature: 0.5 }),
    })
    const j = await res.json()
    if (!res.ok) throw new Error(friendly(res.status, j))
    return j.choices?.[0]?.message?.content || ''
  } catch (e) {
    if (e.name === 'AbortError') throw new Error('模型响应超时（90 秒），换个模型或稍后再试')
    if (e instanceof TypeError) throw new Error('请求没发出去：网络不通，或该服务商不允许浏览器直连（跨域）。可以换一个允许跨域的 OpenAI 兼容地址。')
    throw e
  } finally {
    clearTimeout(timer)
  }
}

export function extractJSON(text) {
  const s = text.indexOf('{'), e = text.lastIndexOf('}')
  if (s < 0 || e <= s) return null
  try { return JSON.parse(text.slice(s, e + 1)) } catch { return null }
}

function normalizeAction(a, p) {
  if (!a || typeof a !== 'object') return null
  if (a.type === 'asset') {
    if (!['character', 'scene', 'vfx'].includes(a.kind)) return null
    const fresh = /^a_[a-z0-9]{3,10}$/.test(a.id || '') && !p.nodes.some((n) => n.id === a.id)
    return { ...a, id: fresh ? a.id : uid('a_'), params: a.params && typeof a.params === 'object' ? a.params : {}, prompt: typeof a.prompt === 'string' ? a.prompt.slice(0, 800) : '', name: String(a.name || '未命名').slice(0, 30) }
  }
  if (a.type === 'version') return a.assetId && a.params && typeof a.params === 'object' ? { type: 'version', assetId: String(a.assetId), params: a.params } : null
  if (a.type === 'stage') return AGENTS[a.agent || a.stage] ? { type: 'stage', stage: String(a.stage), agent: String(a.agent || a.stage) } : null
  if (a.type === 'preview' || a.type === 'play') return { type: a.type }
  if (a.type === 'wire') return ['hero', 'npc', 'scene', 'vfx'].includes(a.slot) && a.assetId ? { type: 'wire', slot: a.slot, assetId: String(a.assetId) } : null
  if (a.type === 'select') return a.id ? { type: 'select', id: String(a.id) } : null
  return null
}

export async function llmTurn(p, settings, input) {
  const raw = await chat(settings, [{ role: 'system', content: systemPrompt(p) }, { role: 'user', content: userMessage(p, input) }])
  const j = extractJSON(raw)
  if (!j) return { messages: [{ id: uid('m_'), agent: p.agent, kind: 'text', text: raw.trim().slice(0, 1200) || '（模型没有返回内容）', t: Date.now() }], actions: [] }
  const actions = (Array.isArray(j.actions) ? j.actions : []).map((a) => normalizeAction(a, p)).filter(Boolean).slice(0, 6)
  const messages = [{ id: uid('m_'), agent: p.agent, kind: 'text', text: String(j.reply || '').slice(0, 800), t: Date.now() }]
  for (const a of actions) if (a.type === 'asset') messages.push({ id: uid('m_'), agent: a.agent || AGENT_FOR_KIND[a.kind], kind: 'ref', assetId: a.id, t: Date.now() })
  if (Array.isArray(j.choices) && j.choices.length) messages.push({ id: uid('m_'), agent: p.agent, kind: 'choices', options: j.choices.slice(0, 4).map((c) => ({ label: String(c).slice(0, 40), value: String(c).slice(0, 40) })), t: Date.now() })
  return { messages, actions, ui: { playing: actions.some((a) => a.type === 'play') } }
}
