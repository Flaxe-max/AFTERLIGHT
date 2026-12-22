import { businesses, type BusinessDef } from '../data/businesses'
import { cityGoals } from '../data/collections'
import { districts } from '../data/districts'
import { managers } from '../data/managers'
import { upgrades } from '../data/upgrades'
import { SaveManager, type AfterlightSave } from './SaveManager'

export type BuyMode = 1 | 10 | 25 | 'MAX'

export type CityEventKind = 'outage' | 'drone' | 'convoy' | 'patron' | 'lamp' | 'investor' | 'visitor'
export interface ActiveCityEvent {
  kind: CityEventKind
  startAt: number
  expiresAt: number
  worldX: number
  businessId?: string
}

export interface OfflineBreakdown {
  elapsedSec: number
  cappedSec: number
  tampered: boolean
  totalEarned: number
  bonusMult: number
  citizensReturned: number
  categories: Record<string, number>
  milestonesReached: string[]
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
  static currentEvent: ActiveCityEvent | null = null
  static boostedBizId: string | null = null
  static boostedUntil = 0
  static lastEventSpawn = Date.now() - 12000
  static worldWidth = 900

  static forceEvent(kind: CityEventKind) {
    const s = SaveManager.get()
    const now = Date.now()
    const owned = businesses.filter(b => b.district === s.activeDistrict && (s.businesses[b.id]?.level || 0) > 0)
    const target = owned[Math.floor(Math.random() * owned.length)]
    this.currentEvent = { kind, startAt: now, expiresAt: now + 40000, worldX: 160 + Math.random() * Math.max(100, this.worldWidth - 320), businessId: kind === 'outage' || kind === 'patron' ? target?.id : undefined }
  }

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

  static getRestoreStepCost(districtIdx: number, s: AfterlightSave): number {
    const invested = s.restorationInvested[districtIdx] || 0
    const base = Math.max(60, districts[districtIdx].unlockCost * 0.015 || 80)
    return Math.round(base * Math.pow(1.65, invested))
  }

  static getGlobalMultipliers(s: AfterlightSave) {
    const fluxMult = 1 + s.fluxCore * 0.15
    const repMult = 1 + s.reputation * 0.005
    const resMult = Math.pow(1.5, s.upgrades.res_global || 0)
    const bizYieldMult = Math.pow(1.45, s.upgrades.biz_yield || 0)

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

    const now = Date.now()
    const goldenMult = now < s.goldenHourUntil ? 2.5 : 1
    const nightMarketMult = now < s.nightMarketUntil ? 1.5 : 1

    let globalSpeedMult = 1
    let offlineMgrMult = 1
    let restoreBonusMult = 1
    let prestigeMgrMult = 1
    let eventBonusMult = 1
    const catMult: Record<string, number> = { street: 1, energy: 1, tech: 1, transit: 1, landmark: 1 }

    for (const m of managers) {
      const mLvl = s.managers[m.id] || 0
      if (mLvl <= 0) continue
      const scale = 1 + (mLvl - 1) * 0.2
      const talent = s.managerTalents[m.id]
      if (talent === 'offline') offlineMgrMult *= 1.25
      if (talent === 'restore') restoreBonusMult *= 1.2
      if (talent === 'events') eventBonusMult *= 1.35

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
      repMult,
      resMult,
      bizYieldMult: bizYieldMult * restoreUpgradeMult,
      restoreMult,
      restoreSpeedMult,
      restoreOfflineMult,
      restoreFluxMult,
      goldenMult,
      nightMarketMult,
      globalSpeedMult,
      offlineMgrMult,
      restoreBonusMult,
      prestigeMgrMult,
      eventBonusMult,
      catMult,
    }
  }

  static getBusinessStats(b: BusinessDef, s: AfterlightSave) {
    const st = s.businesses[b.id]
    const level = st?.level || 0
    if (level <= 0) return { level: 0, payout: 0, cycleSec: b.cycleSec, automated: false, perSec: 0, mult: 1, outaged: false }

    const outaged = this.currentEvent?.kind === 'outage' && this.currentEvent.businessId === b.id
    const g = this.getGlobalMultipliers(s)
    const mgr = managers.find(m => m.businessId === b.id)
    const mgrLvl = mgr ? s.managers[mgr.id] || 0 : 0
    const automated = mgrLvl > 0

    let milestone = 1
    if (level >= 10) milestone *= 2
    if (level >= 25) milestone *= 2
    if (level >= 50) milestone *= 2.5
    if (level >= 100) milestone *= 3
    if (level >= 200) milestone *= 4

    const autoBonus = automated ? Math.pow(1.35, s.upgrades.biz_auto || 0) * (1 + (mgrLvl - 1) * 0.3) : 1
    const mgrIncomeBonus = mgr && mgrLvl > 0 && mgr.bonusKind === 'income' ? 1.5 * (1 + (mgrLvl - 1) * 0.25) : 1

    const now = Date.now()
    const convoyMult = this.boostedBizId === b.id && now < this.boostedUntil ? 2.5 : 1
    const patronMult = 1
    const rainyMult = now < s.rainyUntil ? (b.id === 'coffee' || b.id === 'farm' || b.id === 'moss' ? 1.8 : b.id === 'lemon' ? 0.8 : 1) : 1

    const mult =
      g.fluxMult *
      g.repMult *
      g.resMult *
      g.bizYieldMult *
      g.restoreMult *
      g.goldenMult *
      g.nightMarketMult *
      g.catMult[b.category] *
      milestone *
      autoBonus *
      mgrIncomeBonus *
      convoyMult *
      patronMult *
      rainyMult

    const speedDiv =
      Math.pow(1.087, s.upgrades.biz_speed || 0) *
      g.restoreSpeedMult *
      g.globalSpeedMult *
      (mgr && mgrLvl > 0 && mgr.bonusKind === 'speed' ? 1.18 : 1)

    const cycleSec = Math.max(0.22, b.cycleSec / speedDiv)
    const payout = b.baseIncome * level * mult
    const perSec = automated && !outaged ? payout / cycleSec : 0
    return { level, payout, cycleSec, automated, perSec, mult, outaged }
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
    const investedPts = (s.restorationInvested[districtIdx] || 0) * 18
    const decoPts = (s.decorations[districtIdx]?.length || 0) * 12
    const combined = totalLevels + investedPts + decoPts
    const pct = Math.min(100, Math.round((combined / def.restoreTarget) * 100))
    const stars = pct >= 100 ? 3 : pct >= 65 ? 2 : pct >= 30 ? 1 : 0
    return { totalLevels: combined, target: def.restoreTarget, pct, stars }
  }

  static getCityRestorePercent(s: AfterlightSave): number {
    const sum = districts.reduce((acc, d) => acc + this.getDistrictProgress(d.index, s).pct, 0)
    return Math.round(sum / districts.length)
  }

  static getPendingFluxCore(s: AfterlightSave): number {
    const g = this.getGlobalMultipliers(s)
    const raw = Math.floor(Math.sqrt(Math.max(0, s.runEarned) / 25000))
    const totalRestored = Object.keys(s.restoredDistricts).length * 2
    return Math.max(0, Math.floor((raw + totalRestored) * g.prestigeMgrMult * g.restoreFluxMult))
  }

  static maybeSpawnEvent(s: AfterlightSave) {
    const now = Date.now()
    if (this.currentEvent && now > this.currentEvent.expiresAt) {
      this.currentEvent = null
    }
    if (this.currentEvent || now - this.lastEventSpawn < 24000) return

    const activeBiz = businesses.filter(b => b.district === s.activeDistrict && (s.businesses[b.id]?.level || 0) > 0)
    if (activeBiz.length === 0) return

    this.lastEventSpawn = now
    const roll = Math.random()
    const kinds: CityEventKind[] = ['outage', 'drone', 'convoy', 'lamp', 'investor', 'visitor', 'patron']
    if (roll < 0.8) {
      let k = kinds[Math.floor(Math.random() * kinds.length)]
      if (k === 'outage' && activeBiz.length < 2) k = 'drone'
      this.forceEvent(k)
    } else if (roll < 0.9) {
      s.nightMarketUntil = now + 60000
    } else {
      s.rainyUntil = now + 45000
    }
  }

  static tick(dtSec: number): { collected: number; completedIds: string[] } {
    const s = SaveManager.get()
    let collected = 0
    const completedIds: string[] = []
    const autoCollect = (s.upgrades.qol_autocollect || 0) > 0
    this.maybeSpawnEvent(s)

    for (const dIdx of s.unlockedDistricts) {
      for (const b of businesses) {
        if (b.district !== dIdx) continue
        const st = s.businesses[b.id]
        if (!st || st.level <= 0) continue
        const info = this.getBusinessStats(b, s)
        if (info.outaged) continue
        if (info.automated) st.running = true
        if (!st.running) continue

        st.progress += dtSec / info.cycleSec
        if (st.progress >= 1) {
          const cycles = Math.floor(st.progress)
          st.progress = info.automated ? st.progress - cycles : 0
          if (!info.automated) st.running = false
          const earned = info.payout * cycles
          completedIds.push(b.id)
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

    for (const dIdx of s.unlockedDistricts) {
      const p = this.getDistrictProgress(dIdx, s)
      if (p.stars > (s.restoredDistricts[dIdx] || 0)) {
        s.restoredDistricts[dIdx] = p.stars
      }
    }
    return { collected, completedIds }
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
    if (now < s.lastSeen - 5000 || now < s.maxClockSeen - 5000) {
      return { elapsedSec: 0, cappedSec: 0, tampered: true, totalEarned: 0, bonusMult: 1, citizensReturned: 0, categories: {}, milestonesReached: [], items: [] }
    }
    const elapsedSec = Math.floor((now - s.lastSeen) / 1000)
    if (elapsedSec < 30) return null

    const g = this.getGlobalMultipliers(s)
    const maxHours = 12 + (s.upgrades.res_offline || 0) * 3
    const cappedSec = Math.min(elapsedSec, maxHours * 3600)
    const offlineYieldMult = (1 + (s.upgrades.res_offline || 0) * 0.25) * g.offlineMgrMult * g.restoreOfflineMult * 0.85

    const items: { name: [string, string]; earned: number }[] = []
    const categories: Record<string, number> = {}
    let totalEarned = 0
    for (const b of businesses) {
      if (!s.unlockedDistricts.includes(b.district)) continue
      const info = this.getBusinessStats(b, s)
      if (!info.automated || info.perSec <= 0) continue
      const earned = info.perSec * cappedSec * offlineYieldMult
      if (earned > 0) {
        totalEarned += earned
        categories[b.category] = (categories[b.category] || 0) + earned
        items.push({ name: b.name, earned })
      }
    }

    if (totalEarned <= 0) return null
    items.sort((a, b) => b.earned - a.earned)
    const citizensReturned = Math.max(4, Math.min(450, Math.round((cappedSec / 180) * (1 + Object.keys(s.restoredDistricts).length))))
    const milestonesReached = districts
      .filter(d => s.unlockedDistricts.includes(d.index) && this.getDistrictProgress(d.index, s).pct >= 30)
      .map(d => d.name[s.language === 'tr' ? 1 : 0])

    return { elapsedSec, cappedSec, tampered: false, totalEarned, bonusMult: offlineYieldMult, citizensReturned, categories, milestonesReached, items: items.slice(0, 6) }
  }

  static isGoalReady(goalId: (typeof cityGoals)[number]['id'], s: AfterlightSave): boolean {
    if (goalId === 'g_market_light') return this.getDistrictProgress(0, s).pct >= 100
    if (goalId === 'g_night_train') return (s.businesses.metro?.level || 0) > 0
    if (goalId === 'g_lost_bots') return s.eventsResolved >= 3
    if (goalId === 'g_biz_chain') return businesses.filter(b => b.district === 0 && (s.businesses[b.id]?.level || 0) > 0).length >= 6
    if (goalId === 'g_mgr_story') return Object.keys(s.managerTalents).length >= 1
    if (goalId === 'g_rooftop') return (s.businesses.farm?.level || 0) > 0
    if (goalId === 'g_tower_power') return (s.businesses.tower?.level || 0) > 0
    if (goalId === 'g_restore_any') return s.unlockedDistricts.length >= 2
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
