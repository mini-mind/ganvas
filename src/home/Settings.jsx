import React, { useState } from 'react'
import { useStore } from '../store.jsx'

// 接入模型：Key 只存本机 localStorage，请求从浏览器直连服务商
export default function Settings() {
  const { state, dispatch } = useStore()
  const s = state.settings
  const [draft, setDraft] = useState(s)
  const close = () => dispatch({ type: 'ui', patch: { settingsOpen: false } })
  const set = (k) => (e) => setDraft((d) => ({ ...d, [k]: e.target.value }))
  const save = () => {
    const clean = { ...draft, key: draft.key.trim(), base: draft.base.trim(), model: draft.model.trim() }
    dispatch({ type: 'settings', patch: clean })
    dispatch({ type: 'ui', patch: { settingsOpen: false, toast: { id: Date.now(), text: clean.key ? '已接入，Agent 会用你的模型回复' : '已切回演示模式' } } })
  }
  return (
    <div className="mask" onClick={close}>
      <div className="modal" onClick={(e) => e.stopPropagation()}>
        <h3>接入你自己的模型</h3>
        <div className="sub">不填 Key 就是演示模式（脚本 Agent + 程序化像素生成）；填了之后 Agent 的对话、提示词和流程都由你的模型驱动。</div>
        <div className="row2">
          <div className="field">
            <label>服务商</label>
            <select value={draft.provider} onChange={set('provider')}>
              <option value="openai">OpenAI 兼容（OpenAI / DeepSeek / 智谱 / 中转）</option>
              <option value="anthropic">Anthropic</option>
            </select>
          </div>
          <div className="field">
            <label>模型</label>
            <input value={draft.model} onChange={set('model')} placeholder="gpt-4o-mini" />
          </div>
        </div>
        <div className="field">
          <label>接口地址</label>
          <input value={draft.base} onChange={set('base')} placeholder={draft.provider === 'anthropic' ? 'https://api.anthropic.com' : 'https://api.openai.com/v1'} />
        </div>
        <div className="field">
          <label>API Key</label>
          <input type="password" value={draft.key} onChange={set('key')} placeholder="sk-…" autoComplete="off" />
        </div>
        <div className="note">
          Key 只保存在这台设备的浏览器里，请求由浏览器直接发给服务商，不经过任何服务器。
          浏览器直连需要服务商允许跨域；OpenAI 支持，Anthropic 支持直连（会带上官方的直连请求头），部分中转站不支持——报「请求没发出去」就换一个地址。
        </div>
        <div className="foot">
          <button className="pill ghost" onClick={() => { dispatch({ type: 'settings', patch: { key: '' } }); close() }}>清除 Key，用演示模式</button>
          <button className="pill ghost" onClick={close}>取消</button>
          <button className="pill pink" onClick={save}>保存</button>
        </div>
      </div>
    </div>
  )
}
