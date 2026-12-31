import React, { useEffect, useState } from 'react'
import { StoreProvider, useStore, useProject, load, fromHash } from './store.jsx'
import Home from './home/Home.jsx'
import Settings from './home/Settings.jsx'
import CanvasPage from './canvas/CanvasPage.jsx'

function Toasts() {
  const { state, dispatch } = useStore()
  const t = state.ui.toast
  useEffect(() => {
    if (!t) return
    const id = setTimeout(() => dispatch({ type: 'ui', patch: { toast: null } }), 2000)
    return () => clearTimeout(id)
  }, [t, dispatch])
  if (!t) return null
  return <div className="toasts"><div className="toast" key={t.id}>{t.text}</div></div>
}

function Shell() {
  const p = useProject()
  const { state } = useStore()
  return (
    <>
      {p ? <CanvasPage /> : <Home />}
      {state.ui.settingsOpen && <Settings />}
      <Toasts />
    </>
  )
}

export default function App() {
  const [initState] = useState(() => {
    const s = load()
    const h = fromHash()
    if (h?.nodes) {
      history.replaceState(null, '', location.pathname + location.search)
      return { ...s, projects: [h, ...s.projects.filter((x) => x.id !== h.id)].slice(0, 10), currentId: h.id, ui: { ...s.ui, toast: { id: Date.now(), text: '已打开分享的项目' } } }
    }
    return s
  })
  return (
    <StoreProvider initState={initState}>
      <Shell />
    </StoreProvider>
  )
}
