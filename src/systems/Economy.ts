import { businesses, type BusinessDef } from '../data/businesses'
import { districts } from '../data/districts'
import { managers } from '../data/managers'
import { upgrades } from '../data/upgrades'
import { quests } from '../data/collections'
import { SaveManager, tr, type AfterlightSave } from './SaveManager'

export type BuyMode = 1 | 10 | 25 | 'MAX'

export interface OfflineBreakdown {
  elapsedSec: number
  cappedSec: number
  tampered: boolean
  totalEarned: number
  bonusMult: number
  items: { name: [string, string]; earned: number }[]
}

const SUFFIX = ['', 'K', 'M', 'B', 'T', 'Qa', 'Qi', 'Sx', 'Sp', 'Oc', 'No', 'Dc']

export function fmtCash(n: number): string {
  if (!Number.isFinite(n) || n < 0) return '$0'
  if (n < 1000) return '$' + (n < 10 && n % 1 ? n.toFixed(1) : Math.floor(n))
  const tier = Math.min(SUFFIX.length - 1, Math.floor(Math.log10(n) / 3))
  const val = n / Math.pow(10, tier * 3)
  return '$' + (val >= 100 ? val.toFixed(0) : val >= 10 ? val.toFixed(1) : val.toFixed(2)) + SUFFIX[tier]
}

export function fmtDuration(sec: number): string {
  const s = Math.max(0, Math.floor(sec))
  const h = Math.floor(s / 3600)
  const m = Math.floor((s % 3600) / 60)
  const r = s % 60
  if (h > 0) return `${h}h ${m}m`
  if (m > 0) return `${m}m ${r}s`
  return `${r}s`
}

export class Economy {
  static getUpgradeCost(id: string): number {
    const def = upgrades.find(u => u.id === id)!
    const lvl = SaveManager.get().upgrades[id] || 0
    return Math.round(def.baseCost * Math.pow(def.costStep, lvl))
  }

  static getBusinessCost(b: BusinessDef, level: number, count: number): number {
    const r = b.growth
    const first = b.baseCost * Math.pow(r, level)
    if (count <= 1) return Math.ceil(first)
    return Math.ceil((first * (Math.pow(r, count) - 1)) / (r - 1))
  }

  static getMaxAffordable(b: BusinessDef, level: number, cash: number): number {
    const r = b.growth
    const first = b.baseCost * Math.pow(r, level)
    if (cash < first) return 0
    const count = Math.floor(Math.log((cash * (r - 1)) / first + 1) / Math.log(r))
    return Math.max(1, Math.min(500, count))
  }

  static getEffectiveModeCount(b: BusinessDef, level: number, mode: BuyMode, cash: number): number {
    if (mode === 'MAX') return Math.max(1, this.getMaxAffordable(b, level, cash))
    return mode
  }

  static getGlobalMultipliers(s: AfterlightSave) {
    // Flux Core gives +15% per core, Research gives x1.5 per rank
    const fluxMult = 1 + s.fluxCore * 0.15
    const resMult = Math.pow(1.5, s.upgrades.res_global || 0)
    const bizYieldMult = Math.pow(1.45, s.upgrades.biz_yield || 0)

    // Restored district permanent bonuses
    let restoreMult = 1
    let restoreSpeedMult = 1
    let restoreOfflineMult = 1
    let restoreUpgradeMult = 1
    let restoreFluxMult = 1
    for (const d of districts) {
      if ((s.restoredDistricts[d.index] || 0) >= 1) {
        if (d.index === 0) restoreMult *= d.bonusMult
        if (d.index === 1) restoreSpeedMult *= d.bonusMult
        if (d.index === 2) restoreUpgradeMult *= d.bonusMult
        if (d.index === 3) restoreOfflineMult *= d.bonusMult
        if (d.index === 4) restoreMult *= d.bonusMult
        if (d.index === 5) restoreFluxMult *= d.bonusMult
      }
    }

    const goldenMult = Date.now() < s.goldenHourUntil ? 2.5 : 1
    const qolMgrBonus = (s.upgrades.qol_mgr_all || 0) > 0 ? 1.15 : 1

    // Global manager effects
    let globalSpeedMult = 1
    let offlineMgrMult = 1
    let restoreBonusMult = 1
    let prestigeMgrMult = 1
    const catMult: Record<string, number> = { street: 1, energy: 1, tech: 1, transit: 1, landmark: 1 }

    for (const m of managers) {
      const mLvl = s.managers[m.id] || 0
      if (mLvl <= 0) continue
      const scale = 1 + (mLvl - 1) * 0.2
      if (m.id === 'mgr_garage') globalSpeedMult *= 1 + 0.22 * scale
      if (m.bonusKind === 'offline') offlineMgrMult *= 1 + 0.25 * scale
      if (m.bonusKind === 'restore') restoreBonusMult *= 1 + 0.3 * scale
      if (m.bonusKind === 'prestige') prestigeMgrMult *= 1 + 0.4 * scale
      if (m.bonusKind === 'category' && m.targetCategory) {
        catMult[m.targetCategory] *= 1.6 * scale
      }
    }

    return {
      fluxMult,
      resMult,
      bizYieldMult: bizYieldMult * restoreUpgradeMult,
      restoreMult,
      restoreSpeedMult,
      restoreOfflineMult,
      restoreFluxMult,
      goldenMult,
      qolMgrBonus,
      globalSpeedMult,
      offlineMgrMult,
      restoreBonusMult,
      prestigeMgrMult,
      catMult,
    }
  }

  static getBusinessStats(b: BusinessDef, s: AfterlightSave) {
    const st = s.businesses[b.id]
    const level = st?.level || 0
    if (level <= 0) return { level: 0, payout: 0, cycleSec: b.cycleSec, automated: false, perSec: 0, mult: 1 }

    const g = this.getGlobalMultipliers(s)
    const mgr = managers.find(m => m.businessId === b.id)
    const mgrLvl = mgr ? s.managers[mgr.id] || 0 : 0
    const automated = mgrLvl > 0

    // Milestone bonuses at Lv 10, 25, 50, 100, 200
    let milestone = 1
    if (level >= 10) milestone *= 2
    if (level >= 25) milestone *= 2
    if (level >= 50) milestone *= 2.5
    if (level >= 100) milestone *= 3
    if (level >= 200) milestone *= 4

    const autoBonus = automated ? Math.pow(1.35, s.upgrades.biz_auto || 0) * (1 + (mgrLvl - 1) * 0.3) : 1
    const mgrIncomeBonus = mgr && mgrLvl > 0 && mgr.bonusKind === 'income' ? 1.5 * (1 + (mgrLvl - 1) * 0.25) : 1
    const mult =
      g.fluxMult *
      g.resMult *
      g.bizYieldMult *
      g.restoreMult *
      g.goldenMult *
      g.catMult[b.category] *
      milestone *
      autoBonus *
      mgrIncomeBonus

    const speedDiv =
      Math.pow(1.087, s.upgrades.biz_speed || 0) *
      g.restoreSpeedMult *
      g.globalSpeedMult *
      (mgr && mgrLvl > 0 && mgr.bonusKind === 'speed' ? 1.18 : 1)

    const cycleSec = Math.max(0.18, b.cycleSec / speedDiv)
    const payout = b.baseIncome * level * mult
    const perSec = automated ? payout / cycleSec : 0
    return { level, payout, cycleSec, automated, perSec, mult }
  }

  static getTotalPerSec(s: AfterlightSave): number {
    let sum = 0
    for (const dIdx of s.unlockedDistricts) {
      for (const b of businesses) {
        if (b.district === dIdx) sum += this.getBusinessStats(b, s).perSec
      }
    }
    return sum
  }

  static getDistrictProgress(districtIdx: number, s: AfterlightSave) {
    const def = districts[districtIdx]
    const totalLevels = businesses.filter(b => b.district === districtIdx).reduce((acc, b) => acc + (s.businesses[b.id]?.level || 0), 0)
    const pct = Math.min(100, Math.round((totalLevels / def.restoreTarget) * 100))
    const stars = pct >= 100 ? 3 : pct >= 65 ? 2 : pct >= 30 ? 1 : 0
    return { totalLevels, target: def.restoreTarget, pct, stars }
  }

  static getCityRestorePercent(s: AfterlightSave): number {
    const sum = districts.reduce((acc, d) => acc + this.getDistrictProgress(d.index, s).pct, 0)
    return Math.round(sum / districts.length)
  }

  static getPendingFluxCore(s: AfterlightSave): number {
    const g = this.getGlobalMultipliers(s)
    const raw = Math.floor(Math.sqrt(Math.max(0, s.runEarned) / 25000))
    const totalRestored = Object.keys(s.restoredDistricts).length * 2
    const gained = Math.floor((raw + totalRestored) * g.prestigeMgrMult * g.restoreFluxMult)
    return Math.max(0, gained - s.fluxCore > 0 ? gained : raw > 0 ? raw : 0)
  }

  static tick(dtSec: number): { collected: number } {
    const s = SaveManager.get()
    let collected = 0
    const autoCollect = (s.upgrades.qol_autocollect || 0) > 0

    for (const dIdx of s.unlockedDistricts) {
      for (const b of businesses) {
        if (b.district !== dIdx) continue
        const st = s.businesses[b.id]
        if (!st || st.level <= 0) continue
        const info = this.getBusinessStats(b, s)
        if (info.automated) st.running = true
        if (!st.running) continue

        st.progress += dtSec / info.cycleSec
        if (st.progress >= 1) {
          const cycles = Math.floor(st.progress)
          st.progress = info.automated ? st.progress - cycles : 0
          if (!info.automated) st.running = false
          const earned = info.payout * cycles
          if (info.automated || autoCollect) {
            s.cash += earned
            s.totalEarned += earned
            s.runEarned += earned
            collected += earned
          } else {
            st.banked += earned
          }
        }
      }
    }

    // Update district restore stars dynamically
    for (const dIdx of s.unlockedDistricts) {
      const p = this.getDistrictProgress(dIdx, s)
      if (p.stars > (s.restoredDistricts[dIdx] || 0)) {
        s.restoredDistricts[dIdx] = p.stars
      }
    }
    return { collected }
  }

  static collectAll(): number {
    const s = SaveManager.get()
    let total = 0
    for (const st of Object.values(s.businesses)) {
      if (st.banked > 0) {
        total += st.banked
        st.banked = 0
      }
    }
    if (total > 0) {
      s.cash += total
      s.totalEarned += total
      s.runEarned += total
      SaveManager.persist()
    }
    return total
  }

  static computeOfflineReport(): OfflineBreakdown | null {
    const s = SaveManager.get()
    const now = Date.now()
    // Clock tampering detection
    if (now < s.lastSeen - 5000 || now < s.maxClockSeen - 5000) {
      return { elapsedSec: 0, cappedSec: 0, tampered: true, totalEarned: 0, bonusMult: 1, items: [] }
    }
    const elapsedSec = Math.floor((now - s.lastSeen) / 1000)
    if (elapsedSec < 30) return null

    const g = this.getGlobalMultipliers(s)
    const maxHours = 12 + (s.upgrades.res_offline || 0) * 3
    const maxSec = maxHours * 3600
    const cappedSec = Math.min(elapsedSec, maxSec)
    const offlineYieldMult = (1 + (s.upgrades.res_offline || 0) * 0.25) * g.offlineMgrMult * g.restoreOfflineMult * 0.85

    const items: { name: [string, string]; earned: number }[] = []
    let totalEarned = 0
    for (const b of businesses) {
      if (!s.unlockedDistricts.includes(b.district)) continue
      const info = this.getBusinessStats(b, s)
      if (!info.automated || info.perSec <= 0) continue
      const earned = info.perSec * cappedSec * offlineYieldMult
      if (earned > 0) {
        totalEarned += earned
        items.push({ name: b.name, earned })
      }
    }

    if (totalEarned <= 0) return null
    items.sort((a, b) => b.earned - a.earned)
    return { elapsedSec, cappedSec, tampered: false, totalEarned, bonusMult: offlineYieldMult, items: items.slice(0, 6) }
  }

  static isQuestReady(qKey: (typeof quests)[number]['checkKey'], s: AfterlightSave): boolean {
    const hired = Object.values(s.managers).filter(v => v > 0).length
    const maxBizLvl = Math.max(0, ...Object.values(s.businesses).map(b => b.level))
    const restoredCount = Object.values(s.restoredDistricts).filter(v => v >= 1).length
    const fullLight = districts.some(d => this.getDistrictProgress(d.index, s).pct >= 100)
    if (qKey === 'first_mgr') return hired >= 1
    if (qKey === 'auto5') return hired >= 5
    if (qKey === 'lv25') return maxBizLvl >= 25
    if (qKey === 'restore1') return restoredCount >= 1
    if (qKey === 'offline1000') return s.offlineSecondsTotal >= 1000
    if (qKey === 'reboot1') return s.reboots >= 1
    if (qKey === 'full_light') return fullLight
    if (qKey === 'rate1m') return this.getTotalPerSec(s) >= 1_000_000
    return false
  }

  static rebootCity() {
    const s = SaveManager.get()
    const reward = this.getPendingFluxCore(s)
    if (reward <= 0) return 0
    s.fluxCore += reward
    s.reboots += 1
    const seedCash = 25 + Math.pow(10, (s.upgrades.res_start || 0) + 1)
    s.cash = seedCash
    s.runEarned = seedCash
    s.activeDistrict = 0
    s.unlockedDistricts = [0]
    s.businesses = { lemon: { level: 1, progress: 0, running: false, banked: 0 } }
    s.managers = {}
    for (const u of upgrades) {
      if (!u.persistsOnReboot) s.upgrades[u.id] = 0
    }
    if (!s.cosmeticsOwned.includes('av_arch')) s.cosmeticsOwned.push('av_arch')
    SaveManager.persist()
    return reward
  }
}
