// 三个预填模板：永不空白开局，各 8 幕，含扇出分支与双结局
const grid = (i) => ({ x: (i % 4) * 270 + 40, y: Math.floor(i / 4) * 210 + 40 })

function tpl校园() {
  const cards = [
    { id: 'xiaoxue', name: '小雪', accent: '#6b9bff', params: { skin: '#ffd9c4', hair: '#4a5a8a', hairStyle: 'twin', outfit: '#5b7cfa', accessory: 'ribbon' } },
    { id: 'zhujue', name: '你', accent: '#9aa7c7', params: { skin: '#ffd9c4', hair: '#33363e', hairStyle: 'short', outfit: '#3f4655', accessory: 'none' } },
  ]
  const S = (id, i, title, bg, sprites, dialog, choices = [], isEnd = false) => ({ id, title, bg, sprites, dialog, choices, isEnd, pos: grid(i) })
  const sp = (cardId, expr, pos) => ({ cardId, expr, pos })
  const scenes = [
    S('s1', 0, '教室·午休', 'classroom', [sp('xiaoxue', 'normal', 'L'), sp('zhujue', 'normal', 'R')], { cardId: 'xiaoxue', text: '你也没吃午饭吗？都一点半了。' }, [
      { text: '陪她去天台', next: 's2' },
      { text: '婉拒继续写题', next: 's3' },
    ]),
    S('s2', 1, '天台·风', 'rooftop', [sp('xiaoxue', 'happy', 'L')], { cardId: 'xiaoxue', text: '风好舒服……下次别再饿肚子啦。' }, [{ text: '应了一声', next: 's4' }]),
    S('s3', 2, '走廊·拦截', 'hallway', [sp('xiaoxue', 'angry', 'L')], { cardId: 'xiaoxue', text: '——你就知道写题！走，拉面，我请。' }, [{ text: '道歉跟上去', next: 's4' }]),
    S('s4', 3, '街道·黄昏', 'street_dusk', [sp('xiaoxue', 'normal', 'L'), sp('zhujue', 'normal', 'R')], { cardId: 'zhujue', text: '拉面店门口居然排起了队。' }, [{ text: '一起排队', next: 's5' }]),
    S('s5', 4, '拉面店', 'ramen', [sp('xiaoxue', 'happy', 'L')], { cardId: 'xiaoxue', text: '溏心蛋分你一半，别客气。' }, [{ text: '接过来', next: 's6' }]),
    S('s6', 5, '拉面店·饭后', 'ramen', [sp('xiaoxue', 'normal', 'L')], { cardId: 'xiaoxue', text: '下周同一时间，还一起来？' }, [
      { text: '拉钩约定', next: 's7' },
      { text: '笑而不语', next: 's8' },
    ]),
    S('s7', 6, '街道·夜', 'street_night', [sp('xiaoxue', 'happy', 'L')], { cardId: 'xiaoxue', text: '小拇指勾住的那一下，比拉面还烫。' }, [], true),
    S('s8', 7, '街道·夜', 'street_night', [sp('zhujue', 'normal', 'R')], { cardId: 'zhujue', text: '有些约定，不必说出口也会兑现。' }, [], true),
  ]
  return { title: '校园 · 午休的约定', cards, scenes }
}

function tpl玄幻() {
  const cards = [
    { id: 'qinglan', name: '青岚', accent: '#7fd0a8', params: { skin: '#f6c9a8', hair: '#2e4638', hairStyle: 'bun', outfit: '#dfeee6', accessory: 'hairpin' } },
    { id: 'yunzhou', name: '云舟', accent: '#8fb8d8', params: { skin: '#ffd9c4', hair: '#243043', hairStyle: 'ponytail', outfit: '#3d6b5e', accessory: 'none' } },
  ]
  const S = (id, i, title, bg, sprites, dialog, choices = [], isEnd = false) => ({ id, title, bg, sprites, dialog, choices, isEnd, pos: grid(i) })
  const sp = (cardId, expr, pos) => ({ cardId, expr, pos })
  const scenes = [
    S('s1', 0, '山门·晨', 'gate', [sp('qinglan', 'normal', 'L'), sp('yunzhou', 'normal', 'R')], { cardId: 'qinglan', text: '师弟，掌门让你今日下山历练。' }, [
      { text: '拜别师姐', next: 's2' },
      { text: '询问缘由', next: 's3' },
    ]),
    S('s2', 1, '大殿·香火', 'hall', [sp('qinglan', 'normal', 'L')], { cardId: 'qinglan', text: '香火别断，心也别断。' }, [{ text: '叩首', next: 's4' }]),
    S('s3', 2, '大殿·训话', 'hall', [sp('qinglan', 'angry', 'L')], { cardId: 'qinglan', text: '问那么多做什么——下山就知道了。' }, [{ text: '闭嘴领命', next: 's4' }]),
    S('s4', 3, '竹林', 'bamboo', [sp('yunzhou', 'normal', 'R')], { cardId: 'yunzhou', text: '竹叶落在肩上时，山门已经看不见了。' }, [{ text: '循小径前行', next: 's5' }]),
    S('s5', 4, '夜峰', 'peak', [sp('qinglan', 'normal', 'L')], { cardId: 'qinglan', text: '跟丢了吧？山下的路，比竹林难走。' }, [
      { text: '认输求带', next: 's6' },
      { text: '沉默赶路', next: 's7' },
    ]),
    S('s6', 5, '竹林·月下', 'bamboo', [sp('qinglan', 'happy', 'L')], { cardId: 'qinglan', text: '那牵好，别再丢了。' }, [{ text: '点头', next: 's8' }]),
    S('s7', 6, '夜峰·尽头', 'peak', [sp('yunzhou', 'normal', 'R')], { cardId: 'yunzhou', text: '竹林尽头有灯，有人先到了一步。' }, [{ text: '快步追上', next: 's8' }]),
    S('s8', 7, '山门·回望', 'gate', [sp('qinglan', 'happy', 'L'), sp('yunzhou', 'normal', 'R')], { cardId: 'qinglan', text: '回望时，山门与新日同色。' }, [], true),
  ]
  return { title: '玄幻 · 下山', cards, scenes }
}

function tpl都市() {
  const cards = [
    { id: 'yuwei', name: '雨薇', accent: '#e07aa8', params: { skin: '#ffd9c4', hair: '#7a3550', hairStyle: 'long', outfit: '#c25a8a', accessory: 'headphones' } },
    { id: 'laochen', name: '老陈', accent: '#c9a24a', params: { skin: '#e8b890', hair: '#4a4a52', hairStyle: 'short', outfit: '#5a6b7c', accessory: 'none' } },
  ]
  const S = (id, i, title, bg, sprites, dialog, choices = [], isEnd = false) => ({ id, title, bg, sprites, dialog, choices, isEnd, pos: grid(i) })
  const sp = (cardId, expr, pos) => ({ cardId, expr, pos })
  const scenes = [
    S('s1', 0, '便利店·夜', 'convenience', [sp('yuwei', 'normal', 'L'), sp('laochen', 'normal', 'R')], { cardId: 'laochen', text: '关东煮最后一串，让给小姑娘了。' }, [{ text: '道谢', next: 's2' }]),
    S('s2', 1, '雨夜街', 'street_night', [sp('yuwei', 'normal', 'R')], { cardId: 'yuwei', text: '雨这么大，你送外卖还骑电驴？' }, [{ text: '习惯啦', next: 's3' }]),
    S('s3', 2, '天桥', 'overpass', [sp('yuwei', 'normal', 'L')], { cardId: 'yuwei', text: '我妈催我回老家考编，我还没敢答应。' }, [
      { text: '劝她稳妥', next: 's4' },
      { text: '撑她的梦想', next: 's5' },
    ]),
    S('s4', 3, '天桥·冷风', 'overpass', [sp('yuwei', 'angry', 'L')], { cardId: 'yuwei', text: '稳妥……你们大人就知道稳妥。' }, [{ text: '沉默陪她站着', next: 's6' }]),
    S('s5', 4, '天桥·灯亮', 'overpass', [sp('yuwei', 'happy', 'L')], { cardId: 'yuwei', text: '……你是第一个这么说的人。' }, [{ text: '把伞递过去', next: 's6' }]),
    S('s6', 5, '末班车', 'train', [sp('yuwei', 'normal', 'L'), sp('laochen', 'normal', 'R')], { cardId: 'laochen', text: '末班车进站，雨小了。' }, [{ text: '送到站台', next: 's7' }]),
    S('s7', 6, '站台', 'train', [sp('yuwei', 'happy', 'L')], { cardId: 'yuwei', text: '明天，还坐这班车吗？' }, [{ text: '一定', next: 's8' }]),
    S('s8', 7, '车窗外', 'train', [sp('laochen', 'normal', 'R')], { cardId: 'laochen', text: '车灯把两个人的影子拉得很长。' }, [], true),
  ]
  return { title: '都市 · 雨夜末班车', cards, scenes }
}


function tplRPG村() {
  const cards = [
    { id: 'laozhou', name: '村长老周', accent: '#c9a24a', params: { skin: '#e8b890', hair: '#6b6b5a', hairStyle: 'short', outfit: '#5a6b7c', accessory: 'none' } },
    { id: 'ashi', name: '铁匠阿石', accent: '#e26d5a', params: { skin: '#f6c9a8', hair: '#4a3a2a', hairStyle: 'short', outfit: '#8a5a3a', accessory: 'none' } },
  ]
  // 手工预置关卡（20×12）：'#' 岩壁 '~' 水 'T' 草丛 'f' 花 '.' 草地
  const level = {
    rows: [
      '####################',
      '#........##........#',
      '#..T.....##....f...#',
      '#..T.....##........#',
      '#......~~..........#',
      '#.....~~~~.........#',
      '#......~~..........#',
      '#..................#',
      '#..####....####....#',
      '#..#..#....#f.#....#',
      '#..####....####..T.#',
      '####################',
    ],
    playerStart: { x: 2, y: 9 },
    triggers: [
      { id: 't-zhou', kind: 'npc', x: 5, y: 7, cardId: 'laozhou', name: '村长老周', text: '年轻人，出去历练之前，先去铁匠铺备把趁手的家伙。' },
      { id: 't-shi', kind: 'npc', x: 14, y: 7, cardId: 'ashi', name: '铁匠阿石', text: '剑磨好了——记住，装备是死的，人才是活的。' },
      { id: 't-sign', kind: 'sign', x: 9, y: 6, name: '路牌', text: '北：竹林与夜峰。南：雨夜镇。别在泉水里洗澡。' },
      { id: 't-magic', kind: 'vfx', x: 8, y: 5, name: '魔法阵' },
    ],
  }
  return { schemaId: 'pixelrpg', title: '像素 RPG · 试炼之村', cards, level }
}

// 模板注册表：模板 = { schemaId, build, unlocked }
// schemaId 指向 schema 目录（当前仅 galgame）；未解锁品类不在此放占位条目，
// 立项通过后随其 Schema/Runtime/Renderer 一起接入（见 src/schema/galgameSchema.js）
export const TEMPLATES = [
  { id: 'campus', name: '校园 · 午休的约定', tag: '青涩日常', schemaId: 'galgame', unlocked: true, build: tpl校园, theme: '#6b9bff' },
  { id: 'fantasy', name: '玄幻 · 下山', tag: '东方仙侠', schemaId: 'galgame', unlocked: true, build: tpl玄幻, theme: '#7fd0a8' },
  { id: 'urban', name: '都市 · 雨夜末班车', tag: '现实向', schemaId: 'galgame', unlocked: true, build: tpl都市, theme: '#e07aa8' },
  { id: 'rpgvillage', name: '像素 RPG · 试炼之村', tag: '像素风 · 可走动（实验）', schemaId: 'pixelrpg', unlocked: true, build: tplRPG村, theme: '#7bb661' },
]

export const BG_KINDS = [
  'classroom', 'hallway', 'rooftop', 'street_day', 'street_dusk', 'street_night',
  'ramen', 'gate', 'hall', 'bamboo', 'peak', 'convenience', 'overpass', 'train',
]
