import React, { useState } from 'react'
import { fileToSheetDataURL } from '../lib/sheet.js'
import SpriteAnim from '../art/SpriteAnim.jsx'

// 外部 sprite sheet 导入：选图 → 设帧参数 → 实时预览 → 放进游戏
export default function SheetUploadBox({ title, defaults = {}, onSaved }) {
  const [temp, setTemp] = useState(null)
  const [err, setErr] = useState('')
  async function pick(e) {
    const file = e.target.files?.[0]
    e.target.value = ''
    if (!file) return
    try {
      const dataURL = await fileToSheetDataURL(file)
      setTemp({ sheet: dataURL, fw: defaults.fw || 32, fh: defaults.fh || 32, frames: defaults.frames || 4, fps: defaults.fps || 8 })
      setErr('')
    } catch {
      setErr('图片读取失败，换一张试试')
    }
  }
  const set = (k) => (e) => setTemp((t) => ({ ...t, [k]: Number(e.target.value) || 1 }))
  return (
    <div className="sheet-box">
      <label className="btn ghost w-full upload-label">
        🖼 选横向 sprite sheet 图片（本地处理，不上传）
        <input type="file" accept="image/*" hidden onChange={pick} />
      </label>
      {err && <p className="insp-hint" style={{ color: 'var(--danger)' }}>{err}</p>}
      {temp && (
        <>
          <div className="sheet-preview-row">
            <img src={temp.sheet} alt="sheet" style={{ maxWidth: '100%', imageRendering: 'pixelated' }} />
          </div>
          <div className="sheet-fields">
            <label>帧数
              <select value={temp.frames} onChange={set('frames')}>{[2, 3, 4, 6, 8].map((n) => <option key={n}>{n}</option>)}</select>
            </label>
            <label>帧宽 <input type="number" min="4" value={temp.fw} onChange={set('fw')} /></label>
            <label>帧高 <input type="number" min="4" value={temp.fh} onChange={set('fh')} /></label>
            <label>帧率
              <select value={temp.fps} onChange={set('fps')}>{[4, 6, 8, 10, 12].map((n) => <option key={n}>{n}</option>)}</select>
            </label>
          </div>
          <div className="sheet-try">
            <span className="dim">预览：</span>
            <SpriteAnim anim={temp} size={44} />
          </div>
          <button className="btn accent w-full" onClick={() => onSaved(temp)}>放进游戏</button>
          <p className="insp-hint">最佳形态：横向单行、方形帧；非方形帧会被拉伸</p>
        </>
      )}
    </div>
  )
}
