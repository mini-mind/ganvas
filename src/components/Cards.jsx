import React from 'react'
import { useStore } from '../store.jsx'
import { mark } from '../lib/timing.js'
import { sfx } from '../lib/sfx.js'
import CharacterSVG, { mutateParams } from '../art/CharacterSVG.jsx'
import CardPortrait from '../art/CardPortrait.jsx'

// 真图导入：压到 512px dataURL 存卡上（零后端；localStorage/分享链接都能承载）
function fileToDataURL(file, maxSide = 512) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader()
    reader.onload = () => {
      const img = new Image()
      img.onload = () => {
        const scale = Math.min(1, maxSide / Math.max(img.width, img.height))
        const w = Math.round(img.width * scale)
        const h = Math.round(img.height * scale)
        const canvas = document.createElement('canvas')
        canvas.width = w
        canvas.height = h
        canvas.getContext('2d').drawImage(img, 0, 0, w, h)
        resolve(canvas.toDataURL('image/jpeg', 0.85))
      }
      img.onerror = reject
      img.src = reader.result
    }
    reader.onerror = reject
    reader.readAsDataURL(file)
  })
}

const ACC_LABEL = { none: '无饰', ribbon: '丝带', glasses: '眼镜', headphones: '耳机', hairpin: '发夹' }

export function CardDrawer() {
  const { state, dispatch } = useStore()
  const { game } = state
  return (
    <aside className="drawer">
      <div className="drawer-title">角色卡</div>
      {game.cards.map((c) => (
        <div
          key={c.id}
          className="card-item"
          draggable
          onDragStart={(e) => e.dataTransfer.setData('text/cardId', c.id)}
          onClick={() => dispatch({ type: 'openCard', id: c.id })}
          title="拖到舞台添加立绘；点击编辑角色卡"
        >
          <CardPortrait card={c} size={44} />
          <div className="card-meta">
            <b style={{ color: c.accent }}>{c.name}</b>
            <span>{c.image ? '自定义立绘' : `${c.params.hairStyle} · ${ACC_LABEL[c.params.accessory] || ''}`}</span>
          </div>
        </div>
      ))}
      <div className="drawer-hint">拖到舞台 = 添加立绘<br />点击 = 编辑角色卡</div>
    </aside>
  )
}

export function CardModal() {
  const { state, dispatch } = useStore()
  const { game, cardModalId } = state
  const c = game?.cards.find((x) => x.id === cardModalId)
  if (!c) return null

  async function handleFile(e) {
    const file = e.target.files?.[0]
    e.target.value = ''
    if (!file) return
    try {
      const dataURL = await fileToDataURL(file)
      dispatch({ type: 'patchCard', id: c.id, patch: { image: dataURL } })
      mark('导入真图')
      sfx.apply()
      dispatch({ type: 'toast', text: `「${c.name}」已换上你的图（自动压缩到 512px，所有幕同步）` })
    } catch {
      dispatch({ type: 'toast', text: '图片读取失败，换一张试试', tone: 'warn' })
    }
  }

  return (
    <div className="modal-mask" onClick={() => dispatch({ type: 'closeCard' })}>
      <div className="modal card-modal" onClick={(e) => e.stopPropagation()}>
        <div className="modal-head">
          <b>角色卡 · {c.name}</b>
          <button className="x" onClick={() => dispatch({ type: 'closeCard' })}>✕</button>
        </div>
        <div className="card-modal-body">
          <CardPortrait card={c} size={150} />
          <div className="card-modal-form">
            <label>名字 <input value={c.name} onChange={(e) => dispatch({ type: 'patchCard', id: c.id, patch: { name: e.target.value } })} /></label>
            <label>主题色 <input type="color" value={c.accent} onChange={(e) => dispatch({ type: 'patchCard', id: c.id, patch: { accent: e.target.value } })} /></label>
            {c.image ? (
              <>
                <p className="insp-hint">🖼 自定义立绘生效中（所有幕已同步；真图模式下表情不区分）</p>
                <button className="btn ghost w-full" onClick={() => { dispatch({ type: 'patchCard', id: c.id, patch: { image: null } }); sfx.click(); dispatch({ type: 'toast', text: '已移除自定义立绘，回到参数形象' }) }}>移除自定义立绘</button>
              </>
            ) : (
              <>
                <label className="btn ghost w-full upload-label">
                  🖼 上传你的图作立绘（本地处理，不上传服务器）
                  <input type="file" accept="image/*" hidden onChange={handleFile} />
                </label>
                <button className="btn accent w-full" onClick={() => {
                  const list = [mutateParams(c.params), mutateParams(c.params), mutateParams(c.params)]
                  dispatch({ type: 'candidates', payload: { cardId: c.id, list, prev: c.params } })
                  mark('重生成')
                }}>✨ 改一套立绘（AI）</button>
              </>
            )}
            <p className="insp-hint">真图与 AI 方案都全幕同步；你自己的素材从这一步进来</p>
          </div>
        </div>
      </div>
    </div>
  )
}

export function CandidatesModal() {
  const { state, dispatch } = useStore()
  const { game, candidates } = state
  if (!candidates) return null
  const card = game.cards.find((x) => x.id === candidates.cardId)
  const usedCount = game.scenes.filter((s) => s.sprites.some((sp) => sp.cardId === candidates.cardId)).length
  function apply(params) {
    dispatch({ type: 'applyCandidate', cardId: candidates.cardId, params })
    mark('应用立绘')
    sfx.apply()
    dispatch({ type: 'toast', text: `「${card.name}」新形象已同步到 ${usedCount} 幕` })
  }
  return (
    <div className="modal-mask" onClick={() => dispatch({ type: 'closeCandidates' })}>
      <div className="modal candidates-modal" onClick={(e) => e.stopPropagation()}>
        <div className="modal-head">
          <b>✨ 改一套立绘 · {card.name} <span className="dim">（挑一个方向）</span></b>
          <button className="x" onClick={() => dispatch({ type: 'closeCandidates' })}>✕</button>
        </div>
        <div className="cand-row">
          {candidates.list.map((p, i) => (
            <div key={i} className="cand-cell">
              <CharacterSVG params={{ ...p, accent: card.accent }} size={140} />
              <button className="btn accent" onClick={() => apply(p)}>采用 方案 {'ABC'[i]}</button>
            </div>
          ))}
        </div>
        <div className="modal-foot">
          <button className="btn ghost" onClick={() => apply(candidates.prev)}>换回原样</button>
          <span className="dim">不满意可再点一次"改一套"，每次方向不同</span>
        </div>
      </div>
    </div>
  )
}
