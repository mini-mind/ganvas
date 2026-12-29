import React, { useState } from 'react'
import { useStore } from '../store.jsx'
import { mark } from '../lib/timing.js'
import { sfx } from '../lib/sfx.js'
import { getChoices, getDialog, getSprites, getTitle, isEnd } from '../schema/galgameSchema.js'
import BgSVG from '../art/BgSVG.jsx'
import CardPortrait from '../art/CardPortrait.jsx'
import Inspector from '../components/Inspector.jsx'
import { CardDrawer } from '../components/Cards.jsx'

export default function StageView() {
  const { state, dispatch } = useStore()
  const { game, currentSceneId, selection } = state
  const scene = game.scenes.find((s) => s.id === currentSceneId) || game.scenes[0]
  const idx = game.scenes.indexOf(scene)
  const [dropHint, setDropHint] = useState(false)

  const card = (id) => game.cards.find((c) => c.id === id)
  const choices = getChoices(scene)
  const dialog = getDialog(scene)
  const sprites = getSprites(scene)

  function select(sel) {
    dispatch({ type: 'select', selection: sel })
  }

  function onDrop(e) {
    e.preventDefault()
    setDropHint(false)
    const cardId = e.dataTransfer.getData('text/cardId')
    if (!cardId) return
    const rect = e.currentTarget.getBoundingClientRect()
    const pos = (e.clientX - rect.left) / rect.width < 0.5 ? 'L' : 'R'
    dispatch({ type: 'addSprite', sceneId: scene.id, cardId, pos })
    mark('拖入立绘')
    sfx.confirm()
    dispatch({ type: 'toast', text: `已把「${card(cardId)?.name}」摆上舞台（${pos === 'L' ? '左' : '右'}）` })
  }

  return (
    <div className="stage-layout">
      <CardDrawer />
      <div className="stage-main">
        <div
          className={`stage-wrap ${dropHint ? 'dropping' : ''}`}
          onDragOver={(e) => {
            e.preventDefault()
            setDropHint(true)
          }}
          onDragLeave={() => setDropHint(false)}
          onDrop={onDrop}
        >
          <div className="stage" onClick={() => select({ type: 'scene', sceneId: scene.id })}>
            <div className="stage-fade" key={scene.id}>
              <BgSVG kind={scene.bg} className="stage-bg" />
              {sprites.map((sp, i) => {
                const c = card(sp.cardId)
                if (!c) return null
                const speaking = dialog.cardId === sp.cardId
                const isSel = selection?.type === 'sprite' && selection.sceneId === scene.id && selection.index === i
                return (
                  <div
                    key={i}
                    className={`stage-sprite ${sp.pos === 'L' ? 'pos-L' : 'pos-R'} ${isSel ? 'sel' : ''} ${speaking ? 'speaking' : ''}`}
                    onClick={(e) => {
                      e.stopPropagation()
                      sfx.click()
                      select({ type: 'sprite', sceneId: scene.id, index: i })
                    }}
                  >
                    <CardPortrait card={c} expr={sp.expr} size={260} dim={!speaking} />
                  </div>
                )
              })}
            </div>
            <div className="dialog-box" onClick={(e) => e.stopPropagation()}>
              <div className="name-row">
                <select
                  className="name-plate"
                  style={{ borderColor: card(dialog.cardId)?.accent, color: card(dialog.cardId)?.accent }}
                  value={dialog.cardId || ''}
                  onChange={(e) => dispatch({ type: 'patchScene', id: scene.id, patch: { dialog: { ...dialog, cardId: e.target.value } } })}
                >
                  {game.cards.map((c) => (
                    <option key={c.id} value={c.id}>{c.name}</option>
                  ))}
                </select>
                <span className="scene-title-tag">{getTitle(scene)}</span>
              </div>
              <div
                className="dialog-text"
                contentEditable
                suppressContentEditableWarning
                onBlur={(e) => {
                  const t = e.currentTarget.textContent.trim()
                  if (t && t !== dialog.text) {
                    dispatch({ type: 'patchScene', id: scene.id, patch: { dialog: { ...dialog, text: t } } })
                    mark('改台词')
                  }
                }}
              >
                {dialog.text}
              </div>
              {choices.length > 0 && (
                <div className="choice-pills">
                  {choices.map((ch, i) => (
                    <span key={i} className={`choice-pill ${ch.next ? 'linked' : 'unlinked'} ${selection?.type === 'choice' && selection.index === i ? 'sel' : ''}`} onClick={(e) => { e.stopPropagation(); sfx.click(); select({ type: 'choice', sceneId: scene.id, index: i }) }}>
                      <input
                        value={ch.text}
                        onChange={(e) => dispatch({ type: 'patchChoice', sceneId: scene.id, index: i, patch: { text: e.target.value } })}
                        onClick={(e) => e.stopPropagation()}
                      />
                      <em>{ch.next ? `→ 幕${game.scenes.findIndex((s) => s.id === ch.next) + 1}` : '→ 未连'}</em>
                    </span>
                  ))}
                  <button className="pill-add" onClick={(e) => { e.stopPropagation(); sfx.click(); dispatch({ type: 'addChoice', sceneId: scene.id }) }}>＋选项</button>
                </div>
              )}
              {choices.length === 0 && (
                <div className="choice-empty">
                  <button onClick={(e) => { e.stopPropagation(); sfx.click(); dispatch({ type: 'addChoice', sceneId: scene.id }) }}>＋给这一幕加分支选项</button>
                </div>
              )}
            </div>
          </div>
          <div className="stage-stepper">
            <button disabled={idx <= 0} onClick={() => dispatch({ type: 'gotoScene', id: game.scenes[idx - 1].id })}>‹</button>
            <span>幕 {idx + 1} / {game.scenes.length}</span>
            <button disabled={idx >= game.scenes.length - 1} onClick={() => dispatch({ type: 'gotoScene', id: game.scenes[idx + 1].id })}>›</button>
            <span className="sp" />
            <button onClick={() => { dispatch({ type: 'addScene', afterId: scene.id }); mark('新幕') }}>＋ 新幕</button>
            <button className={isEnd(scene) ? 'end-on' : ''} onClick={() => dispatch({ type: 'patchScene', id: scene.id, patch: { isEnd: !isEnd(scene) } })}>
              {isEnd(scene) ? '✓ 结局幕' : '设为结局'}
            </button>
          </div>
        </div>
      </div>
      <Inspector />
    </div>
  )
}
