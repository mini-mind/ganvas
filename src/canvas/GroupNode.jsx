import React from 'react'
import { AGENTS } from '../agent/agents.js'

// 分组容器：Agent 专属色的暗底
export default function GroupNode({ data }) {
  const ag = AGENTS[data.agent] || AGENTS.director
  return (
    <div className="group" style={{ '--ag': ag.color }}>
      <div className="group-head"><i /><span>{data.name}</span><em>{ag.name}</em></div>
    </div>
  )
}
