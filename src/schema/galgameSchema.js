// ===== 三件套分层（顺序合同①的落地）=====
// Schema  = 品类字段契约：编辑器壳只读契约，不写死品类字段
// Runtime = 图遍历器：品类无关算法（当前 galgame = 幕→选项→幕 的线性图）
// Renderer= 呈现层（StageView/PlayMode，galgame 专属，可按 rendererId 换）
// 品类扩展 = 一组 Schema + Runtime + Renderer 配置，编辑器壳无需改动

export const GALGAME_SCHEMA = {
  id: 'galgame',
  label: '视觉小说',
  rendererId: 'vnStage',
  fields: {
    title: 'title',
    background: 'bg',
    sprites: 'sprites',
    dialog: 'dialog',
    choices: 'choices',
    endFlag: 'isEnd',
  },
  expressions: ['normal', 'happy', 'angry'],
}

export const F = GALGAME_SCHEMA.fields

// —— 契约读法（编辑器壳统一走这里，不直接摸字段名）——
export const getTitle = (scene) => scene[F.title] || ''
export const getBackground = (scene) => scene[F.background]
export const getSprites = (scene) => scene[F.sprites] || []
export const getDialog = (scene) => scene[F.dialog] || {}
export const getChoices = (scene) => scene[F.choices] || []
export const isEnd = (scene) => !!scene[F.endFlag]

// —— Runtime：图遍历器 ——
export const runtime = {
  // 某幕选第 choiceIndex 个分支后的去向
  nextFrom(scene, choiceIndex) {
    return getChoices(scene)[choiceIndex]?.next ?? null
  },
  // 终局幕：标记结局，或无分支可选
  isTerminal(scene) {
    return isEnd(scene) || getChoices(scene).length === 0
  },
  choicesOf: getChoices,
}
