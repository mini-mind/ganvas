import React, { useEffect, useState } from 'react'
import { StoreProvider, useStore, initialState, loadStored, persist } from './store.jsx'
import { gameFromHash } from './lib/share.js'
import { mark } from './lib/timing.js'
import { TEMPLATES } from './data/templates.jsx'
import { WORKFLOWS } from './lib/sheet.js'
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
        <span className="ver-badge">v0.5 · 照抄 OiiOii 视觉系统</span>
      </div>
      <div className="how-strip">
        <div className="how-step"><b>① 生成</b><span>任选工作流出素材，预设卡里有提示词</span></div>
        <div className="how-step"><b>② 测试</b><span>拖进画布，当场在自己的游戏里看效果</span></div>
        <div className="how-step"><b>③ 分享</b><span>链接发出去，收集"改一步就成"的反馈</span></div>
      </div>
      <div className="picker-group">
        <div className="picker-group-title">📚 画布工作流五步（每一步都把"选定版本"交给下一步）</div>
        <div className="tut-grid">
          {[
            ['① 整理起始卡片', '上传或生成素材，进对应分组：参考图进参考区，动作表跟实体走'],
            ['② 引用素材', '点主角/NPC/魔法阵 → 侧板里上传或选历史版本，画布引用即建立'],
            ['③ 选定版本', '历史条里点一下，绿框标记的就是"交给游戏的版本"'],
            ['④ 当场验证', '走两步、撞 NPC、看特效——效果不好，回历史条换上一版'],
            ['⑤ 分享收集', '链接发出去，收"改一步就成"的反馈'],
          ].map(([t, d]) => (
            <div key={t} className="how-step"><b>{t}</b><span>{d}</span></div>
          ))}
        </div>
      </div>
      <div className="picker-group">
        <div className="picker-group-title">⚙️ 生成工作流任选（生成归它们，测试归这里）</div>
        <div className="landing-wfs">
          {WORKFLOWS.map((w) => (
            <div key={w.name} className="ref-wf">
              <b>{w.name}</b>{w.stars && <em className="wf-stars">{w.stars}</em>}
              <span>{w.desc}</span>
            </div>
          ))}
        </div>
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
                      <span className="pick-tag" style={{ background: t.theme }}>{t.tag}</span>
                      {t.schemaId === 'pixelrpg' ? (
                        <>
                          <div className="pick-bg rpg-preview-bg" />
                          <div className="pick-chars">
                            <PixelHero size={92} />
                            <CardPortrait card={c0} size={92} />
                          </div>
                          <div className="pick-cover-title">{t.name}</div>
                          <div className="pick-dialog">{previewText}</div>
                        </>
                      ) : (
                        <>
                          <BgSVG kind={g.scenes[0].bg} className="pick-bg" />
                          <div className="pick-chars">
                            <CardPortrait card={c0} size={110} />
                            <CardPortrait card={c1} size={110} />
                          </div>
                          <div className="pick-cover-title">{t.name}</div>
                          <div className="pick-dialog">{previewText}</div>
                        </>
                      )}
                    </div>
                    <div className="pick-meta">
                      <span>{t.schemaId === 'pixelrpg' ? `${g.level.triggers.length} 个触发` : `${g.scenes.length} 幕`} · {g.cards.length} 张角色卡</span>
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
