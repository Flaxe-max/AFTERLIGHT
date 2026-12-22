import { businesses, type BusinessDef } from '../data/businesses'
import { cityGoals, cosmetics, decorations } from '../data/collections'
import { districts } from '../data/districts'
import { managers, talentOptions, type ManagerDef, type ManagerTalent } from '../data/managers'
import { upgrades, type UpgradeCategory } from '../data/upgrades'
import type { CityScene } from '../scenes/CityScene'
import { AudioManager, type MusicKey } from '../systems/AudioManager'
import { Economy, fmtCash, fmtDuration, type ActiveCityEvent, type BuyMode, type OfflineBreakdown } from '../systems/Economy'
import { buzz, SaveManager, tr } from '../systems/SaveManager'

type Tab = 'menu' | 'city' | 'businesses' | 'districts' | 'lab' | 'settings'
type Sheet = { type: 'biz'; id: string } | { type: 'convoy' | 'lamp' | 'investor' | 'visitor' | 'reboot' } | null

const ICON = {
  city: '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M3 21V9l5-3v15H3zm6 0V4l6-2v19H9zm7 0V10l5 2v9h-5z"/></svg>',
  biz: '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M13 2 4 14h6l-1 8 9-12h-6l1-8z"/></svg>',
  map: '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M12 2a7 7 0 0 0-7 7c0 5 7 13 7 13s7-8 7-13a7 7 0 0 0-7-7zm0 9.5A2.5 2.5 0 1 1 12 6a2.5 2.5 0 0 1 0 5.5z"/></svg>',
  lab: '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M9 2h6v2h-1v5l5 9a2 2 0 0 1-1.7 3H6.7A2 2 0 0 1 5 18l5-9V4H9V2z"/></svg>',
  gear: '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M12 8a4 4 0 1 0 0 8 4 4 0 0 0 0-8zm9 5v-2l-2.1-.5a7 7 0 0 0-.8-1.9l1.1-1.9-1.4-1.4-1.9 1.1a7 7 0 0 0-1.9-.8L13 3h-2l-.5 2.1a7 7 0 0 0-1.9.8L6.7 4.8 5.3 6.2l1.1 1.9a7 7 0 0 0-.8 1.9L3.5 11v2l2.1.5c.2.7.5 1.3.8 1.9l-1.1 1.9 1.4 1.4 1.9-1.1c.6.3 1.2.6 1.9.8L11 21h2l.5-2.1c.7-.2 1.3-.5 1.9-.8l1.9 1.1 1.4-1.4-1.1-1.9c.3-.6.6-1.2.8-1.9L21 13z"/></svg>',
}

function art(b: BusinessDef, lvl: number): string {
  const c = lvl > 0 ? b.accent : '#5a668f'
  const f = `fill="${c}"`
  const k = `fill="none" stroke="${c}" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"`
  const body: Record<string, string> = {
    cart: `<path ${k} d="M8 22h32l-3-9H11z"/><path ${k} d="M10 22v14h28V22"/><circle ${f} cx="24" cy="8" r="5"/><path ${k} d="M14 30h20"/>`,
    coffee: `<path ${k} d="M10 16h22v12a8 8 0 0 1-8 8h-6a8 8 0 0 1-8-8z"/><path ${k} d="M32 20h4a4 4 0 0 1 0 8h-4"/><path ${k} d="M16 6c-2 3 2 4 0 7M23 6c-2 3 2 4 0 7"/>`,
    garage: `<path ${k} d="M6 38V18l18-9 18 9v20"/><path ${k} d="M14 38V26h20v12"/><path ${k} d="M14 30h20M14 34h20"/>`,
    radio: `<path ${k} d="M24 40V14"/><circle ${f} cx="24" cy="12" r="3.2"/><path ${k} d="M15 8a13 13 0 0 0 0 10M33 8a13 13 0 0 1 0 10M9 4a21 21 0 0 0 0 18M39 4a21 21 0 0 1 0 18"/><path ${k} d="M14 40h20"/>`,
    drone: `<rect ${k} x="15" y="20" width="18" height="9" rx="4"/><path ${k} d="M6 16h14M28 16h14M13 16v4M35 16v4"/><rect ${f} x="20" y="33" width="8" height="7" rx="1.5"/>`,
    cinema: `<rect ${k} x="7" y="12" width="34" height="22" rx="3"/><path ${k} d="M20 18l10 5-10 5z"/><path ${k} d="M13 40h22"/>`,
    metro: `<circle ${k} cx="24" cy="24" r="16"/><path ${k} d="M15 33V16l9 11 9-11v17"/>`,
    farm: `<path ${k} d="M6 36a18 18 0 0 1 36 0z"/><path ${k} d="M24 36V22M24 28c-5 0-7-3-7-6 5 0 7 3 7 6zM24 26c4 0 6-3 6-5-4 0-6 2-6 5z"/>`,
    data: `<rect ${k} x="10" y="7" width="28" height="10" rx="2"/><rect ${k} x="10" y="19" width="28" height="10" rx="2"/><rect ${k} x="10" y="31" width="28" height="10" rx="2"/><circle ${f} cx="16" cy="12" r="1.6"/><circle ${f} cx="16" cy="24" r="1.6"/><circle ${f} cx="16" cy="36" r="1.6"/>`,
    tower: `<path ${k} d="M24 4v10M18 44l4-30h4l4 30z"/><path ${k} d="M14 20 24 14l10 6"/><circle ${f} cx="24" cy="4" r="2.6"/>`,
  }
  return `<svg viewBox="0 0 48 48" class="ico">${body[b.iconType] || body.tower}</svg>`
}

export class AppUI {
  private root: HTMLElement
  private scene: CityScene
  private tab: Tab = 'menu'
  private sheet: Sheet = null
  private sheetFresh = false
  private labTab: 'upgrades' | 'managers' | 'collection' = 'upgrades'
  private upgCat: UpgradeCategory = 'business'
  private buyMode: BuyMode = 1
  private offline: OfflineBreakdown | null = null
  private offCounted = false
  private cine: { d: number; reward: number } | null = null
  private tutStep: number | null = null
  private resetConfirm = 0
  private exportText = ''
  private displayCash = SaveManager.get().cash
  private lastEvKey = ''
  private lastPct = -1
  private scrollTop = 0

  constructor(scene: CityScene) {
    this.root = document.getElementById('ui')!
    this.scene = scene
    this.offline = Economy.computeOfflineReport()
    scene.onBuildingTap = id => this.onBuildingTap(id)
    scene.onEventTap = kind => this.onEventTap(kind)
    this.render()
  }

  /* ---------- feedback ---------- */
  private toast(msg: string) {
    this.root.querySelector('.toast')?.remove()
    const el = document.createElement('div')
    el.className = 'toast'
    el.textContent = msg
    this.root.appendChild(el)
    window.setTimeout(() => el.remove(), 2400)
  }
  private syncAudio() {
    if (this.tab === 'menu') AudioManager.setMusic('menu')
    else AudioManager.setMusic(('dist' + Math.min(5, Math.max(0, SaveManager.get().activeDistrict))) as MusicKey)
    const s = SaveManager.get(), now = Date.now()
    AudioManager.setEventActive(!!Economy.currentEvent || now < s.goldenHourUntil || now < s.nightMarketUntil)
  }
  private openSheet(sh: Sheet) { this.sheet = sh; this.sheetFresh = true; this.scene.setFocus(sh && sh.type === 'biz' ? sh.id : null); this.render() }
  private closeSheet() { this.sheet = null; this.scene.setFocus(null); this.render() }

  /* ---------- game actions ---------- */
  private doProduce(id: string) {
    const s = SaveManager.get(), st = s.businesses[id]
    if (!st || st.level <= 0) return
    if (st.banked > 0) {
      SaveManager.update(d => { d.cash += st.banked; d.totalEarned += st.banked; d.runEarned += st.banked; st.banked = 0 })
      AudioManager.play('coin')
      this.scene.emitStreamFromBuilding(id, 0xffd85c, 9)
    } else if (!st.running) { SaveManager.update(d => { d.businesses[id].running = true }); AudioManager.play('click') }
    else { SaveManager.update(d => { d.businesses[id].progress = Math.min(0.99, d.businesses[id].progress + 0.3) }); AudioManager.play('click') }
    buzz()
  }
  private doUnlock(id: string) {
    const b = businesses.find(x => x.id === id)!, s = SaveManager.get()
    if (s.cash < b.baseCost) return false
    SaveManager.update(d => { d.cash -= b.baseCost; d.businesses[id] = { level: 1, progress: 0, running: false, banked: 0 }; d.reputation += 10 })
    AudioManager.play('unlock'); buzz(14)
    this.scene.triggerBuildingBounce(id); this.scene.focusBuilding(id); this.scene.emitSparks(0.5, 0.45, hexNum(b.accent), 22)
    return true
  }
  private doUpgrade(id: string, count = 1) {
    const b = businesses.find(x => x.id === id)!, s = SaveManager.get(), st = s.businesses[id]
    const cnt = Math.max(1, count)
    const cost = Economy.getBusinessCost(b, st.level, cnt)
    if (s.cash < cost) return false
    SaveManager.update(d => { d.cash -= cost; d.businesses[id].level += cnt })
    AudioManager.play('upgrade'); buzz(12)
    this.scene.triggerBuildingBounce(id); this.scene.emitStreamFromBuilding(id, hexNum(b.accent), 7); this.scene.emitSparks(0.5, 0.42, hexNum(b.accent), 14)
    if (this.tutStep === 2) { this.tutStep = 3; this.sheet = null; this.scene.setFocus(null) }
    return true
  }
  private doHire(mgrId: string) {
    const m = managers.find(x => x.id === mgrId)!, s = SaveManager.get(), cur = s.managers[m.id] || 0
    const cost = cur === 0 ? m.hireCost : Math.round(m.hireCost * Math.pow(2.6, cur))
    if (s.cash < cost) return
    SaveManager.update(d => { d.cash -= cost; d.managers[m.id] = cur + 1; d.reputation += 8; if (d.businesses[m.businessId]) d.businesses[m.businessId].running = true })
    AudioManager.play('hire'); buzz(16)
    this.scene.triggerBuildingBounce(m.businessId)
    this.toast(`${m.name} ${tr('joined the street', 'sokağa katıldı')}`)
  }
  private onBuildingTap(id: string) {
    const ev = Economy.currentEvent, s = SaveManager.get()
    if (ev?.kind === 'outage' && ev.businessId === id) return this.fixOutage(id)
    if (ev?.kind === 'patron' && ev.businessId === id) { this.claimPatron(id); return }
    if ((s.businesses[id]?.level || 0) > 0) this.doProduce(id)
    if (this.tutStep === 1) this.tutStep = 2
    this.openSheet({ type: 'biz', id })
  }
  private fixOutage(id: string) {
    Economy.currentEvent = null
    const bonus = Math.max(40, Economy.getTotalPerSec(SaveManager.get()) * 14)
    SaveManager.update(d => { d.reputation += 12; d.eventsResolved++; d.cash += bonus; d.totalEarned += bonus; d.runEarned += bonus })
    AudioManager.play('restore'); buzz(20)
    this.scene.triggerBuildingBounce(id); this.scene.emitStreamFromBuilding(id, 0x4dffab, 10); this.scene.triggerRestoreWave()
    this.toast(`${tr('Power back on', 'Enerji geri geldi')} · +${fmtCash(bonus)}`)
    this.render()
  }
  private claimPatron(id: string) {
    Economy.currentEvent = null; Economy.boostedBizId = id; Economy.boostedUntil = Date.now() + 30000
    SaveManager.update(d => { d.reputation += 10; d.eventsResolved++ })
    AudioManager.play('unlock'); this.scene.triggerBuildingBounce(id); this.scene.emitSparks(0.5, 0.4, 0xffd85c, 20)
    this.toast(tr('Secret customer! ×2.5 for 30s', 'Gizli müşteri! 30sn ×2.5'))
    this.render()
  }
  private onEventTap(kind: string) {
    const ev = Economy.currentEvent
    if (!ev) return
    if (kind === 'drone') {
      Economy.currentEvent = null
      const bonus = Math.max(120, Economy.getTotalPerSec(SaveManager.get()) * 24)
      SaveManager.update(d => { d.cash += bonus; d.totalEarned += bonus; d.runEarned += bonus; d.reputation += 15; d.eventsResolved++ })
      AudioManager.play('restore'); buzz(18); this.scene.emitSparks(0.5, 0.3, 0xffcf5c, 22)
      this.toast(`${tr('Drone repaired', 'Drone onarıldı')} · +${fmtCash(bonus)}`)
      return this.render()
    }
    if (kind === 'outage' && ev.businessId) return this.fixOutage(ev.businessId)
    if (kind === 'patron' && ev.businessId) return this.claimPatron(ev.businessId)
    AudioManager.play('panel'); buzz()
    this.openSheet({ type: kind as 'convoy' | 'lamp' | 'investor' | 'visitor' })
  }
  private resolveEvent(msg: string) {
    Economy.currentEvent = null
    SaveManager.update(d => { d.eventsResolved++ })
    this.sheet = null; this.scene.setFocus(null); this.toast(msg); this.render()
  }

  /* ---------- per-frame ---------- */
  tickVisuals(dt: number) {
    const { completedIds } = Economy.tick(dt)
    const s = SaveManager.get()
    this.displayCash += (s.cash - this.displayCash) * Math.min(1, dt * 10)
    if (Math.abs(s.cash - this.displayCash) < 0.5) this.displayCash = s.cash
    if (this.tab === 'city') for (const id of completedIds) if (Math.random() < 0.6) this.scene.emitStreamFromBuilding(id, 0xffd85c, 2)

    const dp = Economy.getDistrictProgress(s.activeDistrict, s)
    if (dp.pct !== this.lastPct) { this.lastPct = dp.pct; AudioManager.setRestoreLevel(dp.pct) }

    const q = (id: string) => this.root.querySelector<HTMLElement>(id)
    const cash = q('#hud-cash'); if (cash) cash.textContent = fmtCash(this.displayCash)
    const rate = q('#hud-rate'); if (rate) rate.textContent = `${fmtCash(Economy.getTotalPerSec(s))}/${tr('sec', 'sn')}`
    const ring = this.root.querySelector<SVGCircleElement>('#hud-ring'); if (ring) ring.style.strokeDashoffset = String(100 * (1 - dp.pct / 100))
    const pct = q('#hud-pct'); if (pct) pct.textContent = String(dp.pct)

    const nt = this.nextTarget(s)
    const fill = q('#dock-fill'), dock = q('#dock-btn')
    if (nt && fill && dock) { fill.style.width = Math.min(100, (s.cash / nt.cost) * 100) + '%'; dock.classList.toggle('ready', s.cash >= nt.cost) }

    if (this.sheet?.type === 'biz') {
      const st = s.businesses[this.sheet.id]
      const pr = q('#sheet-prog'); if (pr && st) pr.style.width = Math.min(100, st.progress * 100) + '%'
    }
    if (this.tab === 'businesses') for (const b of businesses) {
      const st = s.businesses[b.id]
      if (!st || st.level <= 0) continue
      const c = this.root.querySelector<SVGCircleElement>(`[data-prog="${b.id}"]`)
      if (c) c.style.strokeDashoffset = String(188 * (1 - st.progress))
    }

    // re-render when the set of live events changes
    const ev = Economy.currentEvent, now = Date.now()
    const key = (ev && now < ev.expiresAt ? ev.kind + ev.startAt : '-') + (now < s.goldenHourUntil) + (now < s.nightMarketUntil) + (now < s.rainyUntil) + (now >= s.goldenHourCooldownUntil)
    if (key !== this.lastEvKey) {
      this.lastEvKey = key
      if (ev && now >= ev.expiresAt) Economy.currentEvent = null
      if (this.tab === 'city' && !this.cine && !this.offline) { if (!this.sheet) this.render(); else this.syncAudio() }
    }

    // district restore cinematic
    if (this.tab === 'city' && !this.cine && !this.offline) {
      for (const d of s.unlockedDistricts) {
        if (Economy.getDistrictProgress(d, s).pct >= 100 && !s.restoredCinematics.includes(d)) {
          SaveManager.update(x => { x.restoredCinematics.push(d); x.fluxCore += 3; x.reputation += 40 })
          this.cine = { d, reward: 3 }
          this.sheet = null; this.scene.setFocus(null); this.scene.playCinematic()
          AudioManager.play('restore'); buzz(30)
          this.render()
          break
        }
      }
    }
  }

  private nextTarget(s = SaveManager.get()) {
    const list = businesses.filter(b => b.district === s.activeDistrict)
    const firstLocked = list.find(b => (s.businesses[b.id]?.level || 0) === 0)
    let best: { b: BusinessDef; cost: number; lvl: number } | null = null
    for (const b of list) {
      const lvl = s.businesses[b.id]?.level || 0
      if (lvl === 0 && b !== firstLocked) continue
      const cost = lvl > 0 ? Economy.getBusinessCost(b, lvl, 1) : b.baseCost
      if (!best || cost < best.cost) best = { b, cost, lvl }
    }
    return best
  }

  /* ---------- render ---------- */
  render() {
    const s = SaveManager.get()
    document.documentElement.lang = s.language
    this.scene.setMenuMode(this.tab === 'menu')
    this.syncAudio()
    const prev = this.root.querySelector<HTMLElement>('.scroll')?.scrollTop || this.scrollTop
    if (this.tab === 'city' && this.tutStep === null && !s.tutorialDone && !this.offline && !this.cine) this.tutStep = 0
    let html = ''
    if (this.tab === 'menu') html = this.vMenu()
    else if (this.tab === 'city') html = this.vCity()
    else if (this.tab === 'businesses') html = this.vBusinesses()
    else if (this.tab === 'districts') html = this.vDistricts()
    else if (this.tab === 'lab') html = this.vLab()
    else html = this.vSettings()
    if (this.tab === 'city' || this.sheet) html += this.vSheet()
    if (this.tab === 'city' && this.tutStep !== null && !this.offline && !this.cine) html += this.vTutorial()
    if (this.cine) html += this.vCine()
    if (this.offline) html += this.vOffline(this.offline)
    this.root.innerHTML = '<div class="vignette"></div>' + html
    this.sheetFresh = false
    const sc = this.root.querySelector<HTMLElement>('.scroll'); if (sc) sc.scrollTop = prev
    this.bind()
    if (this.offline && !this.offCounted) { this.offCounted = true; this.countUp('#off-total', this.offline.totalEarned) }
  }

  private countUp(sel: string, to: number) {
    const t0 = performance.now() + 700
    const step = (t: number) => {
      const el = this.root.querySelector<HTMLElement>(sel)
      if (!el) return
      const k = Math.max(0, Math.min(1, (t - t0) / 1900))
      el.textContent = '+' + fmtCash(to * (1 - Math.pow(1 - k, 3)))
      if (k < 1) requestAnimationFrame(step)
    }
    requestAnimationFrame(step)
  }

  private tabbar(active: Tab) {
    const t = (id: Tab, ic: string, label: string) => `<button class="tab ${active === id ? 'on' : ''}" data-tab="${id}">${ic}<span>${label}</span></button>`
    return `<nav class="tabbar">${t('city', ICON.city, tr('CITY', 'ŞEHİR'))}${t('businesses', ICON.biz, tr('BUSINESS', 'İŞLETME'))}${t('districts', ICON.map, tr('DISTRICTS', 'BÖLGELER'))}${t('lab', ICON.lab, 'LAB')}</nav>`
  }

  private vMenu() {
    const s = SaveManager.get()
    return `<section class="menu">
      <div class="menu-top"><span class="chip">✦ ${s.fluxCore} · 🏙 ${Economy.getCityRestorePercent(s)}%</span><button class="round" data-tab="settings" aria-label="Settings">${ICON.gear}</button></div>
      <div class="title"><small>FEWARE ENGINE</small><h1>AFTER<span>LIGHT</span></h1><p>${tr('The city went dark. Bring it back, one light at a time.', 'Şehir karardı. Işıkları tek tek geri getir.')}</p></div>
      <div class="menu-cta"><button class="btn-play" data-tab="city">▶ &nbsp;${s.totalEarned > 30 ? tr('CONTINUE', 'DEVAM ET') : tr('START', 'BAŞLA')}</button>
        <button class="btn-text" data-tab="districts">${tr('CITY MAP', 'ŞEHİR HARİTASI')}</button></div>
    </section>`
  }

  private banner(s = SaveManager.get()) {
    const ev = Economy.currentEvent, now = Date.now()
    const nm = (id?: string) => { const b = businesses.find(x => x.id === id); return b ? tr(b.name[0], b.name[1]) : '' }
    const mk = (cls: string, ic: string, t1: string, t2: string, btn = '', act = '') =>
      `<div class="banner ${cls}"><span class="ic">${ic}</span><div class="tx">${t1}<small>${t2}</small></div>${btn ? `<button data-act="${act}">${btn}</button>` : ''}</div>`
    if (ev && now < ev.expiresAt) {
      const show = tr('SHOW', 'GÖSTER')
      if (ev.kind === 'outage') return mk('bad', '⚡', `${tr('Power outage', 'Elektrik kesintisi')}: ${nm(ev.businessId)}`, tr('Tap the dark building', 'Karanlık binaya dokun'), show, 'focus-event')
      if (ev.kind === 'drone') return mk('', '🛸', tr('Broken drone overhead', 'Gökyüzünde bozuk drone'), tr('Tap it to repair', 'Dokunup onar'), show, 'focus-event')
      if (ev.kind === 'convoy') return mk('good', '🚚', tr('Visitor convoy passing', 'Ziyaretçi konvoyu geçiyor'), tr('Catch it on the road', 'Yolda yakala'), show, 'focus-event')
      if (ev.kind === 'lamp') return mk('', '💡', tr('A street lamp is flickering', 'Bir sokak lambası titriyor'), tr('Restore it', 'Onar'), show, 'focus-event')
      if (ev.kind === 'investor') return mk('good', '💼', tr('Wandering investor', 'Gezgin yatırımcı'), tr('Hear the offer', 'Teklifi dinle'), show, 'focus-event')
      if (ev.kind === 'visitor') return mk('good', '🧑‍🔧', tr('A mentor arrived in town', 'Şehre bir mentor geldi'), tr('Say hello', 'Merhaba de'), show, 'focus-event')
      if (ev.kind === 'patron') return mk('good', '🕵️', `${tr('Secret customer at', 'Gizli müşteri:')} ${nm(ev.businessId)}`, tr('Tap the building', 'Binaya dokun'), show, 'focus-event')
    }
    if (now < s.goldenHourUntil) return mk('chip-s', '☀️', tr('Golden Hour ×2.5', 'Altın Saat ×2.5'), '')
    if (now < s.nightMarketUntil) return mk('chip-s', '🏮', tr('Night Market ×1.5', 'Gece Pazarı ×1.5'), '')
    if (now < s.rainyUntil) return mk('chip-s good', '🌧️', tr('Rainy night', 'Yağmurlu gece'), '')
    if (now >= s.goldenHourCooldownUntil && Economy.getTotalPerSec(s) > 0) return mk('chip-s', '☀️', tr('Golden Hour', 'Altın Saat'), '', tr('START', 'BAŞLAT'), 'golden')
    return ''
  }

  private vCity() {
    const s = SaveManager.get(), d = districts[s.activeDistrict] || districts[0], dp = Economy.getDistrictProgress(d.index, s)
    const nt = this.nextTarget(s)
    const banked = Object.values(s.businesses).reduce((a, b) => a + b.banked, 0)
    let dock = ''
    if (nt) {
      const ready = s.cash >= nt.cost
      dock = `<div class="dock"><button id="dock-btn" class="dock-btn ${ready ? 'ready' : ''}" data-act="dock-go" data-id="${nt.b.id}">
        <i class="fill" id="dock-fill" style="width:${Math.min(100, (s.cash / nt.cost) * 100)}%"></i>
        <span class="art" style="--acc:${nt.b.accent}">${art(nt.b, 1)}</span>
        <span class="tx"><small>${nt.lvl > 0 ? tr('NEXT LIGHT', 'SIRADAKİ IŞIK') : tr('NEW BUILDING', 'YENİ BİNA')}</small><b>${tr(nt.b.name[0], nt.b.name[1])}</b></span>
        <span class="go">${nt.lvl > 0 ? tr('UPGRADE', 'YÜKSELT') : tr('BUILD', 'İNŞA')}<br><small>${fmtCash(nt.cost)}</small></span></button></div>`
    }
    return `<section>
      <header class="hud"><div class="money"><b id="hud-cash">${fmtCash(this.displayCash)}</b><span id="hud-rate">${fmtCash(Economy.getTotalPerSec(s))}/${tr('sec', 'sn')}</span></div>
        <div class="hud-right"><span class="cur">✦ ${s.fluxCore}</span><button class="round" data-tab="settings" aria-label="Settings">${ICON.gear}</button></div></header>
      <div class="district"><div class="ring"><svg viewBox="0 0 38 38" width="38" height="38"><circle cx="19" cy="19" r="16" fill="rgba(4,7,18,.6)" stroke="rgba(255,255,255,.12)" stroke-width="3.5"/><circle id="hud-ring" cx="19" cy="19" r="16" fill="none" stroke="${d.palette.accent}" stroke-width="3.5" stroke-linecap="round" pathLength="100" stroke-dasharray="100" stroke-dashoffset="${100 * (1 - dp.pct / 100)}"/></svg><b><span id="hud-pct">${dp.pct}</span></b></div>
        <div><span>${tr(d.name[0], d.name[1])}</span><small>★ ${s.reputation} ${tr('reputation', 'itibar')}</small></div></div>
      ${banked > 0 ? `<button class="collect-chip" data-act="collect-all">💎 ${fmtCash(banked)}</button>` : ''}
      ${this.cine || this.tutStep !== null ? '' : this.banner(s)}
      ${this.cine || this.tutStep !== null ? '' : dock}
      ${this.tabbar('city')}
    </section>`
  }

  private vSheet() {
    const sh = this.sheet
    if (!sh) return ''
    const s = SaveManager.get()
    const wrap = (inner: string) => `<div class="scrim" data-act="close-sheet"></div><div class="sheet ${this.sheetFresh ? '' : 'noanim'}" id="sheet"><div class="grab" data-grab></div>${inner}</div>`
    if (sh.type === 'biz') {
      const b = businesses.find(x => x.id === sh.id)!
      const st = s.businesses[b.id], lvl = st?.level || 0
      const mgr = managers.find(m => m.businessId === b.id)!, mLvl = s.managers[mgr.id] || 0
      const info = Economy.getBusinessStats(b, s)
      const mCost = mLvl === 0 ? mgr.hireCost : Math.round(mgr.hireCost * Math.pow(2.6, mLvl))
      const cost = lvl > 0 ? Economy.getBusinessCost(b, lvl, 1) : b.baseCost
      const crossing = [10, 25, 50, 100, 200].includes(lvl + 1)
      const nextRate = lvl > 0 ? (info.automated ? info.perSec : info.payout / info.cycleSec) * ((lvl + 1) / lvl) * (crossing ? 2 : 1) : 0
      const curRate = info.automated ? info.perSec : info.payout / Math.max(0.1, info.cycleSec)
      return wrap(`<div class="sh-top"><div class="sh-art" style="--acc:${b.accent}">${art(b, Math.max(1, lvl))}</div>
        <div class="sh-info"><h3>${tr(b.name[0], b.name[1])}</h3>${lvl > 0 ? `<span class="sh-lv">Lv.${lvl}</span>` : `<span class="sh-lv" style="color:var(--cyan);background:rgba(62,246,255,.14)">${tr('NOT BUILT', 'İNŞA EDİLMEDİ')}</span>`}
          ${lvl > 0 ? `<div class="sh-inc">${fmtCash(curRate)}<small> /${tr('sec', 'sn')}</small></div>` : ''}</div></div>
        ${lvl > 0 ? `<div class="sh-next"><span>${crossing ? '⭐ ' + tr('Milestone ×2 next level!', 'Sonraki seviyede ×2 bonus!') : tr('Next level', 'Sonraki seviye')}</span><b>+${fmtCash(Math.max(0, nextRate - curRate))}/${tr('sec', 'sn')}</b></div>
          <div class="bar" style="--acc:${b.accent}"><i id="sheet-prog" style="width:${Math.min(100, (st.progress || 0) * 100)}%"></i></div>` : ''}
        <button class="btn-main ${this.tutStep === 2 ? 'tut-glow' : ''}" data-act="${lvl > 0 ? 'sheet-upgrade' : 'sheet-build'}" data-id="${b.id}" ${s.cash < cost ? 'disabled' : ''}>${lvl > 0 ? tr('UPGRADE', 'YÜKSELT') : tr('BUILD', 'İNŞA ET')} <small>${fmtCash(cost)}</small></button>
        ${lvl > 0 && !info.automated ? `<button class="btn-sub" data-act="sheet-produce" data-id="${b.id}">${(st.banked || 0) > 0 ? '💎 ' + tr('COLLECT', 'TOPLA') + ' ' + fmtCash(st.banked) : '▶ ' + tr('PRODUCE', 'ÜRET')}</button>` : ''}
        ${lvl > 0 ? `<div class="mgr"><span class="pt" style="background:${mgr.hue}2e;color:${mgr.hue}">${mgr.name.slice(0, 2).toUpperCase()}</span>
          <div class="tx">${mgr.name}<small>${mLvl > 0 ? `Lv.${mLvl} · ${tr(mgr.title[0], mgr.title[1])}` : tr(mgr.bonusDesc[0], mgr.bonusDesc[1])}</small></div>
          <button data-act="hire-mgr" data-id="${mgr.id}" ${s.cash < mCost ? 'disabled' : ''}>${mLvl > 0 ? tr('TRAIN', 'EĞİT') : tr('HIRE', 'İŞE AL')}<br>${fmtCash(mCost)}</button></div>` : ''}`)
    }
    if (sh.type === 'convoy') {
      const list = businesses.filter(b => b.district === s.activeDistrict && (s.businesses[b.id]?.level || 0) > 0)
      return wrap(`<div class="choice-title">🚚 ${tr('Visitor Convoy', 'Ziyaretçi Konvoyu')}</div><p class="choice-sub">${tr('Pick one business to host them. ×2.5 income for 45 seconds.', 'Onları ağırlayacak bir işletme seç. 45 saniye ×2.5 gelir.')}</p>
        ${list.slice(0, 5).map(b => `<button class="choice" data-act="convoy-pick" data-id="${b.id}"><span class="ic" style="color:${b.accent}">${art(b, 1)}</span><div><b>${tr(b.name[0], b.name[1])}</b><small>Lv.${s.businesses[b.id].level} · ×2.5</small></div></button>`).join('')}`)
    }
    if (sh.type === 'lamp') {
      const cost = Math.round(Economy.getRestoreStepCost(s.activeDistrict, s) * 0.5)
      return wrap(`<div class="choice-title">💡 ${tr('Flickering Street Lamp', 'Titreyen Sokak Lambası')}</div><p class="choice-sub">${tr('A piece of the old city is still broken. How do you want to fix it?', 'Eski şehrin bir parçası hâlâ bozuk. Nasıl onaracaksın?')}</p>
        <button class="choice" data-act="lamp-quick"><span class="ic">🔧</span><div><b>${tr('Quick patch', 'Hızlı yama')}</b><small>${tr('Free · +10 reputation', 'Ücretsiz · +10 itibar')}</small></div></button>
        <button class="choice hot" data-act="lamp-full" ${s.cash < cost ? 'disabled' : ''}><span class="ic">✨</span><div><b>${tr('Full restoration', 'Tam restorasyon')} · ${fmtCash(cost)}</b><small>${tr('+1 restore step · +20 reputation', '+1 restore adımı · +20 itibar')}</small></div></button>`)
    }
    if (sh.type === 'investor') {
      const a = Math.max(20, s.cash * 0.1), r = Math.max(50, s.cash * 0.25)
      return wrap(`<div class="choice-title">💼 ${tr('Wandering Investor', 'Gezgin Yatırımcı')}</div><p class="choice-sub">${tr('She offers two deals. Neither requires an ad or a connection.', 'İki teklif sunuyor. Reklam ya da internet gerekmez.')}</p>
        <button class="choice" data-act="inv-safe" ${s.cash < a ? 'disabled' : ''}><span class="ic">🛡️</span><div><b>${tr('Safe deal', 'Güvenli anlaşma')} · ${fmtCash(a)}</b><small>${tr('Guaranteed +30% return', 'Garanti %30 kâr')}</small></div></button>
        <button class="choice hot" data-act="inv-risk" ${s.cash < r ? 'disabled' : ''}><span class="ic">🎲</span><div><b>${tr('Risky bet', 'Riskli bahis')} · ${fmtCash(r)}</b><small>${tr('60% chance ×2.6 · else lose it', '%60 şansla ×2.6 · yoksa kaybedersin')}</small></div></button>`)
    }
    if (sh.type === 'visitor') {
      const hired = Object.keys(s.managers).filter(k => s.managers[k] > 0)
      return wrap(`<div class="choice-title">🧑‍🔧 ${tr('A Mentor Arrives', 'Bir Mentor Geldi')}</div><p class="choice-sub">${tr('An old FeWare engineer is passing through town.', 'Eski bir FeWare mühendisi şehirden geçiyor.')}</p>
        <button class="choice hot" data-act="vis-train" ${hired.length === 0 ? 'disabled' : ''}><span class="ic">📈</span><div><b>${tr('Train a manager', 'Bir yöneticiyi eğit')}</b><small>${hired.length ? tr('Free +1 level for a random manager', 'Rastgele yöneticiye bedava +1 seviye') : tr('Hire a manager first', 'Önce yönetici işe al')}</small></div></button>
        <button class="choice" data-act="vis-gift"><span class="ic">🎁</span><div><b>${tr('Accept the gift', 'Hediyeyi kabul et')}</b><small>${tr('+1 Flux Core · +15 reputation', '+1 Flux Core · +15 itibar')}</small></div></button>`)
    }
    const reward = Economy.getPendingFluxCore(s)
    return wrap(`<div class="choice-title">✦ ${tr('City Reboot', 'Şehri Yeniden Başlat')}</div><p class="choice-sub">${tr('Reset levels and cash. Keep Flux Core, research and your restored stars.', 'Seviyeler ve para sıfırlanır. Flux Core, araştırmalar ve restore yıldızları kalır.')}</p>
      <div class="sh-next"><span>${tr('You gain', 'Kazanacağın')}</span><b>+${reward} ✦ · +${reward * 15}% ${tr('income', 'gelir')}</b></div>
      <button class="btn-main amber" data-act="confirm-reboot" ${reward <= 0 ? 'disabled' : ''}>${tr('REBOOT CITY', 'ŞEHRİ SIFIRLA')}</button>
      <button class="btn-sub" data-act="close-sheet">${tr('Not now', 'Şimdi değil')}</button>`)
  }

  private vTutorial() {
    const step = this.tutStep ?? 0
    const dots = [0, 1, 2, 3].map(i => `<i class="${i === step ? 'on' : ''}"></i>`).join('')
    const isTop = step === 2 || (step === 1 && !this.sheet)
    const msg =
      step === 0
        ? tr('Welcome to Afterlight! The city went dark — let us bring the lights back, one block at a time.', "Afterlight'a hoş geldin! Şehir karardı — ışıkları blok blok birlikte geri getirelim.")
        : step === 1
          ? tr('Tap the Neon Lemon Cart on the street to produce cash and open its controls.', 'Gelir üretmek ve kontrollerini açmak için sokaktaki Neon Limon Standı’na dokun.')
          : step === 2
            ? tr('Tap UPGRADE below to grow your stand, brighten the street, and boost income.', 'Standı büyütmek, sokağı aydınlatmak ve gelirini artırmak için alttaki YÜKSELT butonuna dokun.')
            : tr('Nice! Hire managers in BUSINESS to earn offline, and restore districts in DISTRICTS to awaken the whole city.', 'Harika! Çevrimdışı gelir için İŞLETME’den yönetici işe al, BÖLGELER’den tüm şehri uyandır.')
    const action =
      step === 0
        ? `<button class="tut-go" data-act="tut-next">${tr("LET'S GO", 'BAŞLAYALIM')}</button>`
        : step === 1
          ? `<span class="tut-hint">👆 ${tr('Tap the building', 'Binaya dokun')}</span>`
          : step === 2
            ? `<span class="tut-hint">👇 ${tr('Tap UPGRADE', "YÜKSELT'e dokun")}</span>`
            : `<button class="tut-go" data-act="tut-finish">${tr('CLAIM +$50', '+$50 AL')}</button>`
    return `${step === 1 ? '<div class="tut-pin"></div>' : ''}<div class="tut ${isTop ? 'pos-top' : 'pos-bot'}" id="tutorial">
      <div class="tut-hd"><span class="tut-av">MV</span><div class="tut-who"><b>Mina Vale</b><small>${tr('City Guide', 'Şehir Rehberi')} · ${step + 1}/4</small></div><button class="tut-skip" data-act="tut-skip">${tr('Skip', 'Geç')}</button></div>
      <p class="tut-msg">${msg}</p>
      <div class="tut-ft"><div class="tut-dots">${dots}</div>${action}</div>
    </div>`
  }

  private vCine() {
    const c = this.cine!, d = districts[c.d]
    return `<div class="cine-top"><div class="kick">${tr('DISTRICT RESTORED', 'BÖLGE RESTORE EDİLDİ')}</div><h2>${tr(d.name[0], d.name[1])}</h2><div class="stars">★★★</div>
      <div class="rw">+${c.reward} ✦ Flux · +40 ${tr('Reputation', 'İtibar')} · ${tr(d.bonusDesc[0], d.bonusDesc[1])}</div></div>
      <div class="cine-bottom"><button class="btn-main amber" data-act="cine-done">${tr('CONTINUE', 'DEVAM')}</button></div>`
  }

  private vOffline(rep: OfflineBreakdown) {
    const cat: Record<string, [string, string, string]> = { street: ['🍋', 'Street', 'Sokak'], energy: ['⚡', 'Energy', 'Enerji'], tech: ['📡', 'Tech', 'Teknoloji'], transit: ['🚀', 'Transit', 'Ulaşım'], landmark: ['🗼', 'Landmark', 'Simge'] }
    const bars = Array.from({ length: 11 }, (_, i) => { const h = 30 + ((i * 37) % 60), w = 9; return `<i style="left:${i * 9.4}%;width:${w}%;height:${h}%">${Array.from({ length: 6 }, (_, k) => `<b style="left:${15 + (k % 2) * 45}%;top:${10 + Math.floor(k / 2) * 24}%;--d:${(1.2 + ((i * 7 + k * 3) % 20) * 0.1).toFixed(1)}s"></b>`).join('')}</i>` }).join('')
    return `<div class="cine" id="offline"><div class="off-sky"></div><div class="off-orb"></div><div class="off-city">${bars}</div>
      <div class="off-body">
        <div class="kick">${tr('WELCOME BACK', 'TEKRAR HOŞ GELDİN')}</div>
        ${rep.tampered ? `<h2>${tr('Clock changed', 'Saat değişti')}</h2><p class="off-meta">${tr('Offline income was safely paused.', 'Offline gelir güvenle durduruldu.')}</p><button class="btn-main" data-act="collect-offline">${tr('CONTINUE', 'DEVAM')}</button>` : `
        <h2>${tr('The city kept glowing', 'Şehir parlamaya devam etti')}</h2>
        <div class="off-total" id="off-total">+$0</div>
        <div class="off-meta">${fmtDuration(rep.cappedSec)} ${tr('away', 'uzakta')} · 👥 +${rep.citizensReturned} ${tr('citizens returned', 'vatandaş döndü')} · ×${rep.bonusMult.toFixed(2)}</div>
        <div class="cats">${Object.entries(rep.categories).sort((a, b) => b[1] - a[1]).slice(0, 3).map(([k, v]) => `<div><i>${cat[k]?.[0] || '✦'}</i><b>${fmtCash(v)}</b><small>${tr(cat[k]?.[1] || k, cat[k]?.[2] || k)}</small></div>`).join('')}</div>
        <button class="btn-main" data-act="collect-offline">💎 ${tr('COLLECT REWARDS', 'ÖDÜLLERİ TOPLA')}</button>`}
      </div></div>`
  }

  private vBusinesses() {
    const s = SaveManager.get(), list = businesses.filter(b => b.district === s.activeDistrict), d = districts[s.activeDistrict]
    const hasBulk = (s.upgrades.qol_bulk || 0) > 0
    return `<section class="page"><div class="page-head"><h2>${tr('Businesses', 'İşletmeler')}</h2>${hasBulk ? `<button class="pill cyan" data-act="cycle-buy">${this.buyMode === 'MAX' ? 'MAX' : '×' + this.buyMode}</button>` : ''}<button class="pill amber" data-act="collect-all">💎 ${tr('COLLECT', 'TOPLA')}</button></div>
      <div class="page-sub">${tr(d.name[0], d.name[1])}</div>
      <div class="scroll">${list.map(b => {
        const st = s.businesses[b.id], lvl = st?.level || 0, mgr = managers.find(m => m.businessId === b.id)!, mLvl = s.managers[mgr.id] || 0
        const info = Economy.getBusinessStats(b, s)
        const cnt = lvl > 0 ? Economy.getEffectiveModeCount(b, lvl, this.buyMode, s.cash) : 1
        const cost = lvl > 0 ? Economy.getBusinessCost(b, lvl, cnt) : b.baseCost
        return `<article class="biz ${lvl ? '' : 'locked'}" style="--acc:${b.accent}">
          <button class="art" data-act="open-biz" data-id="${b.id}"><svg class="prog" viewBox="0 0 68 68"><circle cx="34" cy="34" r="30" fill="none" stroke="rgba(255,255,255,.07)" stroke-width="4"/><circle data-prog="${b.id}" cx="34" cy="34" r="30" fill="none" stroke="${b.accent}" stroke-width="4" stroke-linecap="round" stroke-dasharray="188" stroke-dashoffset="${188 * (1 - (st?.progress || 0))}"/></svg>${art(b, lvl).replace('class="ico"', 'class="ico"')}</button>
          <button class="mid" data-act="open-biz" data-id="${b.id}"><b>${tr(b.name[0], b.name[1])}</b>
            ${lvl ? `<div class="l2">${fmtCash(info.automated ? info.perSec : info.payout / info.cycleSec)}/${tr('sec', 'sn')}</div><div class="l3">Lv.${lvl}${mLvl ? ` · <span class="mini-pt" style="background:${mgr.hue}">${mgr.name.slice(0, 1)}</span>${mgr.name.split(' ')[0]}` : ` · ${tr('manual', 'manuel')}`}</div>` : `<div class="l3" style="margin-top:6px">${tr('Tap to preview', 'Önizlemek için dokun')} · ${b.cycleSec}s</div>`}</button>
          <button class="btn" data-act="${lvl ? 'buy-biz' : 'unlock-biz'}" data-id="${b.id}" ${lvl && s.cash < cost ? 'disabled' : ''}><span>${lvl ? (cnt > 1 ? '×' + cnt : tr('UPGRADE', 'YÜKSELT')) : tr('BUILD', 'İNŞA')}</span><small>${fmtCash(cost)}</small></button></article>`
      }).join('')}</div>${this.tabbar('businesses')}</section>`
  }

  private vDistricts() {
    const s = SaveManager.get(), cur = districts[s.activeDistrict] || districts[0], dp = Economy.getDistrictProgress(cur.index, s)
    const restCost = Economy.getRestoreStepCost(cur.index, s), ownedDecs = s.decorations[cur.index] || []
    return `<section class="page"><div class="page-head"><h2>${tr('Districts', 'Bölgeler')}</h2><span class="pill amber">★ ${s.reputation}</span></div>
      <div class="scroll">
        <div class="card hero"><div class="info"><h4>${tr(cur.name[0], cur.name[1])} · ${dp.pct}%</h4><p>${tr('Light the district up to grow wealth, restoration and reputation together.', 'Bölgeyi aydınlat; servet, restorasyon ve itibar birlikte büyür.')}</p></div>
          <button class="act solid" data-act="restore-step" data-id="${cur.index}" ${s.cash < restCost || dp.pct >= 100 ? 'disabled' : ''}>${dp.pct >= 100 ? '★ MAX' : tr('LIGHT UP', 'AYDINLAT') + '<br>' + fmtCash(restCost)}</button></div>
        <div class="sec-title">${tr('CITY DECORATIONS', 'ŞEHİR DEKORASYONLARI')}</div>
        ${decorations.map(dec => { const ins = ownedDecs.includes(dec.id); return `<div class="card"><span class="pt" style="background:${dec.color}22;color:${dec.color}">✦</span><div class="info"><h4>${tr(dec.name[0], dec.name[1])}</h4><p>+${dec.repGain} ${tr('reputation', 'itibar')}</p></div><button class="act ${ins ? '' : 'amber'}" data-act="buy-dec" data-id="${dec.id}" ${ins || s.cash < dec.costCash ? 'disabled' : ''}>${ins ? tr('BUILT', 'KURULU') : fmtCash(dec.costCash)}</button></div>` }).join('')}
        <div class="sec-title">${tr('ALL DISTRICTS', 'TÜM BÖLGELER')}</div>
        ${districts.map(d => { const un = s.unlockedDistricts.includes(d.index), p = Economy.getDistrictProgress(d.index, s); return `<div class="card"><span class="pt" style="background:${d.palette.sky};color:${d.palette.accent}">${d.index + 1}</span><div class="info"><h4>${tr(d.name[0], d.name[1])} ${'★'.repeat(p.stars)}</h4><p>${p.pct}% · ${tr(d.bonusDesc[0], d.bonusDesc[1])}</p></div>${un ? `<button class="act" data-act="select-dist" data-id="${d.index}">${s.activeDistrict === d.index ? tr('HERE', 'BURADA') : tr('VISIT', 'GİT')}</button>` : `<button class="act amber" data-act="unlock-dist" data-id="${d.index}" ${s.cash < d.unlockCost ? 'disabled' : ''}>${fmtCash(d.unlockCost)}</button>`}</div>` }).join('')}
        <div class="sec-title">${tr('CITY GOALS', 'ŞEHİR HEDEFLERİ')}</div>
        ${cityGoals.map(g => { const cl = s.questsClaimed.includes(g.id), rd = !cl && Economy.isGoalReady(g.id, s); return `<div class="card"><div class="info"><h4>${tr(g.name[0], g.name[1])}</h4><p>${tr(g.hint[0], g.hint[1])} · +${g.rewardFlux}✦</p></div><button class="act ${rd ? 'solid' : ''}" data-act="claim-goal" data-id="${g.id}" ${!rd ? 'disabled' : ''}>${cl ? '✓' : rd ? tr('CLAIM', 'AL') : '…'}</button></div>` }).join('')}
      </div>${this.tabbar('districts')}</section>`
  }

  private vLab() {
    const s = SaveManager.get()
    let body = ''
    if (this.labTab === 'upgrades') {
      body = `<div class="tabs" style="margin:0">${(['business', 'research', 'qol'] as const).map(c => `<button class="${this.upgCat === c ? 'on' : ''}" data-ucat="${c}">${c === 'business' ? tr('Business', 'İşletme') : c === 'research' ? tr('Research', 'Araştırma') : tr('Comfort', 'Kolaylık')}</button>`).join('')}</div>` +
        upgrades.filter(u => u.category === this.upgCat).map(u => { const lvl = s.upgrades[u.id] || 0, cost = Economy.getUpgradeCost(u.id), mx = lvl >= u.maxLevel, ok = u.currency === 'cash' ? s.cash >= cost : s.fluxCore >= cost
          return `<div class="card"><div class="info"><h4>${tr(u.name[0], u.name[1])} <span style="color:var(--cyan)">${lvl}/${u.maxLevel}</span></h4><p>${tr(u.desc[0], u.desc[1])}</p></div><button class="act ${ok && !mx ? 'solid' : ''}" data-act="buy-upg" data-id="${u.id}" ${mx || !ok ? 'disabled' : ''}>${mx ? 'MAX' : u.currency === 'cash' ? fmtCash(cost) : '✦ ' + cost}</button></div>` }).join('')
    } else if (this.labTab === 'managers') {
      body = managers.filter(m => businesses.find(b => b.id === m.businessId)?.district === s.activeDistrict).map((m: ManagerDef) => {
        const lvl = s.managers[m.id] || 0, cost = lvl === 0 ? m.hireCost : Math.round(m.hireCost * Math.pow(2.6, lvl)), tal = s.managerTalents[m.id]
        return `<div class="card" style="flex-direction:column;align-items:stretch"><div style="display:flex;gap:14px;align-items:center"><span class="pt" style="background:${m.hue}2a;color:${m.hue}">${m.name.slice(0, 2).toUpperCase()}</span>
          <div class="info"><h4>${m.name} <span style="color:${m.hue};font-size:12px">${m.rarity}</span></h4><p>${tr(m.personality[0], m.personality[1])}<br><i>“${tr(m.story[0], m.story[1])}”</i></p></div>
          <button class="act amber" data-act="hire-mgr" data-id="${m.id}" ${s.cash < cost ? 'disabled' : ''}>${lvl ? tr('TRAIN', 'EĞİT') : tr('HIRE', 'İŞE AL')}<br>${fmtCash(cost)}</button></div>
          ${lvl ? `<div class="tal">${talentOptions.map(t => `<button class="${tal === t.id ? 'on' : ''}" data-act="set-talent" data-id="${m.id}:${t.id}">${tr(t.label[0], t.label[1])}</button>`).join('')}</div>` : ''}</div>`
      }).join('')
    } else {
      body = cosmetics.map(c => { const own = s.cosmeticsOwned.includes(c.id), eq = s.equippedCosmetics[c.kind] === c.id
        return `<div class="card"><span class="pt" style="background:${c.color}25;color:${c.color}">✦</span><div class="info"><h4>${tr(c.name[0], c.name[1])}</h4><p>${tr(c.unlockHint[0], c.unlockHint[1])}</p></div><button class="act ${eq ? 'amber' : ''}" data-act="cosmetic" data-id="${c.id}" ${!own && (!c.fluxCost || s.fluxCore < c.fluxCost) ? 'disabled' : ''}>${eq ? '✓' : own ? tr('EQUIP', 'KULLAN') : '✦ ' + c.fluxCost}</button></div>` }).join('')
    }
    return `<section class="page"><div class="page-head"><h2>${tr('City Lab', 'Şehir Lab')}</h2><button class="pill amber" data-act="open-reboot">✦ ${s.fluxCore} · Reboot</button></div>
      <div class="tabs">${(['upgrades', 'managers', 'collection'] as const).map(t => `<button class="${this.labTab === t ? 'on' : ''}" data-ltab="${t}">${t === 'upgrades' ? tr('Upgrades', 'Yükseltme') : t === 'managers' ? tr('Managers', 'Yönetici') : tr('Collection', 'Koleksiyon')}</button>`).join('')}</div>
      <div class="scroll">${body}</div>${this.tabbar('lab')}</section>`
  }

  private vSettings() {
    const s = SaveManager.get()
    const sl = (k: string, l: string, v: number) => `<div class="sl"><span>${l}: ${v}%</span><input type="range" min="0" max="100" value="${v}" data-vol="${k}"></div>`
    const tg = (k: string, l: string, on: boolean) => `<button class="row" data-toggle="${k}"><span>${l}</span><i class="switch ${on ? 'on' : ''}"></i></button>`
    return `<section class="page"><div class="page-head"><button class="round" data-tab="city" style="background:rgba(255,255,255,.07)">‹</button><h2>${tr('Settings', 'Ayarlar')}</h2></div>
      <div class="scroll" style="padding-bottom:40px">
        <div class="opt">${sl('master', tr('Master', 'Ana ses'), s.master)}${sl('musicLevel', tr('Music', 'Müzik'), s.musicLevel)}${sl('effectsLevel', 'SFX', s.effectsLevel)}${tg('music', tr('Music', 'Müzik'), s.music)}${tg('sfx', tr('Sound effects', 'Ses efektleri'), s.sfx)}</div>
        <div class="opt">${tg('vibration', tr('Vibration', 'Titreşim'), s.vibration)}${tg('skipIntro', tr('Skip FeWare intro', 'FeWare açılışını atla'), s.skipIntro)}
          <button class="row" data-act="replay-tut"><span>${tr('Tutorial guide', 'Başlangıç rehberi')}</span><span style="color:var(--cyan);font-size:13px;font-weight:900">${tr('REPLAY', 'TEKRARLA')}</span></button>
          <div class="row"><span>${tr('Quality', 'Kalite')}</span><div class="seg">${(['low', 'medium', 'high'] as const).map(q => `<button class="${s.quality === q ? 'on' : ''}" data-qual="${q}">${q.toUpperCase()}</button>`).join('')}</div></div>
          <div class="row"><span>${tr('Language', 'Dil')}</span><div class="seg"><button class="${s.language === 'en' ? 'on' : ''}" data-lang="en">EN</button><button class="${s.language === 'tr' ? 'on' : ''}" data-lang="tr">TR</button></div></div></div>
        <div class="opt" style="padding-bottom:6px"><div style="display:flex;gap:8px;padding-top:12px"><button class="act" style="flex:1" data-act="export-save">${tr('Export save', 'Dışa aktar')}</button><button class="act amber" style="flex:1" data-act="import-save">${tr('Import save', 'İçe aktar')}</button></div>
          <textarea class="save-io" id="save-io" placeholder="${tr('Paste save JSON here…', 'Kayıt JSON metnini yapıştır…')}">${this.exportText}</textarea></div>
        <button class="btn-sub" style="color:var(--rose)" data-act="reset-step">${this.resetConfirm ? tr('Tap again to erase everything', 'Her şeyi silmek için tekrar dokun') : tr('Reset progress', 'İlerlemeyi sıfırla')}</button>
      </div></section>`
  }

  /* ---------- events ---------- */
  private bind() {
    const $$ = <T extends HTMLElement>(sel: string, fn: (el: T) => void) => this.root.querySelectorAll<T>(sel).forEach(fn)
    $$('[data-tab]', el => el.onclick = () => { AudioManager.play('panel'); buzz(); this.tab = el.dataset.tab as Tab; this.sheet = null; this.scene.setFocus(null); this.scrollTop = 0; this.resetConfirm = 0; this.render() })
    $$('[data-ltab]', el => el.onclick = () => { AudioManager.play('click'); this.labTab = el.dataset.ltab as typeof this.labTab; this.render() })
    $$('[data-ucat]', el => el.onclick = () => { AudioManager.play('click'); this.upgCat = el.dataset.ucat as UpgradeCategory; this.render() })
    $$<HTMLInputElement>('[data-vol]', i => i.oninput = () => { const k = i.dataset.vol as 'master' | 'musicLevel' | 'effectsLevel'; SaveManager.update(s => { s[k] = i.valueAsNumber }); AudioManager.mix(); const sp = i.previousElementSibling!; sp.textContent = sp.textContent!.split(':')[0] + ': ' + i.valueAsNumber + '%' })
    $$('[data-toggle]', el => el.onclick = () => { const k = el.dataset.toggle as 'music' | 'sfx' | 'vibration' | 'skipIntro'; SaveManager.update(s => { s[k] = !s[k] }); AudioManager.mix(); AudioManager.play('click'); this.render() })
    $$('[data-qual]', el => el.onclick = () => { SaveManager.update(s => { s.quality = el.dataset.qual as 'low' | 'medium' | 'high' }); AudioManager.play('click'); this.render() })
    $$('[data-lang]', el => el.onclick = () => { SaveManager.update(s => { s.language = el.dataset.lang as 'en' | 'tr' }); AudioManager.play('click'); this.render() })

    // swipe-down to dismiss the bottom sheet
    const sheet = this.root.querySelector<HTMLElement>('#sheet')
    if (sheet) {
      let y0 = 0, dy = 0, drag = false
      sheet.onpointerdown = e => { if ((e.target as HTMLElement).closest('[data-grab]') || sheet.scrollTop <= 0) { drag = true; y0 = e.clientY; dy = 0 } }
      sheet.onpointermove = e => { if (!drag) return; dy = Math.max(0, e.clientY - y0); if (dy > 6) sheet.style.transform = `translateY(${dy}px)` }
      sheet.onpointerup = sheet.onpointercancel = () => { if (!drag) return; drag = false; if (dy > 90) this.closeSheet(); else sheet.style.transform = '' }
    }

    $$('[data-act]', el => el.onclick = () => {
      const act = el.dataset.act!, id = el.dataset.id!, s = SaveManager.get()
      this.scrollTop = this.root.querySelector<HTMLElement>('.scroll')?.scrollTop || 0
      let keep = true
      switch (act) {
        case 'close-sheet': this.closeSheet(); return
        case 'dock-go': {
          const nt = this.nextTarget(s); if (!nt) break
          if (s.cash >= nt.cost) { nt.lvl > 0 ? this.doUpgrade(id) : this.doUnlock(id) } else { AudioManager.play('panel'); this.openSheet({ type: 'biz', id }); return }
          break
        }
        case 'open-biz': { AudioManager.play('panel'); this.tab = 'city'; this.openSheet({ type: 'biz', id }); return }
        case 'sheet-upgrade': case 'buy-biz': { const b = businesses.find(x => x.id === id)!; const n = act === 'buy-biz' ? Economy.getEffectiveModeCount(b, s.businesses[id].level, this.buyMode, s.cash) : 1; this.doUpgrade(id, n); break }
        case 'sheet-build': case 'unlock-biz': this.doUnlock(id); break
        case 'sheet-produce': this.doProduce(id); break
        case 'hire-mgr': this.doHire(id); break
        case 'collect-all': { const t = Economy.collectAll(); if (t > 0) { AudioManager.play('coin'); this.scene.emitSparks(0.5, 0.5, 0x4dffab, 18); this.toast('+' + fmtCash(t)) } break }
        case 'cycle-buy': { const o: BuyMode[] = [1, 10, 25, 'MAX']; this.buyMode = o[(o.indexOf(this.buyMode) + 1) % 4]; AudioManager.play('click'); break }
        case 'focus-event': {
          const ev = Economy.currentEvent as ActiveCityEvent | null; if (!ev) break
          if (ev.businessId) this.scene.focusBuilding(ev.businessId)
          else if (ev.kind === 'convoy') this.scene.focusWorldX(((ev.worldX + (Date.now() - ev.startAt) * 0.06) % (Economy.worldWidth + 200)) - 100)
          else this.scene.focusWorldX(ev.worldX)
          AudioManager.play('click'); return
        }
        case 'convoy-pick': { Economy.boostedBizId = id; Economy.boostedUntil = Date.now() + 45000; SaveManager.update(d => { d.reputation += 10 }); AudioManager.play('unlock'); this.scene.triggerBuildingBounce(id); this.resolveEvent(tr('Convoy rush: ×2.5 for 45s', 'Konvoy yoğunluğu: 45sn ×2.5')); return }
        case 'lamp-quick': { SaveManager.update(d => { d.reputation += 10 }); AudioManager.play('click'); this.resolveEvent(tr('Lamp patched · +10 rep', 'Lamba yamalandı · +10 itibar')); return }
        case 'lamp-full': { const c = Math.round(Economy.getRestoreStepCost(s.activeDistrict, s) * 0.5); if (s.cash >= c) { SaveManager.update(d => { d.cash -= c; d.restorationInvested[d.activeDistrict] = (d.restorationInvested[d.activeDistrict] || 0) + 1; d.reputation += 20 }); AudioManager.play('restore'); this.scene.triggerRestoreWave(); this.resolveEvent(tr('Lamp restored · +1 restore step', 'Lamba onarıldı · +1 restore adımı')) } return }
        case 'inv-safe': { const a = Math.max(20, s.cash * 0.1); if (s.cash >= a) { SaveManager.update(d => { d.cash += a * 0.3; d.totalEarned += a * 0.3; d.runEarned += a * 0.3 }); AudioManager.play('coin'); this.resolveEvent(`${tr('Deal closed', 'Anlaşma tamam')} · +${fmtCash(a * 0.3)}`) } return }
        case 'inv-risk': { const r = Math.max(50, s.cash * 0.25); if (s.cash >= r) { const win = Math.random() < 0.6; SaveManager.update(d => { d.cash += win ? r * 1.6 : -r; if (win) { d.totalEarned += r * 1.6; d.runEarned += r * 1.6 } }); AudioManager.play(win ? 'restore' : 'click'); this.resolveEvent(win ? `${tr('Jackpot!', 'Jackpot!')} +${fmtCash(r * 1.6)}` : `${tr('The bet failed', 'Bahis tutmadı')} −${fmtCash(r)}`) } return }
        case 'vis-train': { const hired = Object.keys(s.managers).filter(k => s.managers[k] > 0); if (hired.length) { const k = hired[Math.floor(Math.random() * hired.length)]; SaveManager.update(d => { d.managers[k]++ }); AudioManager.play('hire'); const m = managers.find(x => x.id === k)!; this.resolveEvent(`${m.name} ${tr('leveled up', 'seviye atladı')}`) } return }
        case 'vis-gift': { SaveManager.update(d => { d.fluxCore += 1; d.reputation += 15 }); AudioManager.play('unlock'); this.resolveEvent(tr('+1 Flux Core', '+1 Flux Core')); return }
        case 'set-talent': { const [m, t] = id.split(':'); SaveManager.update(d => { d.managerTalents[m] = t as ManagerTalent }); AudioManager.play('click'); break }
        case 'restore-step': { const idx = Number(id), c = Economy.getRestoreStepCost(idx, s); if (s.cash >= c) { SaveManager.update(d => { d.cash -= c; d.restorationInvested[idx] = (d.restorationInvested[idx] || 0) + 1; d.reputation += 15 }); AudioManager.play('restore'); buzz(20); this.scene.triggerRestoreWave(); this.toast(tr('Lights restored · +15 rep', 'Işıklar açıldı · +15 itibar')) } break }
        case 'buy-dec': { const dec = decorations.find(x => x.id === id)!; const cur = s.decorations[s.activeDistrict] || []; if (!cur.includes(id) && s.cash >= dec.costCash) { SaveManager.update(d => { d.cash -= dec.costCash; d.decorations[d.activeDistrict] = [...(d.decorations[d.activeDistrict] || []), id]; d.reputation += dec.repGain }); AudioManager.play('unlock'); this.scene.triggerRestoreWave() } break }
        case 'select-dist': SaveManager.update(d => { d.activeDistrict = Number(id) }); AudioManager.play('panel'); this.tab = 'city'; break
        case 'unlock-dist': { const dist = districts[Number(id)]; if (s.cash >= dist.unlockCost) { const fb = businesses.find(b => b.district === dist.index)!; SaveManager.update(d => { d.cash -= dist.unlockCost; if (!d.unlockedDistricts.includes(dist.index)) d.unlockedDistricts.push(dist.index); d.activeDistrict = dist.index; d.businesses[fb.id] = { level: 1, progress: 0, running: false, banked: 0 }; d.reputation += 40 }); AudioManager.play('restore'); this.tab = 'city' } break }
        case 'buy-upg': { const u = upgrades.find(x => x.id === id)!, c = Economy.getUpgradeCost(id), cur = s.upgrades[id] || 0; if (cur < u.maxLevel && (u.currency === 'cash' ? s.cash >= c : s.fluxCore >= c)) { SaveManager.update(d => { if (u.currency === 'cash') d.cash -= c; else d.fluxCore -= c; d.upgrades[id] = cur + 1 }); AudioManager.play('upgrade') } break }
        case 'golden': { const now = Date.now(); if (now >= s.goldenHourCooldownUntil) { SaveManager.update(d => { d.goldenHourUntil = now + 90000; d.goldenHourCooldownUntil = now + 300000 }); AudioManager.play('unlock'); this.scene.triggerRestoreWave(); this.toast(tr('Golden Hour!', 'Altın Saat!')) } break }
        case 'open-reboot': AudioManager.play('panel'); this.tab = 'city'; this.openSheet({ type: 'reboot' }); return
        case 'confirm-reboot': { const g = Economy.rebootCity(); if (g > 0) { AudioManager.play('reboot'); this.toast(`+${g} ✦ Flux Core`) } this.sheet = null; this.scene.setFocus(null); break }
        case 'claim-goal': { const g = cityGoals.find(x => x.id === id)!; if (!s.questsClaimed.includes(id) && Economy.isGoalReady(g.id, s)) { SaveManager.update(d => { d.questsClaimed.push(id); d.fluxCore += g.rewardFlux; d.reputation += g.rewardRep }); AudioManager.play('restore'); this.toast(`+${g.rewardFlux}✦ · +${g.rewardRep} rep`) } break }
        case 'cosmetic': { const c = cosmetics.find(x => x.id === id)!, own = s.cosmeticsOwned.includes(id); if (!own && c.fluxCost && s.fluxCore >= c.fluxCost) { SaveManager.update(d => { d.fluxCore -= c.fluxCost!; d.cosmeticsOwned.push(id); d.equippedCosmetics[c.kind] = id }); AudioManager.play('unlock') } else if (own) { SaveManager.update(d => { d.equippedCosmetics[c.kind] = id }); AudioManager.play('click') } break }
        case 'export-save': this.exportText = SaveManager.exportSave(); AudioManager.play('click'); this.toast(tr('Save exported below', 'Kayıt aşağıda')); break
        case 'import-save': { const box = this.root.querySelector<HTMLTextAreaElement>('#save-io'); if (box && SaveManager.importSave(box.value.trim())) { AudioManager.play('restore'); this.toast(tr('Save imported', 'Kayıt yüklendi')) } else this.toast(tr('Invalid save', 'Geçersiz kayıt')); break }
        case 'reset-step': if (!this.resetConfirm) { this.resetConfirm = 1; AudioManager.play('click') } else { SaveManager.resetAll(); this.resetConfirm = 0; AudioManager.play('reboot'); this.toast(tr('Progress reset', 'Sıfırlandı')) } break
        case 'cine-done': this.cine = null; AudioManager.play('click'); break
        case 'tut-next': this.tutStep = 1; this.scene.focusBuilding('lemon'); AudioManager.play('click'); buzz(); break
        case 'tut-skip': SaveManager.update(d => { d.tutorialDone = true }); this.tutStep = null; AudioManager.play('click'); break
        case 'tut-finish': {
          SaveManager.update(d => { d.tutorialDone = true; d.cash += 50; d.totalEarned += 50; d.runEarned += 50 })
          this.tutStep = null; AudioManager.play('restore'); buzz(20)
          this.scene.triggerRestoreWave(); this.scene.emitSparks(0.5, 0.45, 0xffd85c, 26)
          this.toast(tr('Welcome bonus +$50!', 'Hoş geldin bonusu +$50!'))
          break
        }
        case 'replay-tut': {
          SaveManager.update(d => { d.tutorialDone = false; d.activeDistrict = 0 })
          this.tutStep = 0; this.tab = 'city'; this.sheet = null; this.scene.setFocus(null); this.scene.focusBuilding('lemon')
          AudioManager.play('panel'); break
        }
        case 'collect-offline': {
          if (this.offline && !this.offline.tampered) {
            const e = this.offline.totalEarned, sec = this.offline.cappedSec
            SaveManager.update(d => { d.cash += e; d.totalEarned += e; d.runEarned += e; d.offlineSecondsTotal += sec })
            AudioManager.play('offline'); buzz(30)
            for (const b of businesses.filter(x => x.district === s.activeDistrict && (s.businesses[x.id]?.level || 0) > 0)) this.scene.emitStreamFromBuilding(b.id, 0xffd85c, 6)
            this.scene.triggerRestoreWave(); this.scene.emitSparks(0.5, 0.45, 0xffd85c, 30)
          }
          this.offline = null; this.tab = 'city'; break
        }
        default: keep = false
      }
      if (keep) this.render()
    })
  }
}

function hexNum(h: string) { return parseInt(h.replace('#', ''), 16) }
