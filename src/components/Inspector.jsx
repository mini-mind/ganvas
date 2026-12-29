import React from 'react'
import { useStore } from '../store.jsx'
import { mark } from '../lib/timing.js'
import { BG_KINDS } from '../data/templates.jsx'
import { mutateParams } from '../art/CharacterSVG.jsx'
import { getChoices, getSprites } from '../schema/galgameSchema.js'
import BgSVG from '../art/BgSVG.jsx'
import CardPortrait from '../art/CardPortrait.jsx'

export default function Inspector() {
  const { state, dispatch } = useStore()
  const { game, currentSceneId, selection } = state
  const scene = game.scenes.find((s) => s.id === currentSceneId)
  if (!scene) return <aside className="inspector" />

  const selSpriteIdx = selection?.type === 'sprite' && selection.sceneId === scene.id ? selection.index : null
  const selChoiceIdx = selection?.type === 'choice' && selection.sceneId === scene.id ? selection.index : null
  const sprite = selSpriteIdx != null ? getSprites(scene)[selSpriteIdx] : null
  const choice = selChoiceIdx != null ? getChoices(scene)[selChoiceIdx] : null
  const spriteCard = sprite ? game.cards.find((c) => c.id === sprite.cardId) : null

  function regen(card) {
    const list = [mutateParams(card.params), mutateParams(card.params), mutateParams(card.params)]
    dispatch({ type: 'candidates', payload: { cardId: card.id, list, prev: card.params } })
    mark('重生成')
  }

  return (
    <aside className="inspector">
      {sprite && spriteCard && (
        <div className="insp-block">
          <div className="insp-title">立绘 · {spriteCard.name}{spriteCard.image ? '（自定义图）' : ''}</div>
          <div className="insp-portrait"><CardPortrait card={spriteCard} expr={sprite.expr} size={110} /></div>
          <div className="insp-row">
            <label>表情</label>
            <div className="chip-row">
              {['normal', 'happy', 'angry'].map((e) => (
                <button key={e} className={`chip ${sprite.expr === e ? 'on' : ''}`} onClick={() => dispatch({ type: 'patchSprite', sceneId: scene.id, index: selSpriteIdx, patch: { expr: e } })}>
                  {{ normal: '平静', happy: '开心', angry: '生气' }[e]}
                </button>
              ))}
            </div>
          </div>
          <div className="insp-row">
            <label>位置</label>
            <div className="chip-row">
              {['L', 'R'].map((p) => (
                <button key={p} className={`chip ${sprite.pos === p ? 'on' : ''}`} onClick={() => dispatch({ type: 'patchSprite', sceneId: scene.id, index: selSpriteIdx, patch: { pos: p } })}>
                  {p === 'L' ? '左侧' : '右侧'}
                </button>
              ))}
            </div>
          </div>
          {!spriteCard.image && <button className="btn accent w-full" onClick={() => regen(spriteCard)}>✨ 改一套立绘（AI）</button>}
          <button className="btn ghost w-full" onClick={() => dispatch({ type: 'removeSprite', sceneId: scene.id, index: selSpriteIdx })}>从本幕移除</button>
        </div>
      )}

      {choice && (
        <div className="insp-block">
          <div className="insp-title">分支选项</div>
          <div className="insp-row">
            <label>文案</label>
            <input value={choice.text} onChange={(e) => dispatch({ type: 'patchChoice', sceneId: scene.id, index: selChoiceIdx, patch: { text: e.target.value } })} />
          </div>
          <div className="insp-row">
            <label>去向</label>
            <em className="target-hint">{choice.next ? `幕 ${game.scenes.findIndex((s) => s.id === choice.next) + 1}` : '未连 — 去流图拖线，或选下方目标'}</em>
          </div>
          <div className="insp-row">
            <div className="target-grid">
              {game.scenes.filter((s) => s.id !== scene.id).map((s, i) => (
                <button key={s.id} className={`target-cell ${choice.next === s.id ? 'on' : ''}`} onClick={() => dispatch({ type: 'setNext', sceneId: scene.id, index: selChoiceIdx, next: s.id })}>
                  {game.scenes.indexOf(s) + 1}. {s.title}
                </button>
              ))}
            </div>
          </div>
          <button className="btn ghost w-full" onClick={() => dispatch({ type: 'removeChoice', sceneId: scene.id, index: selChoiceIdx })}>删除选项</button>
        </div>
      )}

      {!sprite && !choice && (
        <>
          <div className="insp-block">
            <div className="insp-title">本幕 · {scene.title}</div>
            <div className="insp-row">
              <label>幕名</label>
              <input value={scene.title} onChange={(e) => dispatch({ type: 'patchScene', id: scene.id, patch: { title: e.target.value } })} />
            </div>
            <div className="insp-row">
              <label>背景</label>
              <div className="bg-grid">
                {BG_KINDS.map((k) => (
                  <button key={k} className={`bg-thumb ${scene.bg === k ? 'on' : ''}`} title={k} onClick={() => { dispatch({ type: 'patchScene', id: scene.id, patch: { bg: k } }); mark('换背景') }}>
                    <BgSVG kind={k} />
                  </button>
                ))}
              </div>
            </div>
          </div>
          <div className="insp-block">
            <div className="insp-title">出场立绘（{getSprites(scene).length}）</div>
            {getSprites(scene).length === 0 && <p className="insp-hint">从左侧角色卡<b>拖到舞台</b>添加立绘</p>}
            <div className="insp-sprites">
              {getSprites(scene).map((sp, i) => {
                const c = game.cards.find((x) => x.id === sp.cardId)
                return c ? (
                  <button key={i} className="insp-sprite" onClick={() => dispatch({ type: 'select', selection: { type: 'sprite', sceneId: scene.id, index: i } })}>
                    <CardPortrait card={c} expr={sp.expr} size={34} />
                    <span>{c.name}·{{ normal: '平静', happy: '开心', angry: '生气' }[sp.expr]}·{sp.pos === 'L' ? '左' : '右'}</span>
                  </button>
                ) : null
              })}
            </div>
          </div>
          <div className="insp-block">
            <button className="btn danger w-full" onClick={() => { if (game.scenes.length > 1) { dispatch({ type: 'deleteScene', id: scene.id }); dispatch({ type: 'toast', text: '已删除本幕（指向它的分支已断开）', tone: 'warn' }) } else dispatch({ type: 'toast', text: '至少保留一幕', tone: 'warn' }) }}>
              删除本幕
            </button>
          </div>
        </>
      )}
    </aside>
  )
}
