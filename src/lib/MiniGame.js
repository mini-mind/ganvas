// 试玩引擎：20×12 逻辑网格上的小场景。主角 / NPC / 场景 / 特效都引用素材的「选定版本」，换版本即换图
import { makeTilemap, TRIGGER, HERO_START, NPC_POS } from '../pixel/scene.js'

const GW = 20, GH = 12, TS = 16, WW = GW * TS
const LINE = '村民：你这特效哪儿生成的？教教我'
const cache = new Map()

function loadImg(src) {
  if (!src) return null
  let im = cache.get(src)
  if (!im) { im = new Image(); im.src = src; cache.set(src, im) }
  return im
}

export function toAsset(version) {
  if (!version) return null
  return { src: version.src, frame: version.gen === 'upload' ? null : version.frame, img: loadImg(version.src) }
}

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath()
  ctx.moveTo(x + r, y); ctx.lineTo(x + w - r, y); ctx.quadraticCurveTo(x + w, y, x + w, y + r)
  ctx.lineTo(x + w, y + h - r); ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h)
  ctx.lineTo(x + r, y + h); ctx.quadraticCurveTo(x, y + h, x, y + h - r)
  ctx.lineTo(x, y + r); ctx.quadraticCurveTo(x, y, x + r, y)
  ctx.closePath()
}

export class MiniGame {
  constructor(canvas, { auto = true, viewW = WW } = {}) {
    this.c = canvas
    this.ctx = canvas.getContext('2d')
    this.auto = auto
    this.viewW = viewW
    this.assets = {}
    this.map = makeTilemap({ theme: 'village' })
    this.hero = { x: HERO_START.x, y: HERO_START.y, dir: 0, to: null, p: 0, ft: 0 }
    this.npc = { ...NPC_POS }
    this.keys = new Set()
    this.wps = [[TRIGGER.x, TRIGGER.y], [6, TRIGGER.y]]
    this.wi = 0
    this.wait = 0.6
    this.vfxT = -1
    this.cool = false
    this.bubble = 0
    this.t = 0
    this.last = 0
    this.raf = 0
    this.onKeyDown = (e) => {
      const k = e.key.toLowerCase()
      if (['arrowup', 'arrowdown', 'arrowleft', 'arrowright', ' ', 'w', 'a', 's', 'd'].includes(k)) { e.preventDefault(); this.keys.add(k) }
    }
    this.onKeyUp = (e) => this.keys.delete(e.key.toLowerCase())
    this.onBlur = () => this.keys.clear()
    this.tick = this.tick.bind(this)
  }

  setAssets(assets, map) {
    this.assets = assets || {}
    if (map) this.map = map
  }

  start() {
    this.c.addEventListener('keydown', this.onKeyDown)
    this.c.addEventListener('keyup', this.onKeyUp)
    this.c.addEventListener('blur', this.onBlur)
    this.last = performance.now()
    this.raf = requestAnimationFrame(this.tick)
  }

  stop() {
    cancelAnimationFrame(this.raf)
    this.c.removeEventListener('keydown', this.onKeyDown)
    this.c.removeEventListener('keyup', this.onKeyUp)
    this.c.removeEventListener('blur', this.onBlur)
  }

  solid(x, y) {
    if (x < 0 || y < 0 || x >= GW || y >= GH) return true
    const ch = this.map[y]?.[x]
    if (ch === '#' || ch === '~') return true
    if (this.assets.npc && x === this.npc.x && y === this.npc.y) return 'npc'
    return false
  }

  keyDir() {
    const k = this.keys
    if (k.has('arrowleft') || k.has('a')) return { dx: -1, dy: 0, dir: 3 }
    if (k.has('arrowright') || k.has('d')) return { dx: 1, dy: 0, dir: 2 }
    if (k.has('arrowup') || k.has('w')) return { dx: 0, dy: -1, dir: 1 }
    if (k.has('arrowdown') || k.has('s')) return { dx: 0, dy: 1, dir: 0 }
    return null
  }

  autoDir() {
    const [tx, ty] = this.wps[this.wi]
    if (tx === this.hero.x && ty === this.hero.y) { this.wi = (this.wi + 1) % this.wps.length; this.wait = 1; return null }
    if (tx !== this.hero.x) return { dx: Math.sign(tx - this.hero.x), dy: 0, dir: tx > this.hero.x ? 2 : 3 }
    return { dx: 0, dy: Math.sign(ty - this.hero.y), dir: ty > this.hero.y ? 0 : 1 }
  }

  onArrive() {
    const h = this.hero
    if (h.x === TRIGGER.x && h.y === TRIGGER.y) { if (!this.cool) { this.vfxT = 0; this.cool = true } } else this.cool = false
  }

  step(dt) {
    const h = this.hero
    if (h.to) {
      h.p += dt * 5
      h.ft += dt
      if (h.p >= 1) { h.x = h.to[0]; h.y = h.to[1]; h.to = null; this.onArrive() }
      return
    }
    if (this.wait > 0) { this.wait -= dt; return }
    const d = this.auto && !this.keys.size ? this.autoDir() : this.keyDir()
    if (!d) return
    h.dir = d.dir
    const s = this.solid(h.x + d.dx, h.y + d.dy)
    if (s === 'npc') { this.bubble = 2.5; this.wait = 0.6; return }
    if (s) return
    h.to = [h.x + d.dx, h.y + d.dy]
    h.p = 0
  }

  tick(now) {
    const dt = Math.min(0.05, (now - this.last) / 1000)
    this.last = now
    this.t += dt
    this.step(dt)
    if (this.vfxT >= 0) { this.vfxT += dt; if (this.vfxT > 0.8) this.vfxT = -1 }
    if (this.bubble > 0) this.bubble -= dt
    this.draw()
    this.raf = requestAnimationFrame(this.tick)
  }

  sprite(a, tx, ty, dir, frame, flip, s, camX, camY) {
    const img = a?.img
    if (!img || !img.complete || !img.naturalWidth) return
    const { ctx } = this
    const x = (tx * TS - camX) * s, y = (ty * TS - camY) * s, sz = TS * s
    if (!a.frame) { ctx.drawImage(img, x, y, sz, sz); return }
    const f = a.frame
    const row = dir === 1 ? 1 : dir === 0 ? 0 : 2
    ctx.save()
    ctx.translate(x + sz / 2, y)
    if (flip) ctx.scale(-1, 1)
    ctx.translate(-sz / 2, 0)
    ctx.drawImage(img, frame * f.fw, row * f.fh, f.fw, f.fh, 0, 0, sz, sz)
    ctx.restore()
  }

  draw() {
    const { ctx, c } = this
    const W = c.width, H = c.height
    const s = W / this.viewW
    const viewH = this.viewW * (H / W)
    const h = this.hero
    let hx = h.x, hy = h.y
    if (h.to) { hx = h.x + (h.to[0] - h.x) * h.p; hy = h.y + (h.to[1] - h.y) * h.p }
    // 跟随镜头：以主角为中心，贴边时钳在世界内
    const camX = this.viewW >= WW ? 0 : Math.max(0, Math.min(WW - this.viewW, (hx + 0.5) * TS - this.viewW / 2))
    const camY = this.viewW >= WW ? 0 : Math.max(0, Math.min(TS * GH - viewH, (hy + 0.5) * TS - viewH / 2))
    ctx.imageSmoothingEnabled = false
    ctx.fillStyle = '#0a0a0a'
    ctx.fillRect(0, 0, W, H)
    const scene = this.assets.scene?.img
    if (scene?.complete) ctx.drawImage(scene, -camX * s, -camY * s, WW * s, TS * GH * s)
    const pulse = 0.3 + 0.25 * Math.sin(this.t * 5)
    ctx.fillStyle = `rgba(95,224,240,${pulse})`
    ctx.fillRect((TRIGGER.x * TS - camX) * s, (TRIGGER.y * TS - camY) * s, TS * s, TS * s)
    ctx.strokeStyle = 'rgba(95,224,240,0.9)'
    ctx.lineWidth = Math.max(1, s * 0.75)
    ctx.strokeRect((TRIGGER.x * TS - camX) * s + 1, (TRIGGER.y * TS - camY) * s + 1, TS * s - 2, TS * s - 2)

    this.sprite(this.assets.npc, this.npc.x, this.npc.y, 0, 0, false, s, camX, camY)
    const frame = h.to ? [1, 0, 2, 0][Math.floor(h.ft * 8) % 4] : 0
    this.sprite(this.assets.hero, hx, hy, h.dir, frame, h.dir === 3, s, camX, camY)

    const v = this.assets.vfx
    if (this.vfxT >= 0 && v?.frame && v.img?.complete) {
      const f = Math.min(v.frame.cols - 1, Math.floor(this.vfxT * v.frame.fps))
      ctx.drawImage(v.img, f * v.frame.fw, 0, v.frame.fw, v.frame.fh, (hx * TS - TS - camX) * s, (hy * TS - TS * 2 - camY) * s, 3 * TS * s, 3 * TS * s)
    }

    if (this.bubble > 0) {
      const fs = Math.max(11, Math.round(5 * s))
      ctx.font = `${fs}px system-ui, "PingFang SC", "Noto Sans SC", sans-serif`
      const tw = ctx.measureText(LINE).width
      const bx = Math.min(W - tw - 24, Math.max(8, (this.npc.x * TS - camX) * s - tw / 2))
      const by = (this.npc.y * TS - TS * 3 - camY) * s
      roundRect(ctx, bx, by, tw + 16, fs + 14, 8)
      ctx.fillStyle = 'rgba(20,20,26,0.94)'
      ctx.fill()
      ctx.fillStyle = '#f2f2f2'
      ctx.fillText(LINE, bx + 8, by + fs + 4)
    }
  }
}
