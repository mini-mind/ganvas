import React, { createContext, useContext, useReducer } from 'react'

// —— 数据模型（冻结版）：
// Game { title, cards: [{id,name,accent,params}], scenes: [{id,title,bg,sprites,dialog,choices,isEnd,pos}] }
// sprite { cardId, expr: normal|happy|angry, pos: L|R }
// choices[i].next = 目标幕 id（流图拖线写入）；引用非拷贝 → 角色卡换装自动全幕同步

const STORAGE_KEY = 'ganvas.game'

export const initialState = {
  game: null,
  view: 'stage', // 'stage' | 'flow'
  currentSceneId: null,
  selection: null, // {type:'scene'|'sprite'|'choice', sceneId, index?}
  playOpen: false,
  playFromShare: false,
  cardModalId: null,
  candidates: null, // {cardId, list:[params×3], prev}
  toasts: [],
}

let toastSeq = 0

function mapScene(game, id, fn) {
  return { ...game, scenes: game.scenes.map((s) => (s.id === id ? fn(s) : s)) }
}

function clearPointingTo(scenes, id) {
  return scenes.map((s) => ({
    ...s,
    choices: s.choices.map((c) => (c.next === id ? { ...c, next: null } : c)),
  }))
}

export function reducer(state, a) {
  switch (a.type) {
    case 'load':
      return { ...state, game: a.game, currentSceneId: a.game.scenes?.[0]?.id || null, selection: null }
    case 'loadShare':
      return { ...state, game: a.game, currentSceneId: a.game.scenes[0]?.id || null, playOpen: true, playFromShare: true }
    case 'setView':
      return { ...state, view: a.view }
    case 'select':
      return { ...state, selection: a.selection, currentSceneId: a.selection?.sceneId || state.currentSceneId }
    case 'gotoScene':
      return { ...state, currentSceneId: a.id, selection: a.selection ?? null }
    case 'patchScene':
      return { ...state, game: mapScene(state.game, a.id, (s) => ({ ...s, ...a.patch })) }
    case 'addScene': {
      const idx = state.game.scenes.findIndex((s) => s.id === a.afterId)
      const id = 's' + Math.random().toString(36).slice(2, 7)
      const after = state.game.scenes[idx]
      const scene = {
        id,
        title: '新幕',
        bg: after?.bg || 'classroom',
        sprites: [],
        dialog: { cardId: state.game.cards[0]?.id || null, text: '……' },
        choices: [],
        isEnd: false,
        pos: { x: (after?.pos?.x ?? 0) + 260, y: after?.pos?.y ?? 0 },
      }
      const scenes = [...state.game.scenes]
      scenes.splice(idx + 1, 0, scene)
      return { ...state, game: { ...state.game, scenes }, currentSceneId: id, selection: null }
    }
    case 'deleteScene': {
      let scenes = clearPointingTo(
        state.game.scenes.filter((s) => s.id !== a.id),
        a.id,
      )
      const cur = state.game.scenes.find((s) => s.id === a.id)
      const i = state.game.scenes.findIndex((s) => s.id === a.id)
      const nextCur = scenes[Math.min(i, scenes.length - 1)]?.id || null
      // 顺延后续幕的流图位置，避免空洞
      scenes = scenes.map((s) => (s.pos.x > (cur?.pos?.x ?? 0) && s.pos.y === cur?.pos?.y ? { ...s, pos: { ...s.pos, x: s.pos.x - 260 } } : s))
      return { ...state, game: { ...state.game, scenes }, currentSceneId: nextCur, selection: null }
    }
    case 'setNext':
      return {
        ...state,
        game: mapScene(state.game, a.sceneId, (s) => ({
          ...s,
          choices: s.choices.map((c, i) => (i === a.index ? { ...c, next: a.next } : c)),
        })),
      }
    case 'patchChoice':
      return {
        ...state,
        game: mapScene(state.game, a.sceneId, (s) => ({
          ...s,
          choices: s.choices.map((c, i) => (i === a.index ? { ...c, ...a.patch } : c)),
        })),
      }
    case 'addChoice':
      return {
        ...state,
        game: mapScene(state.game, a.sceneId, (s) => ({ ...s, choices: [...s.choices, { text: '新选项', next: null }] })),
      }
    case 'removeChoice':
      return {
        ...state,
        game: mapScene(state.game, a.sceneId, (s) => ({ ...s, choices: s.choices.filter((_, i) => i !== a.index) })),
      }
    case 'addSprite':
      return {
        ...state,
        game: mapScene(state.game, a.sceneId, (s) => ({
          ...s,
          sprites: [...s.sprites, { cardId: a.cardId, expr: 'normal', pos: a.pos }],
        })),
      }
    case 'patchSprite':
      return {
        ...state,
        game: mapScene(state.game, a.sceneId, (s) => ({
          ...s,
          sprites: s.sprites.map((sp, i) => (i === a.index ? { ...sp, ...a.patch } : sp)),
        })),
      }
    case 'removeSprite':
      return {
        ...state,
        game: mapScene(state.game, a.sceneId, (s) => ({ ...s, sprites: s.sprites.filter((_, i) => i !== a.index) })),
      }
    case 'patchCard':
      return {
        ...state,
        game: { ...state.game, cards: state.game.cards.map((c) => (c.id === a.id ? { ...c, ...a.patch } : c)) },
      }
    case 'candidates':
      return { ...state, candidates: a.payload, cardModalId: null }
    case 'applyCandidate':
      return {
        ...state,
        candidates: null,
        game: {
          ...state.game,
          cards: state.game.cards.map((c) => (c.id === a.cardId ? { ...c, params: a.params } : c)),
        },
      }
    case 'closeCandidates':
      return { ...state, candidates: null }
    case 'newGame':
      return { ...initialState }
    case 'patchLevel':
      return { ...state, game: { ...state.game, level: { ...state.game.level, ...a.patch } } }
    case 'patchGame':
      return { ...state, game: { ...state.game, ...a.patch } }
    case 'patchTrigger':
      return {
        ...state,
        game: { ...state.game, level: { ...state.game.level, triggers: state.game.level.triggers.map((t) => (t.id === a.triggerId ? { ...t, ...a.patch } : t)) } },
      }
    case 'openCard':
      return { ...state, cardModalId: a.id }
    case 'closeCard':
      return { ...state, cardModalId: null }
    case 'play':
      return { ...state, playOpen: a.open, playFromShare: a.fromShare || false }
    case 'toast':
      return { ...state, toasts: [...state.toasts, { id: ++toastSeq, text: a.text, tone: a.tone || 'ok' }] }
    case 'untoast':
      return { ...state, toasts: state.toasts.filter((t) => t.id !== a.id) }
    default:
      return state
  }
}

const StoreCtx = createContext(null)

export function StoreProvider({ initState, children }) {
  const [state, dispatch] = useReducer(reducer, initState)
  return <StoreCtx.Provider value={{ state, dispatch }}>{children}</StoreCtx.Provider>
}

export function useStore() {
  return useContext(StoreCtx)
}

export function loadStored() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY)
    return raw ? JSON.parse(raw) : null
  } catch {
    return null
  }
}

export function persist(game) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(game))
  } catch {
    /* ignore */
  }
}
