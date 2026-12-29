import React, { useEffect, useMemo, useState } from 'react'
import { useStore } from '../store.jsx'
import { mark } from '../lib/timing.js'
import { sfx } from '../lib/sfx.js'
import { runtime, getChoices, getDialog, getSprites } from '../schema/galgameSchema.js'
import BgSVG from '../art/BgSVG.jsx'
import CardPortrait from '../art/CardPortrait.jsx'

// 试玩模式：Runtime 图遍历器驱动（schema 契约），链接即玩
export default function PlayMode({ startSceneId }) {
  const { state, dispatch } = useStore()
  const { game, playFromShare } = state
  const [curId, setCurId] = useState(startSceneId)
  const [shown, setShown] = useState(0) // 打字机进度
  const scene = game.scenes.find((s) => s.id === curId) || game.scenes[0]
  const cardOf = useMemo(() => (id) => game.cards.find((c) => c.id === id), [game])
  const fullText = getDialog(scene)?.text || ''
  const choices = getChoices(scene)
  const typing = shown < fullText.length
  const finished = runtime.isTerminal(scene)

  useEffect(() => {
    setShown(0)
    const t = setInterval(() => {
      setShown((n) => {
        if (n >= fullText.length) {
          clearInterval(t)
          return n
        }
        return n + 1
      })
    }, 26)
    return () => clearInterval(t)
  }, [curId, fullText])

  function advance() {
    if (typing) {
      setShown(fullText.length)
      sfx.click()
      return
    }
    if (finished) {
      mark('试玩通关')
      sfx.apply()
    }
  }

  function pick(next) {
    if (!next) return
    mark('试玩推进')
    sfx.confirm()
    setCurId(next)
  }

  const speaker = cardOf(getDialog(scene)?.cardId)

  return (
    <div className="play-overlay" onClick={advance}>
      <div className="play-top">
        {playFromShare ? <span className="share-badge">🔗 来自分享链接的试玩</span> : <span className="share-badge dim">试玩 · {game.title}</span>}
        <span className="sp" />
        <button className="btn ghost" onClick={(e) => { e.stopPropagation(); dispatch({ type: 'play', open: false }) }}>✕ 退出试玩</button>
      </div>
      <div className="play-stage">
        <div className="stage-fade" key={scene.id}>
          <BgSVG kind={scene.bg} className="play-bg" />
          {getSprites(scene).map((sp, i) => {
            const c = cardOf(sp.cardId)
            if (!c) return null
            const speaking = getDialog(scene)?.cardId === sp.cardId
            return (
              <div key={i} className={`stage-sprite ${sp.pos === 'L' ? 'pos-L' : 'pos-R'} ${speaking ? 'speaking' : ''}`}>
                <CardPortrait card={c} expr={sp.expr} size={300} dim={!speaking} />
              </div>
            )
          })}
        </div>
        <div className="dialog-box play" onClick={(e) => e.stopPropagation()}>
          <div className="name-row">
            <span className="name-plate" style={{ borderColor: speaker?.accent, color: speaker?.accent }}>{speaker?.name}</span>
          </div>
          <div className="dialog-text">
            {fullText.slice(0, shown)}
            {typing && <span className="caret">▍</span>}
          </div>
          {!typing && choices.length > 0 && (
            <div className="play-choices">
              {choices.map((c, i) => (
                <button key={i} onClick={(e) => { e.stopPropagation(); pick(runtime.nextFrom(scene, i)) }}>{c.text}</button>
              ))}
            </div>
          )}
          {!typing && finished && (
            <div className="play-end" onClick={(e) => e.stopPropagation()}>
              <div className="the-end">— 完 —</div>
              <div className="play-end-btns">
                <button className="btn accent" onClick={() => setCurId(game.scenes[0].id)}>↻ 重玩</button>
                {playFromShare && (
                  <button className="btn ghost" onClick={() => dispatch({ type: 'play', open: false })}>打开编辑器，改编我自己的</button>
                )}
              </div>
            </div>
          )}
        </div>
        {!typing && !finished && <div className="click-next">点击任意处继续 ▾</div>}
      </div>
    </div>
  )
}
