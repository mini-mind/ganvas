// Agent 注册表：每个 Agent 一个专属色，画布卡片 / 分组 / 对话气泡同色系
export const AGENTS = {
  director: { id: 'director', name: '游戏总监', color: '#fd62c9', icon: '🎬', desc: '定方向、控节奏、调度其他 Agent' },
  character: { id: 'character', name: '角色设计师', color: '#eee070', icon: '🧑‍🎨', desc: '像素角色精灵与四方向行走表', kind: 'character', group: '角色' },
  environment: { id: 'environment', name: '场景设计师', color: '#ff7b71', icon: '🏞️', desc: '场景背景与地块', kind: 'scene', group: '场景' },
  vfx: { id: 'vfx', name: '特效师', color: '#579df8', icon: '✨', desc: '触发特效 sprite sheet', kind: 'vfx', group: '特效' },
  preview: { id: 'preview', name: '试玩工程师', color: '#1fe8da', icon: '🕹️', desc: '把选定版本接进试玩场景' },
}

export const STAGES = [
  { id: 'overview', label: '总览' },
  { id: 'character', label: '角色' },
  { id: 'environment', label: '场景' },
  { id: 'vfx', label: '特效' },
  { id: 'preview', label: '试玩' },
]

export const AGENT_FOR_KIND = { character: 'character', scene: 'environment', vfx: 'vfx' }
export const KIND_LABEL = { character: '角色', scene: '场景', vfx: '特效' }
