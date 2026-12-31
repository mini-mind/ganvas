import React, { useEffect, useMemo, useState } from 'react'
import { StoreProvider, useStore, initialState, loadStored, persist } from './store.jsx'
import { gameFromHash } from './lib/share.js'
import { mark } from './lib/timing.js'
import { TEMPLATES } from './data/templates.jsx'
import BgSVG from './art/BgSVG.jsx'
import CardPortrait from './art/CardPortrait.jsx'
import TopBar from './components/TopBar.jsx'
import Toasts from './components/Toasts.jsx'
import StageView from './views/StageView.jsx'
import FlowView from './views/FlowView.jsx'
import PlayMode from './views/PlayMode.jsx'
import RPGStage from './views/RPGStage.jsx'
import PixelHero from './art/PixelHero.jsx'
import { CardModal, CandidatesModal } from './components/Cards.jsx'

function TemplatePicker() {
  const { dispatch } = useStore()
  return (
    <div className="picker">
      <div className="picker-head">
        <h1>◈ Ganvas <span className="dim">demo</span></h1>
        <p>像拼素材一样拼 galgame：选一个模板开始改编 —— 拖立绘、连分支、秒开预览、链接即玩</p>
      </div>
      <div className="picker-cards">
        {TEMPLATES.filter((t) => t.unlocked).map((t) => {
          const g = t.build()
          const c0 = g.cards[0]
          const c1 = g.cards[1] || g.cards[0]
          return (
            <div key={t.id} className="pick-card" style={{ '--theme': t.theme }}
              onClick={() => { mark('选模板'); dispatch({ type: 'load', game: g }); dispatch({ type: 'toast', text: `已载入「${t.name}」— 从左侧拖角色卡到舞台试试` }) }}>
              <div className="pick-preview">
                {t.schemaId === 'pixelrpg' ? (
                  <>
                    <div className="pick-bg rpg-preview-bg" />
                    <div className="pick-chars">
                      <PixelHero size={92} />
                      <CardPortrait card={c0} size={92} />
                    </div>
                    <div className="pick-dialog">{g.level.triggers[0].text}</div>
                  </>
                ) : (
                  <>
                    <BgSVG kind={g.scenes[0].bg} className="pick-bg" />
                    <div className="pick-chars">
                      <CardPortrait card={c0} size={110} />
                      <CardPortrait card={c1} size={110} />
                    </div>
                    <div className="pick-dialog">{g.scenes[0].dialog.text}</div>
                  </>
                )}
              </div>
              <div className="pick-meta">
                <b style={{ color: t.theme }}>{t.name}</b>
                <span>{t.tag} · {t.schemaId === 'pixelrpg' ? `${g.level.triggers.length} 个触发` : `${g.scenes.length} 幕`} · {g.cards.length} 张角色卡</span>
                <button className="btn accent">开始改编 →</button>
              </div>
            </div>
          )
        })}
      </div>
    </div>
  )
}

function Shell() {
  const { state, dispatch } = useStore()
  const { game, view, playOpen, currentSceneId } = state

  useEffect(() => {
    if (game && !playOpen) persist(game)
  }, [game, playOpen])

  if (!game) return <TemplatePicker />

  return (
    <div className="app">
      <TopBar />
      {game.schemaId === 'pixelrpg' ? <RPGStage /> : view === 'stage' ? <StageView /> : <FlowView />}
      {playOpen && <PlayMode startSceneId={currentSceneId || game.scenes[0].id} />}
      <CardModal />
      <CandidatesModal />
      <Toasts />
    </div>
  )
}

export default function App() {
  const [initState] = useState(() => {
    const share = gameFromHash()
    if (share?.scenes?.length) {
      return { ...initialState, game: share, currentSceneId: share.scenes[0].id, playOpen: true, playFromShare: true }
    }
    const stored = loadStored()
    if (stored && (stored.scenes?.length || stored.level)) {
      return { ...initialState, game: stored, currentSceneId: stored.scenes?.[0]?.id ?? null }
    }
    return initialState
  })
  return (
    <StoreProvider initState={initState}>
      <Shell />
    </StoreProvider>
  )
}
