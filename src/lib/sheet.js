// 素材动作表（sprite sheet）工具：程序生成默认素材 + 外部导入（纯本地处理）
import React from 'react'

// 外部动作表导入：读图 → 压宽到 ≤1024px → 返回 dataURL
export async function fileToSheetDataURL(file, maxSide = 1024) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader()
    reader.onload = () => {
      const img = new Image()
      img.onload = () => {
        const scale = Math.min(1, maxSide / Math.max(img.width, img.height))
        if (scale >= 1) return resolve(reader.result)
        const c = document.createElement('canvas')
        c.width = Math.round(img.width * scale)
        c.height = Math.round(img.height * scale)
        c.getContext('2d').drawImage(img, 0, 0, c.width, c.height)
        resolve(c.toDataURL('image/png'))
      }
      img.onerror = reject
      img.src = reader.result
    }
    reader.onerror = reject
    reader.readAsDataURL(file)
  })
}

// 内置默认：主角 4 帧行走图（16×20/帧，程序绘制，零素材依赖）
export function makeHeroWalkSheet() {
  const fw = 16, fh = 20, frames = 4, fps = 6
  const c = document.createElement('canvas')
  c.width = fw * frames
  c.height = fh
  const x = c.getContext('2d')
  const SKIN = '#f6c9a8', HAIR = '#3a2a1a', TUNIC = '#4a6b3a', TUNIC_D = '#3d5530', PANT = '#2e3a4e', BOOT = '#5a3a2a', INK = '#2c2c34'
  for (let f = 0; f < frames; f++) {
    const ox = f * fw
    const swing = f === 1 ? -1 : f === 3 ? 1 : 0
    const R = (rx, ry, rw, rh, color) => { x.fillStyle = color; x.fillRect(ox + rx, ry, rw, rh) }
    R(4, 0, 8, 2, HAIR)
    R(3, 2, 10, 4, SKIN)
    R(3, 2, 10, 1, HAIR)
    R(4, 4, 2, 1, INK)
    R(10, 4, 2, 1, INK)
    R(2, 6, 12, 7, TUNIC)
    R(5, 6, 6, 2, '#f3f4f8')
    R(2, 7, 12, 1, TUNIC_D)
    R(1 + swing, 6, 1, 6, SKIN)
    R(14 - swing, 6, 1, 6, SKIN)
    R(4 + swing, 13, 3, 4, PANT)
    R(9 - swing, 13, 3, 4, PANT)
    R(3 + swing, 17, 4, 2, BOOT)
    R(9 - swing, 17, 4, 2, BOOT)
  }
  return { sheet: c.toDataURL(), fw, fh, frames, fps }
}

// 内置默认：VFX 魔法阵 6 帧（48×48/帧，程序绘制）
export function makeDefaultFxSheet() {
  const fw = 48, fh = 48, frames = 6, fps = 10
  const c = document.createElement('canvas')
  c.width = fw * frames
  c.height = fh
  const x = c.getContext('2d')
  for (let f = 0; f < frames; f++) {
    const ox = f * fw
    const cx = ox + fw / 2, cy = fh / 2
    const r = 6 + f * 3.2
    const alpha = f < 3 ? 0.5 + f * 0.16 : 1 - (f - 2) * 0.32
    x.strokeStyle = `rgba(255, 215, 106, ${alpha})`
    x.lineWidth = 2
    x.beginPath()
    x.arc(cx, cy, r, 0, Math.PI * 2)
    x.stroke()
    x.strokeStyle = `rgba(255, 158, 90, ${alpha * 0.9})`
    x.beginPath()
    for (let i = 0; i < 4; i++) {
      const a = (Math.PI / 2) * i + f * 0.5
      const px = cx + Math.cos(a) * (r + 4)
      const py = cy + Math.sin(a) * (r + 4)
      if (i === 0) x.moveTo(px, py)
      else x.lineTo(px, py)
    }
    x.closePath()
    x.stroke()
    x.fillStyle = `rgba(255, 226, 150, ${alpha})`
    x.fillRect(cx - 1.5, cy - 1.5, 3, 3)
  }
  return { sheet: c.toDataURL(), fw, fh, frames, fps }
}

// 工作流预设：上游发电机清单（生成归它们，测试归 Ganvas）
export const WORKFLOWS = [
  { name: 'agent-sprite-forge', stars: '14.9k★ · MIT',
    desc: 'Codex 技能包：角色动作帧 / 八方向 / 分层地图 / FX / 可玩 HTML 原型',
    how: 'git clone 仓库 → pip install -r requirements.txt → 复制 skills 到 ~/.codex/skills → Codex 里用提示词生成',
    prompt: 'Use $generate2dsprite to create a side-view knight walk animation (4 frames).',
    outputs: 'sheet-transparent.png（横向帧图）直接拖进画布即可播放' },
  { name: '即梦 / 可灵', desc: '国内直出主力，视频向一致性', how: '用下方提示词模板生成 → 导出帧图拖进来' },
  { name: 'LiblibAI / ComfyUI', desc: '工作流 + LoRA 一致性，免费但需装环境', how: '工作流出图 → 拖进来' },
]

// 风格参考提示词模板（复制到即梦 / LiblibAI / ComfyUI 工作流）
export const PROMPT_TEMPLATE = [
  '【像素风 RPG 素材】',
  '风格：16-bit 像素风，与参考图调色板一致，禁止抗锯齿',
  '主体：（角色 / 特效，写清楚）',
  '动作：（待机 / 行走 4 帧 / 挥砍 3 帧 / 施法）',
  '规格：透明背景，逐帧排列成一张横向 sprite sheet',
].join('\n')
