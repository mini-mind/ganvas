import React, { useEffect, useRef, useState } from 'react'
import { useStore } from '../store.jsx'
import { mark } from '../lib/timing.js'
import { sfx } from '../lib/sfx.js'
import { getLevel, runtime, PIXELRPG_SCHEMA } from '../schema/pixelRPGSchema.js'
import CardPortrait from '../art/CardPortrait.jsx'
import PixelHero from '../art/PixelHero.jsx'
import { mutateParams } from '../art/CharacterSVG.jsx'

const TILE_CLASS = { '#': 't-rock', '~': 't-water', T: 't-grass', f: 't-flower', '.': 't-ground' }

const DIRS = {
  ArrowUp: [0, -1], ArrowDown: [0, 1], ArrowLeft: [-1, 0], ArrowRight: [1, 0],
  w: [0, -1], s: [0, 1], a: [-1, 0], d: [1, 0],
  W: [0, -1], S: [0, 1], A: [-1, 0], D: [1, 0],
}

export default function RPGStage() {
  const { state, dispatch } = useStore()
  const { game, candidates, cardModalId } = state
  const level = getLevel(game)
  const [pos, setPos] = useState(level.playerStart)
  const [facing, setFacing] = useState(1)
  const [dialog, setDialog] = useState(null) // 触发的 trigger 对象
  const posRef = useRef(pos)
  const busyRef = useRef(false)
  const movedMarked = useRef(false)

  useEffect(() => {
    posRef.current = pos
  }, [pos])
  useEffect(() => {
    busyRef.current = !!dialog || !!candidates || !!cardModalId
  }, [dialog, candidates, cardModalId])

  const cardOf = (id) => game.cards.find((c) => c.id === id)

  function openDialog(t) {
    setDialog(t)
    mark('RPG对话')
    sfx.confirm()
  }

  function doStep(dx, dy) {
    if (busyRef.current) return
    if (dx) setFacing(dx)
    const r = runtime.step(level, posRef.current, dx, dy)
    if (r.bump) {
      openDialog(r.bump)
      return
    }
    if (r.moved) {
      setPos({ x: r.x, y: r.y })
      if (!movedMarked.current) {
        mark('RPG移动')
        movedMarked.current = true
      }
      const sign = (level.triggers || []).find((t) => t.kind === 'sign' && t.x === r.x && t.y === r.y)
      if (sign) openDialog(sign)
    }
  }

  useEffect(() => {
    function onKey(e) {
      const dir = DIRS[e.key]
      if (dir) {
        e.preventDefault()
        doStep(dir[0], dir[1])
      } else if ((e.key === 'e' || e.key === 'E' || e.key === 'Escape') && dialog) {
        setDialog(null)
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [level, dialog])

  const npc = dialog?.kind === 'npc' ? dialog : null
  const npcCard = npc ? cardOf(npc.cardId) : null

  return (
    <div className="stage-main">
      <div className="rpg-wrap">
        <div className="rpg-map" style={{ '--cols': level.rows[0].length }}>
          {level.rows.map((row, y) =>
            row.split('').map((ch, x) => (
              <div key={`${x},${y}`} className={`rpg-tile ${TILE_CLASS[ch] || 't-ground'} ${(x + y) % 2 ? 'alt' : ''}`} style={{ gridColumn: x + 1, gridRow: y + 1 }} />
            )),
          )}
          {(level.triggers || []).filter((t) => t.kind === 'npc').map((t) => (
            <div key={t.id} className="rpg-entity" style={{ gridColumn: t.x + 1, gridRow: t.y + 1 }} onClick={() => openDialog(t)}>
              <CardPortrait card={cardOf(t.cardId)} size={52} />
              <span className="rpg-npc-name">{t.name}</span>
            </div>
          ))}
          {(level.triggers || []).filter((t) => t.kind === 'sign').map((t) => (
            <div key={t.id} className="rpg-entity" style={{ gridColumn: t.x + 1, gridRow: t.y + 1 }} onClick={() => openDialog(t)}>
              <span className="rpg-sign">🪧</span>
            </div>
          ))}
          <div className="rpg-player" style={{ gridColumn: pos.x + 1, gridRow: pos.y + 1 }}>
            <PixelHero facing={facing} size={44} />
          </div>
          {dialog && (
            <div className="dialog-box rpg-dialog" onClick={(e) => e.stopPropagation()}>
              <div className="name-row">
                <span className="name-plate" style={{ borderColor: npcCard?.accent || '#c9a24a', color: npcCard?.accent || '#c9a24a' }}>{dialog.name}</span>
                <span className="sp" />
                <button className="pill-x" onClick={() => setDialog(null)}>✕ 关闭（E）</button>
              </div>
              <div
                className="dialog-text"
                contentEditable
                suppressContentEditableWarning
                onBlur={(e) => {
                  const t = e.currentTarget.textContent.trim()
                  if (t && t !== dialog.text) {
                    dispatch({ type: 'patchTrigger', triggerId: dialog.id, patch: { text: t } })
                    mark('RPG改台词')
                    dispatch({ type: 'toast', text: '台词已改——不用重新生成，这就是画布的用处' })
                  }
                }}
              >
                {dialog.text}
              </div>
              {npcCard && (
                <div className="rpg-dialog-actions">
                  {npcCard?.image && <span className="dim insp-hint">该角色使用自定义立绘</span>}
                  {!npcCard?.image && (
                    <button className="btn accent" onClick={() => {
                      const card = cardOf(npc.cardId)
                      const list = [mutateParams(card.params), mutateParams(card.params), mutateParams(card.params)]
                      dispatch({ type: 'candidates', payload: { cardId: npc.cardId, list, prev: card.params } })
                      mark('RPG换装')
                    }}>✨ 改一套形象（全图同步）</button>
                  )}
                </div>
              )}
            </div>
          )}
        </div>
        <div className="rpg-controls">
          <div className="rpg-dpad">
            <button onClick={() => doStep(0, -1)}>▲</button>
            <div>
              <button onClick={() => doStep(-1, 0)}>◀</button>
              <button onClick={() => doStep(1, 0)}>▶</button>
            </div>
            <button onClick={() => doStep(0, 1)}>▼</button>
          </div>
          <span className="rpg-hint">方向键 / WASD 移动 · 撞到人触发对话 · 对话文字可以直接改</span>
        </div>
      </div>
    </div>
  )
}

