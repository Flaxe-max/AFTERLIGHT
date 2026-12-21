import Phaser from 'phaser'
import { districts } from '../data/districts'
import { businesses } from '../data/businesses'
import { Economy } from '../systems/Economy'
import { SaveManager } from '../systems/SaveManager'

interface Particle {
  active: boolean
  x: number
  y: number
  vx: number
  vy: number
  life: number
  maxLife: number
  color: number
  size: number
}

interface Vehicle {
  x: number
  y: number
  speed: number
  w: number
  color: number
}

interface Npc {
  x: number
  speed: number
  phase: number
}

export class CityScene extends Phaser.Scene {
  private g!: Phaser.GameObjects.Graphics
  private particles: Particle[] = Array.from({ length: 70 }, () => ({
    active: false,
    x: 0,
    y: 0,
    vx: 0,
    vy: 0,
    life: 0,
    maxLife: 1,
    color: 0x3ef6ff,
    size: 2,
  }))
  private vehicles: Vehicle[] = Array.from({ length: 10 }, (_, i) => ({
    x: (i * 97) % 500,
    y: 45 + (i % 4) * 24,
    speed: (i % 2 ? 1 : -1) * (24 + (i % 5) * 11),
    w: 16 + (i % 3) * 8,
    color: i % 3 === 0 ? 0x3ef6ff : i % 3 === 1 ? 0xffa64d : 0xc07bff,
  }))
  private npcs: Npc[] = Array.from({ length: 14 }, (_, i) => ({
    x: (i * 53) % 450,
    speed: (i % 2 ? 1 : -1) * (9 + (i % 4) * 3),
    phase: i * 1.1,
  }))
  private isMenu = true
  private elapsed = 0

  constructor() {
    super('CityScene')
  }

  create() {
    this.g = this.add.graphics()
  }

  setMenuMode(menu: boolean) {
    this.isMenu = menu
  }

  emitSparks(normX: number, normY: number, color = 0xffd85c, count = 10) {
    const s = SaveManager.get()
    const limit = s.quality === 'low' ? Math.ceil(count / 3) : count
    const w = this.scale.width
    const h = this.scale.height
    let n = 0
    for (const p of this.particles) {
      if (p.active) continue
      p.active = true
      p.x = w * normX + (Math.random() - 0.5) * 40
      p.y = h * normY + (Math.random() - 0.5) * 18
      p.vx = (Math.random() - 0.5) * 45
      p.vy = -28 - Math.random() * 48
      p.life = p.maxLife = 0.7 + Math.random() * 0.5
      p.color = color
      p.size = 2 + Math.random() * 2.5
      n++
      if (n >= limit) break
    }
  }

  update(_time: number, deltaMs: number) {
    const dt = Math.min(deltaMs * 0.001, 0.06)
    this.elapsed += dt
    const s = SaveManager.get()
    const dIdx = this.isMenu ? 0 : s.activeDistrict
    const d = districts[dIdx] || districts[0]
    const prog = Economy.getDistrictProgress(d.index, s)
    const lightRatio = Math.max(0.12, prog.pct / 100)

    const w = this.scale.width
    const h = this.scale.height
    const g = this.g
    g.clear()

    const skyCol = Phaser.Display.Color.HexStringToColor(d.palette.sky).color
    const bgCol = Phaser.Display.Color.HexStringToColor(d.palette.bg).color
    const accCol = Phaser.Display.Color.HexStringToColor(d.palette.accent).color
    const secCol = Phaser.Display.Color.HexStringToColor(d.palette.secondary).color

    // Backdrop gradient bands
    g.fillGradientStyle(bgCol, bgCol, skyCol, skyCol, 1)
    g.fillRect(0, 0, w, h)

    // Viewport region for city skyline: full screen in menu, upper band in game
    const horizonY = this.isMenu ? h * 0.62 : Math.min(275, h * 0.36)
    const bandTop = this.isMenu ? h * 0.18 : 66

    // Subtle stars & atmospheric horizon glow
    const starCount = s.quality === 'low' ? 12 : 28
    for (let i = 0; i < starCount; i++) {
      const sx = ((i * 173 + 37) % 1000) * 0.001 * w
      const sy = ((i * 97 + 19) % 1000) * 0.001 * horizonY * 0.85
      const tw = 0.25 + 0.35 * Math.sin(this.elapsed * 1.4 + i)
      g.fillStyle(0xffffff, tw)
      g.fillRect(sx, sy, 1.5, 1.5)
    }

    // Horizon halo
    g.fillStyle(accCol, 0.07 + lightRatio * 0.09)
    g.fillEllipse(w * 0.5, horizonY, w * 1.1, 90)

    // Distant silhouette skyline
    const cols = 14
    const bw = w / cols
    for (let i = 0; i < cols; i++) {
      const bh = 46 + ((i * 37) % 78)
      const bx = i * bw
      const by = horizonY - bh
      g.fillStyle(0x0b1024, 0.9)
      g.fillRect(bx + 1, by, bw - 2, bh + 18)

      // Progressive window illumination based on restore %
      const litCols = Math.ceil(lightRatio * 4)
      if (i % 2 === 0 || lightRatio > 0.35) {
        g.fillStyle(i % 3 === 0 ? secCol : accCol, 0.15 + lightRatio * 0.45)
        for (let r = 0; r < Math.floor(bh / 14); r++) {
          for (let c = 0; c < litCols; c++) {
            if (((i + r + c) % 3) !== 0) {
              g.fillRect(bx + 4 + c * 6, by + 6 + r * 11, 3, 5)
            }
          }
        }
      }
    }

    // Foreground business buildings mapped from unlocked businesses in this district
    const distBiz = businesses.filter(b => b.district === d.index)
    const slotW = w / Math.max(5, Math.min(8, distBiz.length))
    distBiz.slice(0, 8).forEach((b, idx) => {
      const st = s.businesses[b.id]
      const lvl = st?.level || 0
      const active = lvl > 0
      const col = Phaser.Display.Color.HexStringToColor(b.accent).color
      const bh = active ? 42 + Math.min(48, Math.log2(lvl + 1) * 11) : 28
      const bx = idx * slotW + 4
      const by = horizonY - bh + 10

      g.fillStyle(active ? 0x121936 : 0x090d1c, 0.96)
      g.fillRect(bx, by, slotW - 8, bh + 8)
      g.lineStyle(1, active ? col : 0x252d4f, active ? 0.65 : 0.35)
      g.strokeRect(bx, by, slotW - 8, bh + 8)

      if (active) {
        // Neon roof strip & active production pulse
        const pulse = st?.running ? 0.55 + 0.45 * Math.sin(this.elapsed * 5 + idx) : 0.4
        g.fillStyle(col, pulse)
        g.fillRect(bx + 2, by + 2, slotW - 12, 3)

        // Hologram spire when high level
        if (lvl >= 10) {
          g.lineStyle(1, col, 0.35)
          g.lineBetween(bx + (slotW - 8) * 0.5, by, bx + (slotW - 8) * 0.5, by - 14 - Math.sin(this.elapsed * 2 + idx) * 3)
        }
      }
    })

    // Ground street & neon reflection line
    g.fillStyle(0x060916, 0.95)
    g.fillRect(0, horizonY + 8, w, h - horizonY)
    g.lineStyle(1.5, accCol, 0.25 + lightRatio * 0.45)
    g.lineBetween(0, horizonY + 8, w, horizonY + 8)

    // Moving vehicles / sky-drones proportional to restore progress
    const activeVeh = Math.max(2, Math.floor(lightRatio * this.vehicles.length))
    for (let i = 0; i < activeVeh; i++) {
      const v = this.vehicles[i]
      v.x += v.speed * dt
      if (v.x > w + 40) v.x = -40
      if (v.x < -40) v.x = w + 40
      const vy = bandTop + (v.y % Math.max(40, horizonY - bandTop - 18))
      g.fillStyle(v.color, 0.72)
      g.fillRoundedRect(v.x, vy, v.w, 3, 1.5)
      g.fillStyle(v.color, 0.16)
      g.fillRect(v.x - (v.speed > 0 ? 12 : -v.w), vy + 0.5, 12, 2)
    }

    // NPC silhouettes strolling on street level once district wakes up
    const activeNpcs = Math.floor(lightRatio * this.npcs.length)
    for (let i = 0; i < activeNpcs; i++) {
      const n = this.npcs[i]
      n.x += n.speed * dt
      if (n.x > w + 15) n.x = -15
      if (n.x < -15) n.x = w + 15
      const bob = Math.abs(Math.sin(this.elapsed * 6 + n.phase)) * 1.8
      const ny = horizonY + 4 - bob
      g.fillStyle(accCol, 0.45)
      g.fillCircle(n.x, ny - 6, 2)
      g.fillRect(n.x - 1.5, ny - 4, 3, 6)
    }

    // Ambient floating neon particles + burst sparks
    if (s.quality !== 'low' && Math.random() < dt * (2 + lightRatio * 6)) {
      this.emitSparks(Math.random(), 0.25 + Math.random() * 0.2, accCol, 1)
    }
    for (const p of this.particles) {
      if (!p.active) continue
      p.life -= dt
      if (p.life <= 0) {
        p.active = false
        continue
      }
      p.x += p.vx * dt
      p.y += p.vy * dt
      const a = Math.max(0, p.life / p.maxLife)
      g.fillStyle(p.color, a * 0.85)
      g.fillCircle(p.x, p.y, p.size * a)
    }
  }
}
