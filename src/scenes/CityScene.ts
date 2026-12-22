import Phaser from 'phaser'
import { businesses, type BusinessDef } from '../data/businesses'
import { districts } from '../data/districts'
import { managers } from '../data/managers'
import { Economy, fmtCash, type ActiveCityEvent } from '../systems/Economy'
import { SaveManager } from '../systems/SaveManager'

const SLOT = 156
const BW = 116
const hexc = (s: string) => Phaser.Display.Color.HexStringToColor(s).color
const mix = (a: number, b: number, k: number) => {
  const ar = (a >> 16) & 255, ag = (a >> 8) & 255, ab = a & 255
  const br = (b >> 16) & 255, bg = (b >> 8) & 255, bb = b & 255
  return (Math.round(ar + (br - ar) * k) << 16) | (Math.round(ag + (bg - ag) * k) << 8) | Math.round(ab + (bb - ab) * k)
}
const hash = (a: number, b: number, c = 0) => {
  let h = (a * 374761393 + b * 668265263 + c * 2147483647) | 0
  h = (h ^ (h >>> 13)) * 1274126177
  return (((h ^ (h >>> 16)) >>> 0) % 1000) / 1000
}

type G = Phaser.GameObjects.Graphics
interface BCtx { g: G; x: number; y: number; w: number; h: number; tier: number; lvl: number; col: number; t: number; run: boolean; ghost: boolean; idx: number; L: number; b: BusinessDef }
interface Particle { active: boolean; x: number; y: number; vx: number; vy: number; tx: number; ty: number; homing: boolean; life: number; maxLife: number; color: number; size: number }

const BASE_H: Record<string, number> = { cart: 62, coffee: 96, garage: 92, radio: 104, drone: 88, cinema: 112, metro: 84, farm: 92, data: 132, tower: 150 }

export class CityScene extends Phaser.Scene {
  private sky!: G
  private g!: G
  private skyKey = ''
  private menu = true
  private elapsed = 0
  private camX = 0
  private targetCam = 0
  private worldW = 900
  private dragDown = false
  private dragStartX = 0
  private dragOrigin = 0
  private dragMoved = false
  private zoomK = 0
  private focusId: string | null = null
  private bounces = new Map<string, number>()
  private rects: { id: string; x: number; y: number; w: number; h: number }[] = []
  private pins: { kind: string; x: number; y: number; r: number }[] = []
  private nameT = new Map<string, Phaser.GameObjects.Text>()
  private lvlT = new Map<string, Phaser.GameObjects.Text>()
  private textCache = new Map<string, string>()
  private wave = 0
  private cine = 0
  private cineActive = false
  private trainX = -200
  public onBuildingTap?: (id: string) => void
  public onEventTap?: (kind: string) => void
  public onReady?: () => void

  private parts: Particle[] = Array.from({ length: 140 }, () => ({ active: false, x: 0, y: 0, vx: 0, vy: 0, tx: 0, ty: 0, homing: false, life: 0, maxLife: 1, color: 0xffffff, size: 2 }))
  private npcs = Array.from({ length: 26 }, (_, i) => ({ x: (i * 97) % 1800, sp: (i % 2 ? 1 : -1) * (9 + (i % 5) * 3), ph: i * 1.3, col: [0x58f0ff, 0xff8fd0, 0xffd45e, 0xa98bff, 0x6dffb0][i % 5] }))
  private cars = Array.from({ length: 9 }, (_, i) => ({ x: (i * 211) % 1800, lane: i % 3, sp: (i % 3 === 1 ? -1 : 1) * (38 + (i % 4) * 16), w: 30 + (i % 3) * 8, col: [0x3ef6ff, 0xffa64d, 0xc07bff, 0x6dffb0][i % 4] }))
  private drones = Array.from({ length: 8 }, (_, i) => ({ x: (i * 173) % 1800, y: 0.16 + (i % 4) * 0.045, sp: (i % 2 ? 1 : -1) * (14 + (i % 3) * 7), ph: i }))

  constructor() { super('CityScene') }

  create() {
    this.sky = this.add.graphics().setDepth(0)
    this.g = this.add.graphics().setDepth(1)
    this.input.on('pointerdown', (p: Phaser.Input.Pointer) => {
      if (this.menu) return
      this.dragDown = true; this.dragStartX = p.x; this.dragOrigin = this.targetCam; this.dragMoved = false
    })
    this.input.on('pointermove', (p: Phaser.Input.Pointer) => {
      if (!this.dragDown || this.menu) return
      const dx = p.x - this.dragStartX
      if (Math.abs(dx) > 8) this.dragMoved = true
      this.targetCam = Phaser.Math.Clamp(this.dragOrigin - dx, 0, Math.max(0, this.worldW - this.scale.width))
    })
    this.input.on('pointerup', (p: Phaser.Input.Pointer) => {
      if (!this.dragDown) return
      this.dragDown = false
      if (this.dragMoved || this.menu) return
      const wx = p.worldX, wy = p.worldY
      for (const pin of this.pins) if (Math.hypot(wx - pin.x, wy - pin.y) <= pin.r) { this.onEventTap?.(pin.kind); return }
      for (const r of this.rects) if (wx >= r.x && wx <= r.x + r.w && wy >= r.y && wy <= r.y + r.h) { this.onBuildingTap?.(r.id); return }
    })
    this.onReady?.()
  }

  setMenuMode(m: boolean) { this.menu = m; if (m) { this.focusId = null } }
  setFocus(id: string | null) { this.focusId = id; if (id) this.focusBuilding(id) }
  focusBuilding(id: string) {
    const idx = businesses.filter(b => b.district === SaveManager.get().activeDistrict).findIndex(b => b.id === id)
    if (idx < 0) return
    this.targetCam = Phaser.Math.Clamp(40 + idx * SLOT + BW / 2 - this.scale.width / 2, 0, Math.max(0, this.worldW - this.scale.width))
  }
  focusWorldX(x: number) { this.targetCam = Phaser.Math.Clamp(x - this.scale.width / 2, 0, Math.max(0, this.worldW - this.scale.width)) }
  triggerBuildingBounce(id: string) { this.bounces.set(id, 1) }
  triggerRestoreWave() { this.wave = 1 }
  playCinematic() { this.cineActive = true; this.cine = 0; this.wave = 1 }

  emitSparks(nx: number, ny: number, color = 0xffd85c, count = 10) {
    const lim = SaveManager.get().quality === 'low' ? Math.ceil(count / 3) : count
    const w = this.scale.width, h = this.scale.height
    let n = 0
    for (const p of this.parts) {
      if (p.active) continue
      Object.assign(p, { active: true, homing: false, x: w * nx + (Math.random() - 0.5) * 30, y: h * ny + (Math.random() - 0.5) * 14, vx: (Math.random() - 0.5) * 60, vy: -30 - Math.random() * 60, life: 0.7, maxLife: 0.7 + Math.random() * 0.4, color, size: 2 + Math.random() * 2.4 })
      p.life = p.maxLife
      if (++n >= lim) break
    }
  }

  emitStreamFromBuilding(id: string, color = 0xffd85c, count = 6) {
    const r = this.rects.find(x => x.id === id)
    const sx = r ? r.x + r.w / 2 : this.scale.width / 2
    const sy = r ? r.y + 24 : this.scale.height * 0.4
    let n = 0
    for (const p of this.parts) {
      if (p.active) continue
      Object.assign(p, { active: true, homing: true, x: sx + (Math.random() - 0.5) * 20, y: sy + Math.random() * 12, tx: 58, ty: 44, vx: 0, vy: 0, color, size: 3 })
      p.maxLife = p.life = 0.75 + Math.random() * 0.25
      if (++n >= count) break
    }
  }

  private label(map: Map<string, Phaser.GameObjects.Text>, key: string, style: Phaser.Types.GameObjects.Text.TextStyle) {
    let t = map.get(key)
    if (!t) {
      t = this.add.text(0, 0, '', style).setDepth(5).setOrigin(0.5, 0).setStroke('#050814', 3)
      map.set(key, t)
    }
    return t
  }
  private setText(t: Phaser.GameObjects.Text, key: string, v: string) {
    if (this.textCache.get(key) !== v) { t.setText(v); this.textCache.set(key, v) }
  }

  eventPos(ev: ActiveCityEvent, w: number, h: number, baseY: number) {
    if (ev.kind === 'drone') return { x: ev.worldX - this.camX, y: h * 0.27 + Math.sin(this.elapsed * 3) * 6 }
    if (ev.kind === 'convoy') {
      const x = ((ev.worldX + (Date.now() - ev.startAt) * 0.06) % (this.worldW + 200)) - 100
      return { x: x - this.camX, y: baseY + 72 }
    }
    if (ev.businessId) {
      const i = businesses.filter(b => b.district === SaveManager.get().activeDistrict).findIndex(b => b.id === ev.businessId)
      return { x: 40 + i * SLOT + BW / 2 - this.camX, y: baseY - 20 }
    }
    return { x: ev.worldX - this.camX, y: baseY + 14 }
  }

  update(_t: number, ms: number) {
    const dt = Math.min(ms * 0.001, 0.06)
    this.elapsed += dt
    const t = this.elapsed
    const s = SaveManager.get()
    const w = this.scale.width, h = this.scale.height
    if (w < 10) return
    const d = districts[this.menu ? 0 : s.activeDistrict] || districts[0]
    const prog = Economy.getDistrictProgress(d.index, s)
    let L = Math.max(0.1, prog.pct / 100)
    if (this.menu) L = Math.max(L, 0.55)
    const list = businesses.filter(b => b.district === d.index)
    this.worldW = Math.max(w, 40 + list.length * SLOT + 70)
    Economy.worldWidth = this.worldW
    const now = Date.now()
    const golden = now < s.goldenHourUntil, night = now < s.nightMarketUntil, rainy = now < s.rainyUntil

    // camera
    const maxCam = Math.max(0, this.worldW - w)
    if (this.menu) this.camX = (Math.sin(t * 0.18) * 0.5 + 0.5) * Math.min(maxCam, 260)
    else {
      if (this.cineActive) {
        this.cine = Math.min(1, this.cine + dt / 4.2)
        this.targetCam = maxCam * Math.min(1, this.cine * 1.15)
        if (this.cine >= 1) this.cineActive = false
      }
      this.camX += (this.targetCam - this.camX) * Math.min(1, dt * 7)
    }
    this.zoomK += ((this.focusId && !this.menu ? 1 : 0) - this.zoomK) * Math.min(1, dt * 6)
    const cam = this.cameras.main
    cam.setZoom(1 + 0.1 * this.zoomK)
    cam.centerOn(w / 2, h / 2 + 95 * this.zoomK)

    const baseY = Math.round(h * 0.6)
    const acc = hexc(golden ? '#ffcf5c' : d.palette.accent)
    const sec = hexc(d.palette.secondary)
    const bg = hexc(d.palette.bg), skyC = hexc(golden ? '#4a2a16' : d.palette.sky)

    // ---- static sky (redrawn only when inputs change)
    const key = `${d.index}|${golden}|${Math.round(L * 10)}|${w}x${h}`
    if (key !== this.skyKey) {
      this.skyKey = key
      const sg = this.sky
      sg.clear()
      const total = h + 160
      const bands = 44
      const horizon = mix(skyC, acc, 0.22 + 0.3 * L)
      for (let i = 0; i < bands; i++) {
        const y0 = (i / bands) * total, k = y0 / baseY
        const c = k < 1 ? mix(mix(bg, skyC, Math.min(1, k * 1.25)), horizon, Math.pow(k, 3)) : mix(horizon, bg, Math.min(1, (k - 1) * 1.5))
        sg.fillStyle(c, 1)
        sg.fillRect(0, y0, w, total / bands + 1)
      }
      for (let i = 0; i < 46; i++) { sg.fillStyle(0xffffff, 0.25 + hash(i, 1) * 0.5); sg.fillRect(hash(i, 2) * w, hash(i, 3) * baseY * 0.55, 1.6, 1.6) }
      const mx = w * 0.78, my = h * 0.16
      sg.fillStyle(acc, 0.06 + 0.06 * L); sg.fillCircle(mx, my, 64)
      sg.fillStyle(acc, 0.1); sg.fillCircle(mx, my, 40)
      sg.fillStyle(mix(0xffffff, acc, 0.25), 0.95); sg.fillCircle(mx, my, 20)
      sg.fillStyle(skyC, 0.55); sg.fillCircle(mx + 7, my - 4, 17)
    }

    const g = this.g
    g.clear()

    // ---- far & mid skyline parallax
    for (const layer of [{ f: 0.12, bw: 58, hs: 150, base: 0x0a1030, a: 0.95, win: false }, { f: 0.3, bw: 82, hs: 190, base: 0x0d1638, a: 1, win: true }]) {
      const off = this.camX * layer.f
      const first = Math.floor(off / layer.bw) - 1
      const cnt = Math.ceil(w / layer.bw) + 3
      for (let i = first; i < first + cnt; i++) {
        const bh = 60 + hash(i, layer.bw) * layer.hs
        const bx = i * layer.bw - off
        const top = baseY - bh
        g.fillStyle(layer.base, layer.a)
        g.fillRect(bx, top, layer.bw - 3, bh + 4)
        if (hash(i, 9, layer.bw) > 0.55) { g.fillStyle(layer.base, layer.a); g.fillRect(bx + layer.bw * 0.3, top - 18, 4, 18) }
        if (layer.win) {
          const cols = Math.floor((layer.bw - 12) / 11), rows = Math.floor((bh - 12) / 13)
          for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) {
            const hv = hash(i * 31 + c, r)
            if (hv < 0.1 + 0.62 * L && !(hv > 0.97 - 0.02 && Math.sin(t * 2 + hv * 40) > 0.4)) {
              g.fillStyle(hv < 0.35 ? sec : acc, 0.22 + 0.5 * L)
              g.fillRect(bx + 6 + c * 11, top + 8 + r * 13, 5, 6)
            }
          }
          if (hash(i, 5) > 0.72) {
            const blink = 0.4 + 0.6 * (Math.sin(t * 2.2 + i) > 0 ? 1 : 0.3)
            g.fillStyle(hash(i, 6) > 0.5 ? acc : sec, (0.25 + 0.55 * L) * blink)
            g.fillRoundedRect(bx + 8, top + 18, layer.bw - 22, 9, 3)
          }
        }
      }
    }
    g.fillStyle(mix(skyC, acc, 0.35), 0.1 + 0.12 * L); g.fillEllipse(w / 2, baseY - 10, w * 1.3, 130)

    // ---- metro viaduct + train
    const metroOn = (s.businesses.metro?.level || 0) > 0 || prog.pct >= 45
    const railY = baseY - 150
    g.fillStyle(0x0b1230, 1); g.fillRect(0, railY, w, 7)
    for (let px = -((this.camX * 0.6) % 90); px < w; px += 90) { g.fillStyle(0x0b1230, 1); g.fillRect(px, railY + 7, 9, 40) }
    g.lineStyle(1.5, metroOn ? acc : 0x26315e, metroOn ? 0.8 : 0.3); g.lineBetween(0, railY, w, railY)
    if (metroOn) {
      this.trainX += dt * 130; if (this.trainX > w + 260) this.trainX = -260
      for (let c = 0; c < 5; c++) {
        const cx = this.trainX - c * 44
        g.fillStyle(0x16254d, 1); g.fillRoundedRect(cx, railY - 15, 40, 14, 4)
        g.fillStyle(mix(acc, 0xffffff, 0.3), 0.95); g.fillRect(cx + 4, railY - 11, 32, 4)
        g.fillStyle(acc, 0.12); g.fillRect(cx, railY - 1, 40, 8)
      }
    }

    // ---- drones in sky
    const nDr = Math.max(2, Math.round(L * this.drones.length))
    for (let i = 0; i < nDr; i++) {
      const dr = this.drones[i]; dr.x += dr.sp * dt
      if (dr.x > this.worldW + 40) dr.x = -40; if (dr.x < -40) dr.x = this.worldW + 40
      const dx = dr.x - this.camX * 0.9, dy = h * dr.y + Math.sin(t * 1.6 + dr.ph) * 5
      if (dx < -20 || dx > w + 20) continue
      this.drone(g, dx, dy, i % 2 ? acc : sec, t + i)
    }

    // ---- buildings
    this.rects = []
    this.pins = []
    list.forEach((b, idx) => {
      const x = 40 + idx * SLOT - this.camX
      if (x < -BW - 30 || x > w + 30) { this.nameT.get(b.id)?.setVisible(false); this.lvlT.get(b.id)?.setVisible(false); return }
      if (this.menu && x > w) return
      const st = s.businesses[b.id]
      const lvl = this.menu ? Math.max(st?.level || 0, 14) : st?.level || 0
      const unlocked = lvl > 0
      const col = hexc(b.accent)
      const info = Economy.getBusinessStats(b, s)
      let bo = this.bounces.get(b.id) || 0
      if (bo > 0) { bo = Math.max(0, bo - dt * 2.6); this.bounces.set(b.id, bo) }
      const tier = lvl >= 60 ? 4 : lvl >= 30 ? 3 : lvl >= 15 ? 2 : lvl >= 5 ? 1 : 0
      let bh = (BASE_H[b.iconType] || 90) + tier * 20
      bh = Math.min(bh, h * 0.38)
      if (!unlocked) bh *= 0.72
      const sq = 1 + Math.sin(bo * Math.PI) * 0.12
      const ch = bh * sq
      const c: BCtx = { g, x, y: baseY, w: BW, h: ch, tier, lvl, col, t, run: !!st?.running || info.automated, ghost: !unlocked, idx, L, b }
      const selected = this.focusId === b.id
      if (selected) { g.fillStyle(col, 0.1 + 0.06 * Math.sin(t * 6)); g.fillRoundedRect(x - 16, baseY - ch - 26, BW + 32, ch + 26, 16) }
      if (bo > 0) { g.fillStyle(col, 0.22 * bo); g.fillRoundedRect(x - 10, baseY - ch - 14, BW + 20, ch + 14, 14) }
      this.drawBuilding(c)
      if (unlocked && info.outaged) { g.fillStyle(0x03050c, 0.5); g.fillRect(x, baseY - ch, BW, ch) }
      // manager standing at the door
      const mg = managers.find(m => m.businessId === b.id)
      if (unlocked && mg && (s.managers[mg.id] || 0) > 0) this.npc(g, x + BW + 8, baseY + 12, hexc(mg.hue), t, idx, 1.25)
      this.rects.push({ id: b.id, x: x - 6, y: baseY - ch - 40, w: BW + 12, h: ch + 78 })

      const nt = this.label(this.nameT, b.id, { fontFamily: 'Inter, system-ui, sans-serif', fontSize: '10px', fontStyle: '800', color: unlocked ? '#e4f6ff' : '#8d99c4' })
      const nm = (b.name[SaveManager.get().language === 'tr' ? 1 : 0]).toUpperCase()
      this.setText(nt, 'n' + b.id, nm.length > 16 ? nm.slice(0, 15) + '…' : nm)
      nt.setPosition(x + BW / 2, baseY + 10).setVisible(!this.menu)
      const lt = this.label(this.lvlT, b.id, { fontFamily: 'Inter, system-ui, sans-serif', fontSize: '11px', fontStyle: '900', color: unlocked ? '#ffd45e' : '#4df1ff' })
      this.setText(lt, 'l' + b.id, unlocked ? `Lv.${lvl}` : fmtCash(b.baseCost))
      lt.setPosition(x + BW - 14, baseY - ch - 22).setVisible(!this.menu)
    })

    // ---- sidewalk, road, reflections
    const walkB = baseY + 36
    g.fillStyle(0x121a3a, 1); g.fillRect(0, baseY, w, 36)
    g.fillStyle(mix(0x121a3a, acc, 0.12), 1); g.fillRect(0, baseY, w, 3)
    g.lineStyle(2, acc, 0.35 + 0.45 * L); g.lineBetween(0, walkB, w, walkB)
    g.fillStyle(0x070b1c, 1); g.fillRect(0, walkB + 1, w, h + 160 - walkB)
    const roadTop = walkB + 1
    for (let i = 0; i < 6; i++) { g.fillStyle(acc, 0.018 * (6 - i) * (0.4 + L)); g.fillRect(0, roadTop + i * 22, w, 22) }
    const lane = (n: number) => roadTop + 26 + n * 36
    for (const ly of [lane(0) + 18, lane(1) + 18]) for (let px = -((this.camX * 1.2) % 70); px < w; px += 70) { g.fillStyle(0xdbe8ff, 0.28); g.fillRect(px, ly, 30, 2.4) }
    list.forEach((b, idx) => {
      if ((s.businesses[b.id]?.level || 0) <= 0) return
      const x = 40 + idx * SLOT - this.camX
      if (x < -BW || x > w) return
      const col = hexc(b.accent)
      for (let k = 0; k < 5; k++) { g.fillStyle(col, 0.1 - k * 0.018); g.fillRect(x + 6 + k * 3, walkB + 4 + k * 26, BW - 12 - k * 6, 20) }
    })

    // ---- lamps
    const lampsTotal = list.length + 1
    const lampsOn = Math.ceil(L * lampsTotal)
    const broken = Economy.currentEvent?.kind === 'lamp' ? Economy.currentEvent : null
    for (let i = 0; i < lampsTotal; i++) {
      const lx = 40 + i * SLOT - 20 - this.camX
      if (lx < -30 || lx > w + 30) continue
      const on = i < lampsOn
      const isBroken = broken && Math.abs(40 + i * SLOT - 20 - broken.worldX) < SLOT / 2
      g.fillStyle(0x1b2550, 1); g.fillRect(lx - 2, baseY - 62, 4, 66)
      g.fillRect(lx - 2, baseY - 64, 14, 3)
      if (on && !isBroken) { g.fillStyle(acc, 0.9); g.fillCircle(lx + 11, baseY - 60, 4); g.fillStyle(acc, 0.14); g.fillTriangle(lx + 11, baseY - 58, lx - 24, baseY + 34, lx + 46, baseY + 34); g.fillStyle(acc, 0.07 + 0.05 * Math.sin(t * 3 + i)); g.fillCircle(lx + 11, baseY - 60, 18) }
      else if (isBroken) { const f = Math.sin(t * 17) > 0.4; g.fillStyle(0xff5a6e, f ? 0.9 : 0.15); g.fillCircle(lx + 11, baseY - 60, 4) }
      else { g.fillStyle(0x2c3766, 1); g.fillCircle(lx + 11, baseY - 60, 3.5) }
    }

    // ---- NPCs
    const nNpc = Math.max(3, Math.round(L * this.npcs.length))
    for (let i = 0; i < nNpc; i++) {
      const n = this.npcs[i]; n.x += n.sp * dt
      if (n.x > this.worldW + 20) n.x = -20; if (n.x < -20) n.x = this.worldW + 20
      const nx = n.x - this.camX
      if (nx > -10 && nx < w + 10) this.npc(g, nx, baseY + 22 + (i % 3) * 3, n.col, t, n.ph, 1.15)
    }

    // ---- cars on road
    const nCar = Math.max(2, Math.round(L * this.cars.length))
    for (let i = 0; i < nCar; i++) {
      const c = this.cars[i]; c.x += c.sp * dt
      if (c.x > this.worldW + 60) c.x = -60; if (c.x < -60) c.x = this.worldW + 60
      const cx = c.x - this.camX * 1.15
      if (cx > -70 && cx < w + 70) this.car(g, cx, lane(c.lane) + 20, c.w, c.col, c.sp > 0 ? 1 : -1)
    }

    // ---- events (pins, drone, truck)
    const ev = Economy.currentEvent
    if (ev && !this.menu && now < ev.expiresAt) {
      const p = this.eventPos(ev, w, h, baseY)
      if (ev.kind === 'drone') {
        g.fillStyle(0xffb347, 0.22); g.fillCircle(p.x, p.y, 24 + Math.sin(t * 8) * 4)
        this.drone(g, p.x, p.y, 0xffc15c, t * 0.4)
        g.lineStyle(2, 0xff5a6e, 0.9); g.strokeCircle(p.x, p.y, 20)
        for (let k = 0; k < 3; k++) { g.fillStyle(0xffb347, 0.5); g.fillCircle(p.x + Math.sin(t * 4 + k) * 7, p.y + 8 + ((t * 30 + k * 7) % 22), 1.6) }
      } else if (ev.kind === 'convoy') {
        g.fillStyle(0x1a2756, 1); g.fillRoundedRect(p.x - 34, p.y - 22, 46, 20, 3); g.fillRoundedRect(p.x + 12, p.y - 15, 22, 13, 3)
        g.fillStyle(0xffd45e, 0.95); g.fillRect(p.x - 30, p.y - 18, 38, 4); g.fillStyle(0x6eefff, 0.8); g.fillRect(p.x + 18, p.y - 12, 11, 5)
        g.fillStyle(0x03050c, 1); g.fillCircle(p.x - 18, p.y, 5); g.fillCircle(p.x + 22, p.y, 5)
      } else if (ev.kind === 'investor' || ev.kind === 'visitor') {
        this.npc(g, p.x, p.y + 8, ev.kind === 'investor' ? 0xffd45e : 0xff8fd0, t, 0, 1.7)
        g.fillStyle(ev.kind === 'investor' ? 0xffd45e : 0xff8fd0, 0.18); g.fillCircle(p.x, p.y - 10, 28)
      }
      const py = p.y - (ev.kind === 'drone' ? 34 : ev.kind === 'convoy' ? 52 : 50) + Math.sin(t * 5) * 4
      const pc = ev.kind === 'outage' ? 0xff5a6e : ev.kind === 'drone' || ev.kind === 'lamp' ? 0xffb347 : 0x4dffab
      g.fillStyle(pc, 0.22 + 0.12 * Math.sin(t * 6)); g.fillCircle(p.x, py, 22)
      g.fillStyle(pc, 1); g.fillCircle(p.x, py, 14)
      g.fillStyle(0x07101f, 1); g.fillRoundedRect(p.x - 1.8, py - 7, 3.6, 8, 1.5); g.fillCircle(p.x, py + 5.5, 2)
      this.pins.push({ kind: ev.kind, x: p.x, y: ev.kind === 'drone' ? p.y : py + 16, r: 44 })
    }

    // ---- rain & fog
    if (s.quality !== 'low') {
      const drops = rainy ? 46 : 14
      g.lineStyle(1, 0x8ff8ff, rainy ? 0.3 : 0.12)
      for (let i = 0; i < drops; i++) {
        const rx = (i * 83 + t * 55) % w, ry = (i * 137 + t * 300) % (baseY + 120)
        g.lineBetween(rx, ry, rx - 3, ry + 12)
      }
      for (let i = 0; i < 3; i++) { g.fillStyle(mix(skyC, 0xffffff, 0.2), 0.05); g.fillEllipse(((t * 12 + i * 160) % (w + 320)) - 160, baseY - 8 + i * 6, 320, 34) }
    }
    if (night) { g.fillStyle(0xffb347, 0.07); g.fillRect(0, baseY - 140, w, 200) }
    if (golden) { g.fillStyle(0xffcf5c, 0.06 + 0.03 * Math.sin(t * 3)); g.fillRect(0, 0, w, h + 160) }

    // ---- restore wave
    if (this.wave > 0) {
      this.wave = Math.max(0, this.wave - dt * 0.8)
      const wx = (1 - this.wave) * (w + 200) - 100
      g.fillStyle(0x66fff1, 0.16 * this.wave); g.fillRect(wx - 70, 0, 140, baseY + 40)
      g.fillStyle(0xffffff, 0.12 * this.wave); g.fillRect(wx - 12, 0, 24, baseY + 40)
    }

    // ---- particles
    for (const p of this.parts) {
      if (!p.active) continue
      p.life -= dt
      if (p.life <= 0) { p.active = false; continue }
      if (p.homing) { const k = 1 - p.life / p.maxLife; p.x += (p.tx - p.x) * Math.min(1, dt * (2 + k * 9)); p.y += (p.ty - p.y) * Math.min(1, dt * (2 + k * 9)) }
      else { p.x += p.vx * dt; p.y += p.vy * dt }
      const a = Math.max(0, p.life / p.maxLife)
      g.fillStyle(p.color, a * 0.25); g.fillCircle(p.x, p.y, p.size * 2.4 * a)
      g.fillStyle(p.color, Math.min(1, a * 1.3)); g.fillCircle(p.x, p.y, p.size * (p.homing ? 1 : a))
    }
  }

  // ---------- helpers
  private npc(g: G, x: number, y: number, col: number, t: number, ph: number, sc = 1) {
    const bob = Math.abs(Math.sin(t * 6 + ph)) * 1.6 * sc
    g.fillStyle(0x03050c, 0.55); g.fillEllipse(x, y + 1, 10 * sc, 3)
    g.fillStyle(col, 0.95); g.fillRoundedRect(x - 2.6 * sc, y - 11 * sc - bob, 5.2 * sc, 9.5 * sc, 2)
    g.fillStyle(0xffe2c8, 0.95); g.fillCircle(x, y - 14.5 * sc - bob, 3.1 * sc)
  }
  private drone(g: G, x: number, y: number, col: number, t: number) {
    g.fillStyle(col, 0.16); g.fillCircle(x, y, 13)
    g.fillStyle(0x0c1330, 1); g.fillRoundedRect(x - 8, y - 3, 16, 6, 3)
    g.fillStyle(col, 0.95); g.fillRect(x - 3, y - 1, 6, 2)
    const sp = Math.sin(t * 40) * 3
    g.lineStyle(1.4, 0xcfeaff, 0.8); g.lineBetween(x - 14 + sp, y - 5, x - 3, y - 5); g.lineBetween(x + 3, y - 5, x + 14 - sp, y - 5)
    g.fillStyle(Math.sin(t * 5) > 0 ? 0xff4f6d : col, 0.95); g.fillCircle(x, y + 4, 1.4)
  }
  private car(g: G, x: number, y: number, w: number, col: number, dir: number) {
    g.fillStyle(0x03050c, 0.5); g.fillEllipse(x + w / 2, y + 6, w * 1.1, 5)
    g.fillStyle(mix(col, 0x0b1022, 0.6), 1); g.fillRoundedRect(x, y - 9, w, 9, 3)
    g.fillStyle(mix(col, 0x0b1022, 0.4), 1); g.fillRoundedRect(x + w * 0.2, y - 16, w * 0.55, 8, 3)
    g.fillStyle(0x9feaff, 0.6); g.fillRect(x + w * 0.27, y - 14.5, w * 0.4, 4)
    g.fillStyle(col, 0.5); g.fillRect(x + 2, y, w - 4, 2)
    const hx = dir > 0 ? x + w : x
    g.fillStyle(0xffe9a6, 0.13); g.fillTriangle(hx, y - 5, hx + dir * 44, y - 13, hx + dir * 44, y + 6)
    g.fillStyle(0xffffff, 1); g.fillCircle(hx, y - 5, 2)
    g.fillStyle(0xff3355, 0.95); g.fillCircle(dir > 0 ? x : x + w, y - 5, 1.6)
  }

  private body(c: BCtx, fill = 0x121b3b) {
    const { g, x, y, w, h, col, ghost } = c
    g.fillStyle(ghost ? 0x121a3a : fill, ghost ? 0.8 : 1)
    g.fillRoundedRect(x, y - h, w, h, { tl: 8, tr: 8, bl: 0, br: 0 })
    g.fillStyle(0x000000, 0.22); g.fillRect(x + w * 0.74, y - h + 8, w * 0.26, h - 8)
    g.fillStyle(0xffffff, 0.04); g.fillRect(x + 3, y - h + 8, 3, h - 8)
    g.lineStyle(ghost ? 1.5 : 4, col, ghost ? 0.4 : 0.16); g.strokeRoundedRect(x, y - h, w, h, { tl: 8, tr: 8, bl: 0, br: 0 })
    if (!ghost) { g.lineStyle(1.5, col, 0.9); g.strokeRoundedRect(x, y - h, w, h, { tl: 8, tr: 8, bl: 0, br: 0 }) }
  }
  private wins(c: BCtx, top: number, bottom: number, frac: number) {
    const { g, x, y, w, col, t, idx, L } = c
    const cols = 4, ww = 16, gap = (w - cols * ww) / (cols + 1)
    const rows = Math.max(1, Math.floor((bottom - top) / 22))
    for (let r = 0; r < rows; r++) for (let k = 0; k < cols; k++) {
      const hv = hash(idx * 7 + k, r, 3)
      const on = hv < frac && !(hv > frac - 0.07 && Math.sin(t * 3 + hv * 50) > 0.2)
      g.fillStyle(on ? mix(col, 0xffffff, 0.25) : 0x1a2350, on ? 0.55 + 0.4 * L : 1)
      g.fillRoundedRect(x + gap + k * (ww + gap), y - bottom + r * 22 + 4, ww, 11, 2)
    }
  }

  private drawBuilding(c: BCtx) {
    const { g, x, y, w, h, col, t, tier, lvl, ghost, run } = c
    const cx = x + w / 2
    if (ghost) {
      this.body(c)
      g.lineStyle(1.2, col, 0.3)
      for (let k = 0; k < 4; k++) { g.lineBetween(x + 6, y - h + k * (h / 4), x + w - 6, y - h + (k + 1) * (h / 4)) }
      g.fillStyle(col, 0.1 + 0.08 * Math.sin(t * 3)); g.fillCircle(cx, y - h / 2, 22)
      g.fillStyle(col, 0.9); g.fillRect(cx - 9, y - h / 2 - 1.5, 18, 3); g.fillRect(cx - 1.5, y - h / 2 - 9, 3, 18)
      return
    }
    const type = c.b.iconType
    if (type === 'cart') {
      const stand = Math.min(h, 56)
      if (h > 66) { this.body({ ...c, h, x: x + 12, w: w - 24 }); this.wins({ ...c, x: x + 12, w: w - 24 }, 14, h - stand + 4, 0.55) }
      g.fillStyle(0x1a2552, 1); g.fillRoundedRect(x + 4, y - 34, w - 8, 34, 4)
      for (let k = 0; k < 8; k++) { g.fillStyle(k % 2 ? 0xffffff : col, 0.95); g.fillRect(x + 2 + k * ((w - 4) / 8), y - 54, (w - 4) / 8, 20) }
      g.fillStyle(col, 0.95); g.fillRect(x + 12, y - 28, w - 24, 5)
      g.fillStyle(0xffffff, 0.8); g.fillCircle(x + 22, y - 14, 4); g.fillCircle(x + 38, y - 14, 4)
      const r = 12 + tier * 4 + (Math.sin(t * 4) * 0.8)
      const sy = y - Math.max(h, 70) - r * 0.3
      g.fillStyle(col, 0.14); g.fillCircle(cx, sy, r * 2.1)
      g.fillStyle(col, 1); g.fillEllipse(cx, sy, r * 2.2, r * 1.7)
      g.fillStyle(0x7dff8a, 1); g.fillEllipse(cx + r * 0.7, sy - r * 0.9, r * 0.7, r * 0.35)
      g.lineStyle(2, 0xfff6a8, 0.9); g.strokeEllipse(cx, sy, r * 2.2, r * 1.7)
      for (let k = 0; k < 6; k++) { g.fillStyle(0xffd45e, 0.8); g.fillCircle(x + 8 + k * 20, y - 58 + Math.sin(t * 3 + k) * 1.5, 1.6) }
      return
    }
    this.body(c)
    this.wins(c, 16, h - (type === 'garage' ? 42 : 34), 0.25 + 0.5 * c.L + (run ? 0.12 : 0))
    if (type === 'coffee') {
      g.fillStyle(0x0d1432, 1); g.fillRoundedRect(x + 8, y - 34, w - 16, 34, 4)
      g.fillStyle(col, 0.85); g.fillRoundedRect(x + 8, y - 36, w - 16, 7, 3)
      g.fillStyle(col, 0.28); g.fillRect(x + 12, y - 26, w - 24, 24)
      const n = Math.min(6, 1 + Math.floor(lvl / 6))
      for (let k = 0; k < n; k++) { const tx = x - 20 + k * 30; if (k < 3) { g.fillStyle(0x24305f, 1); g.fillCircle(x + 14 + k * 38, y + 22, 7); g.fillRect(x + 12 + k * 38, y + 22, 3, 6) } else this.npc(g, tx + 40, y + 20, [0xff8fd0, 0x58f0ff, 0xffd45e][k % 3], t, k, 1.1) }
      for (let k = 0; k < 3; k++) { const sy = (t * 16 + k * 8) % 24; g.fillStyle(0xffffff, 0.3 * (1 - sy / 24)); g.fillCircle(x + w - 18 + Math.sin(t * 2 + k) * 3, y - h - sy * 0.6, 3) }
      g.fillStyle(col, 1); g.fillRoundedRect(cx - 16, y - h + 8, 32, 14, 6)
      g.fillStyle(0x07101f, 1); g.fillRect(cx - 7, y - h + 11, 12, 8); g.fillRect(cx + 5, y - h + 13, 4, 4)
    } else if (type === 'garage') {
      const open = 14 + (Math.sin(t * 1.4) * 0.5 + 0.5) * 14
      g.fillStyle(col, 0.22); g.fillRect(x + 12, y - 38, w - 24, 38)
      g.fillStyle(0x0a1030, 1); g.fillRect(x + 12, y - 38, w - 24, 38 - open)
      for (let k = 0; k < 4; k++) { g.fillStyle(col, 0.5); g.fillRect(x + 12, y - 38 + k * 4, w - 24, 1) }
      this.car(g, x + 30, y - 2, 38, 0x6dffb0, 1)
      const ax = x + 22, ay = y - h * 0.62
      const a1 = Math.sin(t * 2.2) * 0.6, a2 = Math.cos(t * 3) * 0.8
      const mx = ax + Math.cos(a1 - 1) * 22, my = ay + Math.sin(a1 - 1) * 22
      g.lineStyle(4, 0xcfeaff, 0.9); g.lineBetween(ax, ay, mx, my); g.lineBetween(mx, my, mx + Math.cos(a2) * 16, my + Math.sin(a2) * 16)
      g.fillStyle(col, 1); g.fillCircle(ax, ay, 4)
      if (run && Math.sin(t * 16) > 0.55) { g.fillStyle(0xffe27a, 1); g.fillCircle(mx + Math.cos(a2) * 16, my + Math.sin(a2) * 16, 3); g.fillStyle(0xffe27a, 0.25); g.fillCircle(mx + Math.cos(a2) * 16, my + Math.sin(a2) * 16, 9) }
      this.npc(g, x + w - 18, y + 14, 0x6dffb0, t, 2, 1.3)
    } else if (type === 'radio') {
      const n = 1 + Math.min(3, tier)
      for (let k = 0; k < n; k++) {
        const ax = x + 22 + k * ((w - 44) / Math.max(1, n - 1 || 1)), ah = 26 + k * 10 + tier * 6
        g.lineStyle(2.4, 0xcfeaff, 0.85); g.lineBetween(ax, y - h, ax, y - h - ah)
        g.fillStyle(Math.sin(t * 4 + k) > 0 ? 0xff4f6d : col, 1); g.fillCircle(ax, y - h - ah, 3)
        for (let r = 0; r < 3; r++) { const ph = ((t * 0.9 + r / 3 + k * 0.2) % 1); g.lineStyle(2, col, (1 - ph) * 0.7); g.strokeCircle(ax, y - h - ah, 6 + ph * (26 + tier * 6)) }
      }
      g.fillStyle(col, 0.85); for (let k = 0; k < 6; k++) { const bh = 4 + Math.abs(Math.sin(t * 5 + k)) * 12; g.fillRect(x + 14 + k * 14, y - 18 - bh, 7, bh) }
    } else if (type === 'drone') {
      g.fillStyle(0x1a2552, 1); g.fillRoundedRect(x - 6, y - h - 6, w + 12, 7, 3)
      g.fillStyle(col, 0.9); g.fillRect(x + 8, y - h - 5, w - 16, 2)
      g.fillStyle(col, 0.7); g.fillRect(cx - 3, y - h - 5, 6, 2)
      const n = 1 + tier
      for (let k = 0; k < n; k++) {
        const ph = (t * 0.35 + k / n) % 1, up = Math.sin(ph * Math.PI)
        const dx = x + 14 + k * 22 + Math.sin(ph * 6.28) * 16, dy = y - h - 14 - up * 46
        this.drone(g, dx, dy, col, t + k)
        g.fillStyle(0xffd45e, 0.95); g.fillRect(dx - 3, dy + 7, 6, 5)
      }
      g.fillStyle(0x0a1030, 1); g.fillRect(x + 14, y - 30, w - 28, 30); g.fillStyle(col, 0.5); g.fillRect(x + 20, y - 24, 14, 24); g.fillRect(x + 42, y - 24, 14, 24)
    } else if (type === 'cinema') {
      g.fillStyle(0x0a1030, 1); g.fillRoundedRect(x - 6, y - 44, w + 12, 16, 4)
      for (let k = 0; k < 10; k++) { g.fillStyle(Math.sin(t * 5 + k) > 0 ? 0xffd45e : col, 0.95); g.fillCircle(x - 1 + k * ((w + 2) / 9), y - 36, 2.2) }
      for (let k = 0; k < 3; k++) { g.fillStyle(mix(col, 0xffffff, k * 0.15), 0.75); g.fillRect(x + 12 + k * 32, y - 24, 22, 24) }
      g.fillStyle(col, 0.17); g.fillTriangle(cx - 20, y - h, cx + 20, y - h, cx, y - h - 64)
      g.fillStyle(0x0a1030, 0.9); g.fillRoundedRect(cx - 24, y - h - 62, 48, 28, 5)
      for (let k = 0; k < 5; k++) { g.fillStyle(col, 0.9); g.fillRect(cx - 19 + k * 8, y - h - 38 - Math.abs(Math.sin(t * 3 + k)) * 14, 5, 6 + Math.abs(Math.sin(t * 3 + k)) * 14) }
    } else if (type === 'metro') {
      g.fillStyle(0x1a2552, 1); g.fillRoundedRect(x - 8, y - h + 2, w + 16, 9, 3)
      g.fillStyle(col, 0.9); g.fillRect(x - 6, y - h + 9, w + 12, 2)
      g.fillStyle(0x070b1c, 1); g.fillRoundedRect(x + 10, y - 44, w - 20, 44, 4)
      const px = (t * 70) % (w + 90) - 45
      g.fillStyle(0x16254d, 1); g.fillRoundedRect(x + 10 + px, y - 32, 70, 20, 4)
      g.fillStyle(col, 0.95); g.fillRect(x + 14 + px, y - 27, 62, 5)
      g.fillStyle(0x070b1c, 1); g.fillRect(x - 10, y - 46, 12, 46); g.fillRect(x + w - 2, y - 46, 12, 46)
      g.fillStyle(col, 1); g.fillCircle(cx, y - h - 8, 11); g.fillStyle(0x07101f, 1); g.fillRect(cx - 5, y - h - 13, 3, 10); g.fillRect(cx + 2, y - h - 13, 3, 10); g.fillRect(cx - 5, y - h - 13, 10, 3)
    } else if (type === 'farm') {
      const n = 1 + Math.min(2, tier)
      for (let k = 0; k < n; k++) {
        const dx = x + 8 + k * 38, dw = n === 1 ? w - 16 : 40
        g.fillStyle(0x7dff9a, 0.16); g.fillEllipse(dx + dw / 2, y - h, dw, 46)
        g.lineStyle(1.8, 0x9affb4, 0.85); g.strokeEllipse(dx + dw / 2, y - h, dw, 46)
        g.fillStyle(0x07101f, 1); g.fillRect(dx - 2, y - h, dw + 4, 24)
        for (let p = 0; p < 4; p++) { g.fillStyle(0x4dff8a, 0.95); g.fillCircle(dx + 8 + p * (dw - 16) / 3, y - h - 6 - Math.abs(Math.sin(t + p)) * 3, 4.5) }
      }
      for (let k = 0; k < 5; k++) { g.fillStyle(0xffd45e, 0.8); g.fillCircle(x + 10 + k * 24, y - h + 20 + Math.sin(t * 2 + k) * 1.5, 1.7) }
    } else if (type === 'data') {
      for (let r = 0; r < 7; r++) for (let k = 0; k < 4; k++) {
        const on = Math.sin(t * (2 + hash(r, k) * 5) + r * k) > -0.3
        g.fillStyle(on ? (hash(r, k, 4) > 0.8 ? 0xff5a6e : col) : 0x1b2450, on ? 0.95 : 1)
        g.fillRect(x + 12 + k * 24, y - h + 16 + r * Math.min(15, (h - 50) / 7), 14, 5)
      }
      for (let k = 0; k < 2; k++) { const fx = x + 30 + k * 56, fy = y - 18; g.lineStyle(1.5, 0xcfeaff, 0.7); g.strokeCircle(fx, fy, 8); g.lineBetween(fx, fy, fx + Math.cos(t * 6 + k) * 8, fy + Math.sin(t * 6 + k) * 8) }
      g.fillStyle(col, 0.14); g.fillRect(cx - 3, y - h - 60, 6, 60)
    } else if (type === 'tower') {
      g.fillStyle(0x0d1536, 1); g.fillTriangle(x + 20, y - h, x + w - 20, y - h, cx, y - h - 54)
      g.lineStyle(1.8, col, 0.9); g.lineBetween(x + 20, y - h, cx, y - h - 54); g.lineBetween(x + w - 20, y - h, cx, y - h - 54)
      g.fillStyle(col, 0.22 + 0.1 * Math.sin(t * 3)); g.fillRect(cx - 4, 0, 8, y - h - 54)
      g.fillStyle(0xffffff, 0.9); g.fillCircle(cx, y - h - 56, 3.2)
      for (let r = 0; r < 3; r++) { const ph = (t * 0.6 + r / 3) % 1; g.lineStyle(2, col, (1 - ph) * 0.6); g.strokeEllipse(cx, y - h - 56, 20 + ph * 80, 8 + ph * 24) }
      g.fillStyle(col, 0.9); g.fillRect(x + 8, y - 22, w - 16, 3)
    }
  }
}
