// 程序生成音效（WebAudio，零素材依赖）；首次用户手势后才初始化，尊重自动播放策略
let ctx = null

function ac() {
  if (!ctx) {
    try {
      ctx = new (window.AudioContext || window.webkitAudioContext)()
    } catch {
      return null
    }
  }
  if (ctx.state === 'suspended') ctx.resume().catch(() => {})
  return ctx
}

function blip(freq, dur = 0.08, type = 'sine', vol = 0.08, when = 0) {
  const a = ac()
  if (!a) return
  const o = a.createOscillator()
  const g = a.createGain()
  o.type = type
  o.frequency.value = freq
  const t = a.currentTime + when
  g.gain.setValueAtTime(0, t)
  g.gain.linearRampToValueAtTime(vol, t + 0.01)
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur)
  o.connect(g).connect(a.destination)
  o.start(t)
  o.stop(t + dur + 0.05)
}

export const sfx = {
  click() {
    blip(660, 0.06, 'triangle', 0.05)
  },
  confirm() {
    blip(523, 0.09, 'sine', 0.07)
    blip(784, 0.12, 'sine', 0.06, 0.07)
  },
  apply() {
    blip(523, 0.08, 'sine', 0.06)
    blip(659, 0.08, 'sine', 0.06, 0.06)
    blip(880, 0.16, 'sine', 0.07, 0.12)
  },
}
