import type { ManagerTalent } from '../data/managers'

export interface BusinessState {
  level: number
  progress: number // 0..1
  running: boolean
  banked: number
}

export interface AfterlightSave {
  version: number
  cash: number
  totalEarned: number
  runEarned: number
  fluxCore: number
  reputation: number
  reboots: number
  activeDistrict: number
  unlockedDistricts: number[]
  restoredDistricts: Record<number, number>
  restorationInvested: Record<number, number> // manual restoration steps per district
  restoredCinematics: number[]
  decorations: Record<number, string[]>
  businesses: Record<string, BusinessState>
  managers: Record<string, number>
  managerTalents: Record<string, ManagerTalent>
  upgrades: Record<string, number>
  cosmeticsOwned: string[]
  equippedCosmetics: Record<string, string>
  questsClaimed: string[]
  eventsResolved: number
  offlineSecondsTotal: number
  goldenHourUntil: number
  goldenHourCooldownUntil: number
  nightMarketUntil: number
  rainyUntil: number
  dailyRestoreDone: string
  tutorialDone: boolean
  lastSeen: number
  maxClockSeen: number
  // Settings
  music: boolean
  sfx: boolean
  vibration: boolean
  quality: 'low' | 'medium' | 'high'
  language: 'en' | 'tr'
  skipIntro: boolean
  master: number
  musicLevel: number
  effectsLevel: number
}

const KEY = 'feware-afterlight-save'

export function defaultSave(): AfterlightSave {
  const now = Date.now()
  return {
    version: 3,
    cash: 18,
    totalEarned: 18,
    runEarned: 18,
    fluxCore: 0,
    reputation: 0,
    reboots: 0,
    activeDistrict: 0,
    unlockedDistricts: [0],
    restoredDistricts: {},
    restorationInvested: {},
    restoredCinematics: [],
    decorations: {},
    businesses: {
      lemon: { level: 1, progress: 0, running: false, banked: 0 },
    },
    managers: {},
    managerTalents: {},
    upgrades: {},
    cosmeticsOwned: ['av_founder', 'thm_cyber'],
    equippedCosmetics: { avatar: 'av_founder', theme: 'thm_cyber' },
    questsClaimed: [],
    eventsResolved: 0,
    offlineSecondsTotal: 0,
    goldenHourUntil: 0,
    goldenHourCooldownUntil: 0,
    nightMarketUntil: 0,
    rainyUntil: 0,
    dailyRestoreDone: '',
    tutorialDone: false,
    lastSeen: now,
    maxClockSeen: now,
    music: true,
    sfx: true,
    vibration: true,
    quality: 'high',
    language: 'en',
    skipIntro: false,
    master: 85,
    musicLevel: 76,
    effectsLevel: 82,
  }
}

export class SaveManager {
  private static mem: AfterlightSave

  static get(): AfterlightSave {
    if (!this.mem) {
      const base = defaultSave()
      try {
        const raw = localStorage.getItem(KEY)
        if (raw) {
          const parsed = JSON.parse(raw)
          if (parsed && typeof parsed === 'object') {
            this.mem = {
              ...base,
              ...parsed,
              version: 3,
              restoredCinematics: Array.isArray(parsed.restoredCinematics)
                ? parsed.restoredCinematics
                : Object.entries(parsed.restoredDistricts || {}).filter(([, v]) => (v as number) >= 3).map(([k]) => Number(k)),
              businesses: { ...base.businesses, ...(parsed.businesses || {}) },
              managers: { ...(parsed.managers || {}) },
              managerTalents: { ...(parsed.managerTalents || {}) },
              upgrades: { ...(parsed.upgrades || {}) },
              restoredDistricts: { ...(parsed.restoredDistricts || {}) },
              restorationInvested: { ...(parsed.restorationInvested || {}) },
              decorations: { ...(parsed.decorations || {}) },
              equippedCosmetics: { ...base.equippedCosmetics, ...(parsed.equippedCosmetics || {}) },
              unlockedDistricts: Array.isArray(parsed.unlockedDistricts) && parsed.unlockedDistricts.length ? parsed.unlockedDistricts : [0],
              cosmeticsOwned: Array.isArray(parsed.cosmeticsOwned) ? parsed.cosmeticsOwned : base.cosmeticsOwned,
              questsClaimed: Array.isArray(parsed.questsClaimed) ? parsed.questsClaimed : [],
              tutorialDone: typeof parsed.tutorialDone === 'boolean' ? parsed.tutorialDone : (Number(parsed.totalEarned) || 0) > 50,
            }
          } else {
            this.mem = base
          }
        } else {
          this.mem = base
        }
      } catch {
        this.mem = base
      }
    }
    return this.mem
  }

  static persist() {
    if (!this.mem) return
    const now = Date.now()
    this.mem.lastSeen = now
    if (now > this.mem.maxClockSeen) this.mem.maxClockSeen = now
    try {
      localStorage.setItem(KEY, JSON.stringify(this.mem))
    } catch {
      /* Memory fallback in private mode */
    }
  }

  static update(fn: (s: AfterlightSave) => void) {
    const s = this.get()
    fn(s)
    this.persist()
  }

  static exportSave(): string {
    this.persist()
    return JSON.stringify(this.get())
  }

  static importSave(jsonStr: string): boolean {
    try {
      const parsed = JSON.parse(jsonStr)
      if (!parsed || typeof parsed !== 'object' || typeof parsed.cash !== 'number' || !parsed.businesses) return false
      const base = defaultSave()
      this.mem = {
        ...base,
        ...parsed,
        version: 3,
        restoredCinematics: Array.isArray(parsed.restoredCinematics) ? parsed.restoredCinematics : [],
        businesses: { ...base.businesses, ...parsed.businesses },
        managers: parsed.managers || {},
        managerTalents: parsed.managerTalents || {},
        upgrades: parsed.upgrades || {},
        restoredDistricts: parsed.restoredDistricts || {},
        restorationInvested: parsed.restorationInvested || {},
        decorations: parsed.decorations || {},
      }
      this.persist()
      return true
    } catch {
      return false
    }
  }

  static resetAll() {
    const s = this.get()
    const prefs = {
      music: s.music,
      sfx: s.sfx,
      vibration: s.vibration,
      quality: s.quality,
      language: s.language,
      skipIntro: s.skipIntro,
      master: s.master,
      musicLevel: s.musicLevel,
      effectsLevel: s.effectsLevel,
    }
    this.mem = { ...defaultSave(), ...prefs }
    this.persist()
  }
}

export function tr(en: string, turkish: string) {
  return SaveManager.get().language === 'tr' ? turkish : en
}

export function buzz(ms = 8) {
  if (SaveManager.get().vibration) {
    try {
      navigator.vibrate?.(ms)
    } catch {
      /* Unsupported WebView */
    }
  }
}
