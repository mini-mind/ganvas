import React, { useEffect, useRef, useState } from 'react'
import { useStore } from '../store.jsx'
import { mark } from '../lib/timing.js'
import { sfx } from '../lib/sfx.js'
import { getLevel, runtime } from '../schema/pixelRPGSchema.js'
import CardPortrait from '../art/CardPortrait.jsx'
import PixelHero from '../art/PixelHero.jsx'
import SpriteAnim from '../art/SpriteAnim.jsx'
import SheetUploadBox from '../components/SheetUploadBox.jsx'
import { mutateParams } from '../art/CharacterSVG.jsx'
import { makeHeroWalkSheet, makeDefaultFxSheet, PROMPT_TEMPLATE } from '../lib/sheet.js'

const TILE_CLASS = { '#': 't-rock', '~': 't-water', T: 't-grass', f: 't-flower', '.': 't-ground' }
const DIRS = {
  ArrowUp: [0, -1], ArrowDown: [0, 1], ArrowLeft: [-1, 0], ArrowRight: [1, 0],
  w: [0, -1], s: [0, 1], a: [-1, 0], d: [1, 0],
  W: [0, -1], S: [0, 1], A: [-1, 0], D: [1, 0],
}
const PANEL_TITLE = { hero: '主角 · 动作素材', npc: 'NPC · 素材面板', vfx: '特效 · 素材面板' }

export default function RPGStage() {
  const { state, dispatch } = useStore()
  const { game, candidates, cardModalId } = state
  const level = getLevel(game)
  const [pos, setPos] = useState(level.playerStart)
  const [facing, setFacing] = useState(1)
  const [dialog, setDialog] = useState(null)
  const [panel, setPanel] = useState(null) // {type:'hero'|'npc'|'vfx', trigger?}
  const [refOpen, setRefOpen] = useState(false)
  const [view, setView] = useState({ x: 0, y: 0, k: 1 })
  const posRef = useRef(pos)
  const busyRef = useRef(false)
  const movedMarked = useRef(false)
  const viewportRef = useRef(null)
  const panRef = useRef(null)
  const viewRef = useRef(view)

  // 一次性初始化：内置默认素材（主角走图 + 池中魔法阵），已上传则不动
  useEffect(() => {
    if (!level.playerAnim) dispatch({ type: 'patchLevel', patch: { playerAnim: makeHeroWalkSheet() } })
    const vfx = (level.triggers || []).find((t) => t.kind === 'vfx')
    if (vfx && !vfx.anim) dispatch({ type: 'patchTrigger', triggerId: vfx.id, patch: { anim: makeDefaultFxSheet() } })
  }, [level])

  useEffect(() => { posRef.current = pos }, [pos])
  useEffect(() => { viewRef.current = view }, [view])
  useEffect(() => {
    busyRef.current = !!dialog || !!candidates || !!cardModalId || !!panel || refOpen
  }, [dialog, candidates, cardModalId, panel, refOpen])

  const cardOf = (id) => game.cards.find((c) => c.id === id)

  function openDialog(t) {
    setDialog(t)
    mark('RPG对话')
    sfx.confirm()
  }

  // 关闭前从 DOM 回读台词（修复：编辑后立即关闭时 blur 丢弃编辑）
  function closeDialog() {
    if (!dialog) return setDialog(null)
    const el = document.querySelector('.rpg-dialog .dialog-text')
    const t = el?.textContent.trim()
    if (el && t && t !== dialog.text) {
      dispatch({ type: 'patchTrigger', triggerId: dialog.id, patch: { text: t } })
      mark('RPG改台词')
      dispatch({ type: 'toast', text: '台词已改——不用重新生成，这就是画布的用处' })
    }
    setDialog(null)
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
      const tag = e.target?.tagName
      if (tag === 'INPUT' || tag === 'TEXTAREA' || e.target?.isContentEditable) return
      const dir = DIRS[e.key]
      if (dir) {
        e.preventDefault()
        doStep(dir[0], dir[1])
      } else if ((e.key === 'e' || e.key === 'E' || e.key === 'Escape') && dialog) {
        closeDialog()
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [level, dialog])

  // —— 画布平移 / 缩放（OiiOii 式无限画布）——
  function onViewportPointerDown(e) {
    if (e.target.closest('.rpg-entity, .rpg-player, .rpg-dialog, .side-panel, .zoom-ctrl, .rpg-ref-btn, button, input, select, textarea')) return
    const v = viewRef.current
    panRef.current = { px: e.clientX, py: e.clientY, vx: v.x, vy: v.y, moved: false }
    e.currentTarget.setPointerCapture(e.pointerId)
    e.currentTarget.classList.add('panning')
  }
  function onViewportPointerMove(e) {
    const p = panRef.current
    if (!p) return
    const dx = e.clientX - p.px, dy = e.clientY - p.py
    if (Math.abs(dx) + Math.abs(dy) > 4) p.moved = true
    setView((v) => ({ ...v, x: p.vx + dx, y: p.vy + dy }))
  }
  function onViewportPointerUp(e) {
    const p = panRef.current
    e.currentTarget.classList.remove('panning')
    panRef.current = null
    if (p && !p.moved) {
      if (panel) setPanel(null)
      else if (dialog) closeDialog()
    }
  }
  function zoomAt(factor) {
    const el = viewportRef.current
    if (!el) return
    const rect = el.getBoundingClientRect()
    const v = viewRef.current
    const k2 = Math.min(2.2, Math.max(0.5, v.k * factor))
    const cx = rect.width / 2, cy = rect.height / 2
    const wx = (cx - v.x) / v.k, wy = (cy - v.y) / v.k
    setView({ k: k2, x: cx - wx * k2, y: cy - wy * k2 })
  }
  function onWheel(e) {
    e.preventDefault()
    zoomAt(e.deltaY < 0 ? 1.12 : 1 / 1.12)
  }

  function saveSheet(anim) {
    if (panel?.type === 'hero') {
      dispatch({ type: 'patchLevel', patch: { playerAnim: anim, heroHistory: [...(level.heroHistory || []), anim].slice(-8) } })
      mark('素材动作上传')
      dispatch({ type: 'toast', text: '主角动作表已放进游戏——走两步看看' })
    } else if (panel?.type === 'npc') {
      dispatch({ type: 'patchTrigger', triggerId: panel.trigger.id, patch: { anim, animHistory: [...(panel.trigger.animHistory || []), anim].slice(-8) } })
      mark('素材动作上传')
      dispatch({ type: 'toast', text: `「${panel.trigger.name}」已换成你的动作（不用重新生成）` })
    } else if (panel?.type === 'vfx') {
      dispatch({ type: 'patchTrigger', triggerId: panel.trigger.id, patch: { anim, animHistory: [...(panel.trigger.animHistory || []), anim].slice(-8) } })
      mark('素材特效上传')
      dispatch({ type: 'toast', text: '特效已替换——这张就是你在游戏里看到的最终效果' })
    }
    sfx.apply()
    setPanel(null)
  }

  async function addRef(e) {
    const file = e.target.files?.[0]
    e.target.value = ''
    if (!file) return
    try {
      const { fileToSheetDataURL } = await import('../lib/sheet.js')
      const url = await fileToSheetDataURL(file, 256)
      dispatch({ type: 'patchGame', patch: { refs: [...(game.refs || []), url] } })
      mark('参考图上传')
    } catch {
      dispatch({ type: 'toast', text: '图片读取失败', tone: 'warn' })
    }
  }

  function copyPrompt() {
    if (navigator.clipboard?.writeText) {
      navigator.clipboard.writeText(PROMPT_TEMPLATE).then(() => {
        mark('提示词复制')
        dispatch({ type: 'toast', text: '提示词已复制——贴进即梦/LiblibAI，素材回来拖进来' })
      }).catch(() => dispatch({ type: 'toast', text: PROMPT_TEMPLATE }))
    } else dispatch({ type: 'toast', text: PROMPT_TEMPLATE })
  }

  const npc = dialog?.kind === 'npc' ? dialog : null
  const npcCard = npc ? cardOf(npc.cardId) : null
  const vfxTriggers = (level.triggers || []).filter((t) => t.kind === 'vfx')
  const panelCard = panel?.type === 'npc' ? cardOf(panel.trigger.cardId) : null
  const panelPreview = panel?.type === 'hero'
    ? (level.playerAnim && <SpriteAnim anim={level.playerAnim} size={72} />)
    : panel?.type === 'npc'
      ? (panel.trigger.anim ? <SpriteAnim anim={panel.trigger.anim} size={72} /> : <CardPortrait card={panelCard} size={72} />)
      : (panel?.trigger.anim ? <SpriteAnim anim={panel.trigger.anim} size={72} /> : null)

  return (
    <div className="stage-main">
      <div
        className="rpg-viewport"
        ref={viewportRef}
        onPointerDown={onViewportPointerDown}
        onPointerMove={onViewportPointerMove}
        onPointerUp={onViewportPointerUp}
        onWheel={onWheel}
      >
        <div className="rpg-world" style={{ transform: `translate(${view.x}px, ${view.y}px) scale(${view.k})` }}>
          <div className="rpg-map" style={{ '--cols': level.rows[0].length }}>
            {level.rows.map((row, y) =>
              row.split('').map((ch, x) => (
                <div key={`${x},${y}`} className={`rpg-tile ${TILE_CLASS[ch] || 't-ground'} ${(x + y) % 2 ? 'alt' : ''}`} style={{ gridColumn: x + 1, gridRow: y + 1 }} />
              )),
            )}
            {vfxTriggers.map((t) => (
              <div key={t.id} className="rpg-entity rpg-vfx" style={{ gridColumn: t.x + 1, gridRow: t.y + 1 }} title="点击替换特效" onClick={(e) => { e.stopPropagation(); setPanel({ type: 'vfx', trigger: t }) }}>
                {t.anim && <SpriteAnim anim={t.anim} size={52} />}
                <span className="rpg-vfx-label">魔法阵 · 点击换</span>
              </div>
            ))}
            {(level.triggers || []).filter((t) => t.kind === 'npc').map((t) => (
              <div key={t.id} className="rpg-entity" style={{ gridColumn: t.x + 1, gridRow: t.y + 1 }} onClick={(e) => { e.stopPropagation(); openDialog(t) }}>
                {t.anim
                  ? <SpriteAnim anim={t.anim} size={48} />
                  : <CardPortrait card={cardOf(t.cardId)} size={52} />}
                <span className="rpg-npc-name">{t.name}{t.anim ? ' · 已换动作' : ''}</span>
              </div>
            ))}
            {(level.triggers || []).filter((t) => t.kind === 'sign').map((t) => (
              <div key={t.id} className="rpg-entity" style={{ gridColumn: t.x + 1, gridRow: t.y + 1 }} onClick={(e) => { e.stopPropagation(); openDialog(t) }}>
                <span className="rpg-sign">🪧</span>
              </div>
            ))}
            <div className="rpg-player" style={{ gridColumn: pos.x + 1, gridRow: pos.y + 1 }} title="点击替换主角动作表" onClick={(e) => { e.stopPropagation(); setPanel({ type: 'hero' }) }}>
              {level.playerAnim
                ? <SpriteAnim anim={level.playerAnim} size={44} />
                : <PixelHero facing={facing} size={44} />}
            </div>
          </div>
        </div>

        {dialog && (
          <div className="dialog-box rpg-dialog" onClick={(e) => e.stopPropagation()}>
            <div className="name-row">
              <span className="name-plate" style={{ borderColor: npcCard?.accent || '#c9a24a', color: npcCard?.accent || '#c9a24a' }}>{dialog.name}</span>
              <span className="sp" />
              <button className="pill-x" onClick={() => closeDialog()}>✕ 关闭（E）</button>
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
                {!npcCard?.image && (
                  <button className="btn ghost" onClick={() => setPanel({ type: 'npc', trigger: dialog })}>🖼 上传动作表</button>
                )}
                {!npcCard?.image && !dialog.anim && (
                  <button className="btn accent" onClick={() => {
                    const card = cardOf(npc.cardId)
                    const list = [mutateParams(card.params), mutateParams(card.params), mutateParams(card.params)]
                    dispatch({ type: 'candidates', payload: { cardId: npc.cardId, list, prev: card.params } })
                    mark('RPG换装')
                  }}>✨ 改一套形象（全图同步）</button>
                )}
                {dialog.anim && <span className="dim insp-hint">此 NPC 使用你的动作表素材</span>}
              </div>
            )}
          </div>
        )}

        <button className="rpg-ref-btn" title="风格参考图 + 提示词模板" onClick={(e) => { e.stopPropagation(); setRefOpen((v) => !v) }}>🎨 参考图</button>

        <div className="zoom-ctrl">
          <button title="放大" onClick={() => zoomAt(1.2)}>＋</button>
          <button title="缩小" onClick={() => zoomAt(1 / 1.2)}>－</button>
          <button title="复位" onClick={() => setView({ x: 0, y: 0, k: 1 })}>⌂</button>
        </div>
        <span className="rpg-hint" style={{ position: 'absolute', left: 14, bottom: 16, zIndex: 5 }}>拖空白处平移 · 滚轮缩放 · 方向键/WASD 移动 · 撞人对话</span>

        {panel && (
          <div className="side-panel" onClick={(e) => e.stopPropagation()}>
            <div className="side-head">
              <b>{PANEL_TITLE[panel.type]}</b>
              <button className="x" onClick={() => setPanel(null)}>✕</button>
            </div>
            {panelPreview && <div className="side-preview">{panelPreview}</div>}
            <div className="side-sec">
              <div className="side-sec-title">换素材（选横向 sprite sheet，立刻在地图里动）</div>
              <SheetUploadBox
                defaults={panel.type === 'hero' ? { fw: 16, fh: 20, frames: 4, fps: 6 } : panel.type === 'vfx' ? { fw: 48, fh: 48, frames: 6, fps: 10 } : { fw: 32, fh: 32, frames: 4, fps: 8 }}
                onSaved={saveSheet}
              />
            </div>
            {(() => {
              const hist = panel.type === 'hero' ? (level.heroHistory || []) : (panel.trigger.animHistory || [])
              const cur = panel.type === 'hero' ? level.playerAnim : panel.trigger.anim
              if (!hist.length) return null
              return (
                <div className="side-sec">
                  <div className="side-sec-title">历史版本（点击设为选定——交给游戏的版本）</div>
                  <div className="hist-row">
                    {hist.map((h, i) => (
                      <div key={i} className={`hist-cell ${h.sheet === cur?.sheet ? 'on' : ''}`} title={`版本 ${i + 1}`} onClick={() => {
                        if (panel.type === 'hero') dispatch({ type: 'patchLevel', patch: { playerAnim: h } })
                        else dispatch({ type: 'patchTrigger', triggerId: panel.trigger.id, patch: { anim: h } })
                        sfx.click()
                      }}>
                        <SpriteAnim anim={h} size={40} />
                      </div>
                    ))}
                  </div>
                </div>
              )
            })()}
            <div className="side-sec">
              <div className="side-sec-title">其它操作</div>
              {panel.type === 'hero' && (
                <button className="btn ghost w-full" onClick={() => saveSheet(makeHeroWalkSheet())}>恢复默认走图</button>
              )}
              {panel.type === 'vfx' && (
                <button className="btn ghost w-full" onClick={() => saveSheet(makeDefaultFxSheet())}>恢复默认魔法阵</button>
              )}
              {panel.type === 'npc' && panel.trigger.anim && (
                <button className="btn ghost w-full" onClick={() => { dispatch({ type: 'patchTrigger', triggerId: panel.trigger.id, patch: { anim: null } }); setPanel(null); dispatch({ type: 'toast', text: '已恢复立绘形象' }) }}>移除动作表，恢复立绘</button>
              )}
              {panel.type === 'npc' && panelCard && !panelCard.image && !panel.trigger.anim && (
                <button className="btn accent w-full" style={{ marginTop: 8 }} onClick={() => {
                  const card = panelCard
                  const list = [mutateParams(card.params), mutateParams(card.params), mutateParams(card.params)]
                  dispatch({ type: 'candidates', payload: { cardId: card.id, list, prev: card.params } })
                  mark('RPG换装')
                }}>✨ 改一套形象（全图同步）</button>
              )}
            </div>
            <div className="side-sec">
              <div className="side-sec-title">生成提示词（贴进即梦 / LiblibAI / agent-sprite-forge）</div>
              <div className="side-prompt">{PROMPT_TEMPLATE}</div>
              <button className="btn accent w-full" onClick={copyPrompt}>复制提示词</button>
            </div>
          </div>
        )}

        {refOpen && (
          <div className="ref-panel" onClick={(e) => e.stopPropagation()}>
            <div className="insp-title">🎨 风格参考图 <span className="dim">（生成素材时对照这些）</span></div>
            <div className="ref-grid">
              {(game.refs || []).map((r, i) => (
                <div key={i} className="ref-cell">
                  <img src={r} alt={`参考${i + 1}`} />
                  <button className="ref-del" onClick={() => dispatch({ type: 'patchGame', patch: { refs: game.refs.filter((_, j) => j !== i) } })}>✕</button>
                </div>
              ))}
              {(game.refs || []).length === 0 && <p className="insp-hint">把你觉得"对味"的风格图传 1-3 张</p>}
            </div>
            <label className="btn ghost w-full upload-label">
              ＋ 添加参考图（本地处理）
              <input type="file" accept="image/*" hidden onChange={addRef} />
            </label>
            <div className="ref-prompt">
              <div className="insp-title">提示词模板</div>
              <pre className="ref-prompt-text">{PROMPT_TEMPLATE}</pre>
              <button className="btn accent w-full" onClick={copyPrompt}>复制，贴进即梦 / LiblibAI</button>
            </div>
          </div>
        )}
      </div>
    </div>
  )
}
