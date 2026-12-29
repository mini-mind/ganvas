import React, { useEffect } from 'react'
import { useStore } from '../store.jsx'

function Toast({ t, dispatch }) {
  useEffect(() => {
    const timer = setTimeout(() => dispatch({ type: 'untoast', id: t.id }), 2600)
    return () => clearTimeout(timer)
  }, [t.id, dispatch])
  return (
    <div className={`toast ${t.tone}`} onClick={() => dispatch({ type: 'untoast', id: t.id })}>
      {t.text}
    </div>
  )
}

export default function Toasts() {
  const { state, dispatch } = useStore()
  return (
    <div className="toasts">
      {state.toasts.map((t) => (
        <Toast key={t.id} t={t} dispatch={dispatch} />
      ))}
    </div>
  )
}
