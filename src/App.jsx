import React, { useEffect, useState } from 'react'
import { StoreProvider, useStore, initialState, loadStored, persist } from './store.jsx'
import { gameFromHash } from './lib/share.js'
import { mark } from './lib/timing.js'
import { TEMPLATES } from './data/templates.jsx'
import BgSVG from './art/BgSVG.jsx'
import CardPortrait from './art/CardPortrait.jsx'
import PixelHero from './art/PixelHero.jsx'
import TopBar from './components/TopBar.jsx'
import Toasts from './components/Toasts.jsx'
import StageView from './views/StageView.jsx'
import FlowView from './views/FlowView.jsx'
import RPGStage from './views/RPGStage.jsx'
import PlayMode from './views/PlayMode.jsx'
import { CardModal, CandidatesModal } from './components/Cards.jsx'

const GROUP_TITLES = { galgame: '📖 视觉小说', pixelrpg: '🎲 像素 RPG' }

function TemplatePicker() {
  const { dispatch } = useStore()
  return (
    <div className="picker">
      <div className="picker-head">
        <div className="wordmark">◈ G<span className="wm-accent">A</span>NVAS</div>
        <p className="tagline">Game + Canvas —— 生成素材，进画布测试，链接即玩</p>
        <span className="ver-badge">v0.2 · 设计预览</span>
      </div>
      {Object.keys(GROUP_TITLES).map((sid) => {
        const list = TEMPLATES.filter((t) => t.unlocked && t.schemaId === sid)
        if (!list.length) return null
        return (
          <div key={sid} className="picker-group">
            <div className="picker-group-title">{GROUP_TITLES[sid]}</div>
            <div className="picker-cards">
              {list.map((t) => {
                const g = t.build()
                const c0 = g.cards[0]
                const c1 = g.cards[1] || g.cards[0]
                const previewText = t.schemaId === 'pixelrpg' ? g.level.triggers[0].text : g.scenes[0].dialog.text
                return (
                  <div key={t.id} className="pick-card" style={{ '--theme': t.theme }}
                    onClick={() => { mark('选模板'); dispatch({ type: 'load', game: g }); dispatch({ type: 'toast', text: `已载入「${t.name}」` }) }}>
                    <div className="pick-preview">
                      {t.schemaId === 'pixelrpg' ? (
                        <>
                          <div className="pick-bg rpg-preview-bg" />
                          <div className="pick-chars">
                            <PixelHero size={92} />
                            <CardPortrait card={c0} size={92} />
                          </div>
                          <div className="pick-dialog">{previewText}</div>
                        </>
                      ) : (
                        <>
                          <BgSVG kind={g.scenes[0].bg} className="pick-bg" />
                          <div className="pick-chars">
                            <CardPortrait card={c0} size={110} />
                            <CardPortrait card={c1} size={110} />
                          </div>
                          <div className="pick-dialog">{previewText}</div>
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
      })}
      <div className="picker-foot">
        <span>React 18 · React Flow · 零后端 · 数据压缩进链接</span>
        <a href="https://github.com/mini-mind/ganvas/blob/main/docs/ARCHITECTURE.md" target="_blank" rel="noreferrer">架构文档 ↗</a>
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
    if (share?.scenes?.length || share?.level) {
      return { ...initialState, game: share, currentSceneId: share.scenes?.[0]?.id ?? null, playOpen: true, playFromShare: true }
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
