import { businesses, type BusinessDef } from '../data/businesses'
import { cosmetics, quests } from '../data/collections'
import { districts } from '../data/districts'
import { managers, type ManagerDef } from '../data/managers'
import { upgrades, type UpgradeCategory } from '../data/upgrades'
import type { CityScene } from '../scenes/CityScene'
import { AudioManager, type MusicKey } from '../systems/AudioManager'
import { Economy, fmtCash, fmtDuration, type BuyMode, type OfflineBreakdown } from '../systems/Economy'
import { buzz, SaveManager, tr } from '../systems/SaveManager'

type Screen = 'menu' | 'game' | 'map' | 'managers' | 'upgrades' | 'collection' | 'quests' | 'settings'

function bldgSvg(b: BusinessDef, level: number): string {
  const tier = level >= 100 ? 3 : level >= 25 ? 2 : level >= 5 ? 1 : 0
  const col = level > 0 ? b.accent : '#4a5478'
  const height = 16 + tier * 5
  const y = 36 - height
  return `<svg viewBox="0 0 40 40" width="34" height="34">
    <rect x="7" y="${y}" width="26" height="${height}" rx="3" fill="#101836" stroke="${col}" stroke-width="1.8"/>
    <rect x="11" y="${y + 4}" width="6" height="4" rx="1" fill="${col}" opacity="${level > 0 ? 0.85 : 0.25}"/>
    <rect x="23" y="${y + 4}" width="6" height="4" rx="1" fill="${col}" opacity="${level > 0 ? 0.85 : 0.25}"/>
    ${tier >= 1 ? `<rect x="11" y="${y + 11}" width="18" height="3" rx="1" fill="${col}" opacity="0.55"/>` : ''}
    ${tier >= 2 ? `<line x1="20" y1="${y}" x2="20" y2="${Math.max(2, y - 7)}" stroke="${col}" stroke-width="1.8"/><circle cx="20" cy="${Math.max(2, y - 7)}" r="2" fill="${col}"/>` : ''}
  </svg>`
}

export class AppUI {
  private root: HTMLElement
  private scene: CityScene
  private screen: Screen = 'menu'
  private buyMode: BuyMode = 1
  private upgTab: UpgradeCategory = 'business'
  private moreTab: 'quests' | 'events' | 'collection' = 'quests'
  private offlineModal: OfflineBreakdown | null = null
  private rebootModal = false
  private resetConfirm = 0
  private exportBoxText = ''
  private scrollTop = 0

  constructor(scene: CityScene) {
    this.root = document.getElementById('ui')!
    this.scene = scene
    this.offlineModal = Economy.computeOfflineReport()
    this.render()
  }

  private toast(msg: string) {
    this.root.querySelector('.toast')?.remove()
    const el = document.createElement('div')
    el.className = 'toast'
    el.textContent = msg
    this.root.appendChild(el)
    window.setTimeout(() => el.remove(), 2200)
  }

  private syncMusic() {
    if (this.screen === 'menu') AudioManager.setMusic('menu')
    else {
      const idx = Math.min(5, Math.max(0, SaveManager.get().activeDistrict))
      AudioManager.setMusic(('dist' + idx) as MusicKey)
    }
  }

  tickVisuals(dtSec: number) {
    const { collected } = Economy.tick(dtSec)
    if (collected > 0 && this.screen === 'game' && Math.random() < 0.25) {
      this.scene.emitSparks(0.5, 0.28, 0x4dffab, 3)
    }
    if (this.screen !== 'game') return

    const s = SaveManager.get()
    const cashEl = this.root.querySelector<HTMLElement>('#hud-cash')
    const rateEl = this.root.querySelector<HTMLElement>('#hud-rate')
    const restoreEl = this.root.querySelector<HTMLElement>('#hud-restore')
    const restoreBar = this.root.querySelector<HTMLElement>('#hud-restore-bar')
    if (cashEl) cashEl.textContent = fmtCash(s.cash)
    if (rateEl) rateEl.textContent = `${fmtCash(Economy.getTotalPerSec(s))}/${tr('sec', 'sn')}`

    const dp = Economy.getDistrictProgress(s.activeDistrict, s)
    if (restoreEl) restoreEl.textContent = `${dp.pct}%`
    if (restoreBar) restoreBar.style.width = dp.pct + '%'

    for (const b of businesses) {
      if (b.district !== s.activeDistrict) continue
      const card = this.root.querySelector<HTMLElement>(`[data-biz-card="${b.id}"]`)
      if (!card) continue
      const st = s.businesses[b.id]
      if (!st || st.level <= 0) continue
      const fill = card.querySelector<HTMLElement>('.biz-prog i')
      const txt = card.querySelector<HTMLElement>('.biz-prog span')
      const info = Economy.getBusinessStats(b, s)
      if (fill) fill.style.width = Math.min(100, st.progress * 100) + '%'
      if (txt) {
        txt.textContent = st.banked > 0
          ? `${tr('COLLECT', 'TOPLA')} ${fmtCash(st.banked)}`
          : `${fmtCash(info.payout)} · ${info.cycleSec.toFixed(1)}s`
      }
      const buyBtn = card.querySelector<HTMLButtonElement>('[data-act="buy-biz"]')
      if (buyBtn) {
        const cnt = Economy.getEffectiveModeCount(b, st.level, this.buyMode, s.cash)
        const cost = Economy.getBusinessCost(b, st.level, cnt)
        buyBtn.disabled = s.cash < cost
      }
    }
  }

  render() {
    const s = SaveManager.get()
    document.documentElement.lang = s.language
    this.scene.setMenuMode(this.screen === 'menu')
    this.syncMusic()

    const prevScroll = this.root.querySelector<HTMLElement>('.scroll-cards')?.scrollTop || this.scrollTop

    let html = ''
    if (this.screen === 'menu') html = this.renderMenu()
    else if (this.screen === 'game') html = this.renderGame()
    else if (this.screen === 'map') html = this.renderMap()
    else if (this.screen === 'managers') html = this.renderManagers()
    else if (this.screen === 'upgrades') html = this.renderUpgrades()
    else if (this.screen === 'collection' || this.screen === 'quests') html = this.renderMore()
    else if (this.screen === 'settings') html = this.renderSettings()

    if (this.offlineModal) html += this.renderOfflineModal(this.offlineModal)
    if (this.rebootModal) html += this.renderRebootModal()

    this.root.innerHTML = html
    const sc = this.root.querySelector<HTMLElement>('.scroll-cards')
    if (sc) sc.scrollTop = prevScroll
    this.bindEvents()
  }

  private renderMenu(): string {
    const s = SaveManager.get()
    const restorePct = Economy.getCityRestorePercent(s)
    return `<section class="menu-screen">
      <div class="pill-row">
        <span class="stat-pill">💰 ${fmtCash(s.cash)}</span>
        <span class="stat-pill amber">✦ ${s.fluxCore} Flux</span>
        <span class="stat-pill cyan">🏙 ${restorePct}%</span>
      </div>
      <div class="hero-title">
        <small>FEWARE ENGINE</small>
        <h1>AFTER<span>LIGHT</span></h1>
        <p>${tr('Rebuild the neon city, one quiet node at a time.', 'Neon şehri adım adım yeniden aydınlat.')}</p>
      </div>
      <div class="menu-actions">
        <button class="btn-primary" data-nav="game">▶ &nbsp; ${tr('CONTINUE', 'DEVAM ET')}</button>
        <div class="menu-grid">
          <button class="btn-glass" data-nav="map">🗺 ${tr('CITY MAP', 'ŞEHİR HARİTASI')}</button>
          <button class="btn-glass" data-nav="upgrades">⚡ ${tr('UPGRADES', 'YÜKSELTMELER')}</button>
          <button class="btn-glass" data-nav="managers">👤 ${tr('MANAGERS', 'YÖNETİCİLER')}</button>
          <button class="btn-glass" data-nav="collection">✦ ${tr('COLLECTION', 'KOLEKSİYON')}</button>
          <button class="btn-glass wide" data-nav="settings">⚙ ${tr('SETTINGS', 'AYARLAR')}</button>
        </div>
      </div>
    </section>`
  }

  private renderGame(): string {
    const s = SaveManager.get()
    const d = districts[s.activeDistrict] || districts[0]
    const dp = Economy.getDistrictProgress(d.index, s)
    const distBiz = businesses.filter(b => b.district === d.index)
    const hasBulk = (s.upgrades.qol_bulk || 0) > 0
    const pendingFlux = Economy.getPendingFluxCore(s)
    const readyQuests = quests.filter(q => !s.questsClaimed.includes(q.id) && Economy.isQuestReady(q.checkKey, s)).length
    const goldenActive = Date.now() < s.goldenHourUntil
    const goldenReady = Date.now() >= s.goldenHourCooldownUntil

    return `<section class="game-shell">
      <header class="top-hud">
        <div class="hud-main">
          <div class="cash-block">
            <b id="hud-cash">${fmtCash(s.cash)}</b>
            <small id="hud-rate">${fmtCash(Economy.getTotalPerSec(s))}/${tr('sec', 'sn')}</small>
          </div>
          <div class="hud-right">
            <span class="stat-pill amber">✦ ${s.fluxCore}</span>
            <button class="icon-btn" data-nav="map" aria-label="${tr('City Map', 'Harita')}">🗺</button>
            <button class="icon-btn" data-nav="settings" aria-label="${tr('Settings', 'Ayarlar')}">⚙</button>
          </div>
        </div>
        <div class="restore-strip">
          <span>${tr(d.name[0], d.name[1])}</span>
          <div class="bar"><i id="hud-restore-bar" style="width:${dp.pct}%"></i></div>
          <span id="hud-restore">${dp.pct}%</span>
        </div>
      </header>

      <div class="diorama-space">
        <button class="district-badge" data-nav="map">🏙 ${tr(d.name[0], d.name[1])} · ${'★'.repeat(dp.stars)}${'☆'.repeat(3 - dp.stars)}</button>
        ${
          goldenActive
            ? `<span class="event-badge">☀ ${tr('GOLDEN HOUR ×2.5', 'ALTIN SAAT ×2.5')}</span>`
            : goldenReady
              ? `<button class="event-badge" data-act="golden">☀ ${tr('ACTIVATE GOLDEN HOUR', 'ALTIN SAATİ BAŞLAT')}</button>`
              : ''
        }
      </div>

      <div class="workspace">
        <div class="quick-bar">
          ${hasBulk ? `<button class="chip-btn" data-act="cycle-buy">${tr('BUY', 'AL')}: ${this.buyMode === 'MAX' ? 'MAX' : '×' + this.buyMode}</button>` : ''}
          <button class="chip-btn accent" data-act="collect-all">💎 ${tr('COLLECT ALL', 'HEPSİNİ TOPLA')}</button>
          <button class="chip-btn" data-act="upgrade-all">▲ ${tr('UPGRADE ALL', 'HEPSİNİ YÜKSELT')}</button>
          <button class="chip-btn gold" data-act="open-reboot">✦ ${tr('REBOOT', 'REBOOT')} (+${pendingFlux})</button>
        </div>

        <div class="scroll-cards">
          ${distBiz.map(b => this.renderBizCard(b)).join('')}
        </div>
      </div>

      ${this.renderBottomNav('game', readyQuests)}
    </section>`
  }

  private renderBizCard(b: BusinessDef): string {
    const s = SaveManager.get()
    const st = s.businesses[b.id]
    const lvl = st?.level || 0
    const unlocked = lvl > 0
    const mgr = managers.find(m => m.businessId === b.id)!
    const mgrLvl = s.managers[mgr.id] || 0
    const info = Economy.getBusinessStats(b, s)
    const cnt = unlocked ? Economy.getEffectiveModeCount(b, lvl, this.buyMode, s.cash) : 1
    const cost = unlocked ? Economy.getBusinessCost(b, lvl, cnt) : b.baseCost

    if (!unlocked) {
      return `<article class="biz-card locked" data-biz-card="${b.id}">
        <div class="biz-top">
          <div class="bldg-art">${bldgSvg(b, 0)}</div>
          <div class="biz-info">
            <div class="biz-head"><b>${tr(b.name[0], b.name[1])}</b><span class="lvl-tag">${tr('LOCKED', 'KİLİTLİ')}</span></div>
            <div class="biz-meta"><span>${tr('Base Yield', 'Temel Gelir')}: ${fmtCash(b.baseIncome)}</span><span>${b.cycleSec}s</span></div>
          </div>
          <button class="act-btn buy" data-act="unlock-biz" data-id="${b.id}" ${s.cash < cost ? 'disabled' : ''}>
            <span>${tr('UNLOCK', 'AÇ')}</span><small>${fmtCash(cost)}</small>
          </button>
        </div>
      </article>`
    }

    return `<article class="biz-card" data-biz-card="${b.id}">
      <div class="biz-top">
        <div class="bldg-art ${st.running ? 'running' : ''}">${bldgSvg(b, lvl)}</div>
        <div class="biz-info">
          <div class="biz-head">
            <b>${tr(b.name[0], b.name[1])}</b>
            <span class="lvl-tag">Lv.${lvl} · ×${info.mult >= 100 ? info.mult.toFixed(0) : info.mult.toFixed(1)}</span>
          </div>
          <div class="biz-meta">
            <span>${info.automated ? `⚡ ${tr('AUTO', 'OTO')} (${fmtCash(info.perSec)}/s)` : tr('MANUAL', 'MANUEL')}</span>
            <span>${mgrLvl > 0 ? `👤 ${mgr.name}` : tr('No Manager', 'Yönetici Yok')}</span>
          </div>
        </div>
      </div>
      <div class="biz-prog"><i style="width:${Math.min(100, st.progress * 100)}%"></i><span>${st.banked > 0 ? `${tr('COLLECT', 'TOPLA')} ${fmtCash(st.banked)}` : `${fmtCash(info.payout)} · ${info.cycleSec.toFixed(1)}s`}</span></div>
      <div class="biz-actions">
        <button class="act-btn run" data-act="run-biz" data-id="${b.id}">
          ${st.banked > 0 ? `💎 ${tr('COLLECT', 'TOPLA')}` : info.automated ? `⚡ ${tr('BOOST', 'HIZLANDIR')}` : `▶ ${tr('PRODUCE', 'ÜRET')}`}
        </button>
        <button class="act-btn buy" data-act="buy-biz" data-id="${b.id}" ${s.cash < cost ? 'disabled' : ''}>
          <span>${tr('LEVEL UP', 'YÜKSELT')} ${cnt > 1 ? '×' + cnt : ''}</span>
          <small>${fmtCash(cost)}</small>
        </button>
        <button class="act-btn mgr ${mgrLvl > 0 ? 'hired' : ''}" data-act="hire-biz-mgr" data-id="${mgr.id}" ${mgrLvl === 0 && s.cash < mgr.hireCost ? 'disabled' : ''}>
          <span>${mgrLvl > 0 ? `Lv.${mgrLvl}` : tr('MANAGER', 'YÖNETİCİ')}</span>
          <small>${mgrLvl > 0 ? tr('ACTIVE', 'AKTİF') : fmtCash(mgr.hireCost)}</small>
        </button>
      </div>
    </article>`
  }

  private renderMap(): string {
    const s = SaveManager.get()
    return `<section class="page-screen">
      <div class="page-head">
        <button class="icon-btn" data-nav="menu">‹</button>
        <h2>${tr('City Map & Districts', 'Şehir Haritası')}</h2>
        <span class="stat-pill amber">✦ ${s.fluxCore}</span>
      </div>
      <div class="scroll-cards">
        ${districts
          .map(d => {
            const unlocked = s.unlockedDistricts.includes(d.index)
            const active = s.activeDistrict === d.index
            const p = Economy.getDistrictProgress(d.index, s)
            return `<div class="card-generic" style="border-color:${active ? d.palette.accent : 'var(--line)'}">
              <div class="portrait" style="background:${d.palette.sky};color:${d.palette.accent}">${d.index + 1}</div>
              <div class="info">
                <h4>${tr(d.name[0], d.name[1])} ${'★'.repeat(p.stars)}</h4>
                <p>${tr(d.subtitle[0], d.subtitle[1])} · ${p.pct}% (${p.totalLevels}/${p.target})<br>${tr('Bonus', 'Bonus')}: ${tr(d.bonusDesc[0], d.bonusDesc[1])}</p>
              </div>
              ${
                unlocked
                  ? `<button class="chip-btn ${active ? 'accent' : ''}" data-act="select-dist" data-id="${d.index}">${active ? tr('ACTIVE', 'AKTİF') : tr('VISIT', 'GİT')}</button>`
                  : `<button class="chip-btn gold" data-act="unlock-dist" data-id="${d.index}" ${s.cash < d.unlockCost ? 'disabled' : ''}>${fmtCash(d.unlockCost)}</button>`
              }
            </div>`
          })
          .join('')}
      </div>
      ${this.renderBottomNav('map', 0)}
    </section>`
  }

  private renderManagers(): string {
    const s = SaveManager.get()
    const hasExec = (s.upgrades.qol_mgr_all || 0) > 0
    const list = managers.filter(m => {
      const b = businesses.find(x => x.id === m.businessId)!
      return b.district === s.activeDistrict
    })
    return `<section class="page-screen">
      <div class="page-head">
        <button class="icon-btn" data-nav="game">‹</button>
        <h2>${tr('Managers', 'Yöneticiler')}</h2>
        ${hasExec ? `<button class="chip-btn accent" data-act="upg-all-mgr">${tr('UPGRADE ALL', 'TÜMÜNÜ YÜKSELT')}</button>` : ''}
      </div>
      <div class="scroll-cards">
        ${list
          .map(m => {
            const lvl = s.managers[m.id] || 0
            const cost = lvl === 0 ? m.hireCost : Math.round(m.hireCost * Math.pow(2.6, lvl))
            return `<div class="card-generic">
              <div class="portrait" style="background:${m.hue}22;color:${m.hue};border-color:${m.hue}">${m.name.slice(0, 2).toUpperCase()}</div>
              <div class="info">
                <h4>${m.name} <small class="rarity-${m.rarity}">[${m.rarity}]</small></h4>
                <p>${tr(m.title[0], m.title[1])} ${lvl > 0 ? `· Lv.${lvl}` : ''}<br>${tr(m.bonusDesc[0], m.bonusDesc[1])}</p>
              </div>
              <button class="chip-btn ${lvl > 0 ? 'accent' : 'gold'}" data-act="hire-mgr" data-id="${m.id}" ${s.cash < cost ? 'disabled' : ''}>
                ${lvl > 0 ? tr('UPGRADE', 'YÜKSELT') : tr('HIRE', 'İŞE AL')}<br>${fmtCash(cost)}
              </button>
            </div>`
          })
          .join('')}
      </div>
      ${this.renderBottomNav('managers', 0)}
    </section>`
  }

  private renderUpgrades(): string {
    const s = SaveManager.get()
    const list = upgrades.filter(u => u.category === this.upgTab)
    return `<section class="page-screen">
      <div class="page-head">
        <button class="icon-btn" data-nav="game">‹</button>
        <h2>${tr('Upgrades', 'Yükseltmeler')}</h2>
        <span class="stat-pill amber">✦ ${s.fluxCore}</span>
      </div>
      <div class="tabs">
        <button class="${this.upgTab === 'business' ? 'active' : ''}" data-utab="business">${tr('Business', 'İşletme')}</button>
        <button class="${this.upgTab === 'research' ? 'active' : ''}" data-utab="research">${tr('Research', 'Araştırma')}</button>
        <button class="${this.upgTab === 'qol' ? 'active' : ''}" data-utab="qol">${tr('QoL', 'Kolaylık')}</button>
      </div>
      <div class="scroll-cards">
        ${list
          .map(u => {
            const lvl = s.upgrades[u.id] || 0
            const cost = Economy.getUpgradeCost(u.id)
            const maxed = lvl >= u.maxLevel
            const canAfford = u.currency === 'cash' ? s.cash >= cost : s.fluxCore >= cost
            return `<div class="card-generic">
              <div class="info">
                <h4>${tr(u.name[0], u.name[1])} <small style="color:var(--cyan)">${lvl}/${u.maxLevel}</small></h4>
                <p>${tr(u.desc[0], u.desc[1])}</p>
              </div>
              <button class="chip-btn ${u.currency === 'flux' ? 'gold' : 'accent'}" data-act="buy-upg" data-id="${u.id}" ${maxed || !canAfford ? 'disabled' : ''}>
                ${maxed ? 'MAX' : u.currency === 'cash' ? fmtCash(cost) : `✦ ${cost}`}
              </button>
            </div>`
          })
          .join('')}
      </div>
      ${this.renderBottomNav('upgrades', 0)}
    </section>`
  }

  private renderMore(): string {
    const s = SaveManager.get()
    const today = new Date().toISOString().slice(0, 10)
    const dailyDone = s.dailyRestoreDone === today

    return `<section class="page-screen">
      <div class="page-head">
        <button class="icon-btn" data-nav="game">‹</button>
        <h2>${tr('City Hub', 'Şehir Merkezi')}</h2>
        <button class="chip-btn gold" data-act="open-reboot">✦ Reboot</button>
      </div>
      <div class="tabs">
        <button class="${this.moreTab === 'quests' ? 'active' : ''}" data-mtab="quests">${tr('Quests', 'Görevler')}</button>
        <button class="${this.moreTab === 'events' ? 'active' : ''}" data-mtab="events">${tr('Events', 'Etkinlik')}</button>
        <button class="${this.moreTab === 'collection' ? 'active' : ''}" data-mtab="collection">${tr('Collection', 'Koleksiyon')}</button>
      </div>
      <div class="scroll-cards">
        ${
          this.moreTab === 'quests'
            ? quests
                .map(q => {
                  const claimed = s.questsClaimed.includes(q.id)
                  const ready = !claimed && Economy.isQuestReady(q.checkKey, s)
                  return `<div class="card-generic">
                    <div class="info"><h4>${tr(q.name[0], q.name[1])}</h4><p>+${q.rewardFlux} Flux Core</p></div>
                    <button class="chip-btn ${ready ? 'accent' : ''}" data-act="claim-quest" data-id="${q.id}" ${!ready ? 'disabled' : ''}>
                      ${claimed ? tr('DONE', 'ALINDI') : ready ? tr('CLAIM', 'AL') : tr('ACTIVE', 'SÜRÜYOR')}
                    </button>
                  </div>`
                })
                .join('')
            : this.moreTab === 'events'
              ? `<div class="card-generic"><div class="info"><h4>☀ ${tr('Golden Hour Surge', 'Altın Saat')}</h4><p>${tr('×2.5 all business yield for 90 seconds.', '90 saniye boyunca tüm gelirlerde ×2.5 çarpan.')}</p></div><button class="chip-btn gold" data-act="golden" ${Date.now() < s.goldenHourCooldownUntil ? 'disabled' : ''}>${Date.now() < s.goldenHourUntil ? tr('ACTIVE', 'AKTİF') : tr('START', 'BAŞLAT')}</button></div>
                 <div class="card-generic"><div class="info"><h4>📅 ${tr('Daily Restore Grant', 'Günlük Restore Ödülü')}</h4><p>${tr('Collect daily Flux support (+2 Flux Core).', 'Günlük şehir desteği al (+2 Flux Çekirdeği).')}</p></div><button class="chip-btn accent" data-act="claim-daily" ${dailyDone ? 'disabled' : ''}>${dailyDone ? tr('CLAIMED', 'ALINDI') : '+2 ✦'}</button></div>
                 <div class="card-generic"><div class="info"><h4>🎲 ${tr('Venture Investment', 'Riskli Yatırım Fırsatı')}</h4><p>${tr('Invest 20% cash: 65% chance to double it, 35% modest return.', 'Paranın %20’sini yatır: %65 şansla ikiye katla.')}</p></div><button class="chip-btn gold" data-act="invest" ${s.cash < 50 ? 'disabled' : ''}>${tr('INVEST', 'YATIRIM YAP')}</button></div>`
              : cosmetics
                  .map(c => {
                    const owned = s.cosmeticsOwned.includes(c.id)
                    const eq = s.equippedCosmetics[c.kind] === c.id
                    return `<div class="card-generic">
                      <div class="portrait" style="background:${c.color}25;color:${c.color};border-color:${c.color}">✦</div>
                      <div class="info"><h4>${tr(c.name[0], c.name[1])}</h4><p>${tr(c.unlockHint[0], c.unlockHint[1])}</p></div>
                      <button class="chip-btn ${eq ? 'accent' : ''}" data-act="cosmetic" data-id="${c.id}" ${!owned && (!c.fluxCost || s.fluxCore < c.fluxCost) ? 'disabled' : ''}>
                        ${eq ? tr('EQUIPPED', 'SEÇİLİ') : owned ? tr('EQUIP', 'KULLAN') : `✦ ${c.fluxCost}`}
                      </button>
                    </div>`
                  })
                  .join('')
        }
      </div>
      ${this.renderBottomNav('collection', 0)}
    </section>`
  }

  private renderSettings(): string {
    const s = SaveManager.get()
    return `<section class="page-screen">
      <div class="page-head">
        <button class="icon-btn" data-nav="menu">‹</button>
        <h2>${tr('Settings', 'Ayarlar')}</h2>
      </div>
      <div class="scroll-cards">
        <div class="opt-group">
          <div class="slider-row"><span>${tr('Master Volume', 'Ana Ses')}: ${s.master}%</span><input type="range" min="0" max="100" value="${s.master}" data-vol="master"></div>
          <div class="slider-row"><span>${tr('Music Volume', 'Müzik Seviyesi')}: ${s.musicLevel}%</span><input type="range" min="0" max="100" value="${s.musicLevel}" data-vol="musicLevel"></div>
          <div class="slider-row"><span>${tr('SFX Volume', 'Efekt Seviyesi')}: ${s.effectsLevel}%</span><input type="range" min="0" max="100" value="${s.effectsLevel}" data-vol="effectsLevel"></div>
          <button class="opt-row" data-toggle="music"><span>${tr('Music', 'Müzik')}</span><i class="switch ${s.music ? 'on' : ''}"></i></button>
          <button class="opt-row" data-toggle="sfx"><span>${tr('Sound Effects', 'Ses Efektleri')}</span><i class="switch ${s.sfx ? 'on' : ''}"></i></button>
        </div>
        <div class="opt-group">
          <button class="opt-row" data-toggle="vibration"><span>${tr('Vibration', 'Titreşim')}</span><i class="switch ${s.vibration ? 'on' : ''}"></i></button>
          <button class="opt-row" data-toggle="skipIntro"><span>${tr('Skip FeWare Intro', 'FeWare Açılışını Atla')}</span><i class="switch ${s.skipIntro ? 'on' : ''}"></i></button>
          <div class="opt-row"><span>${tr('Quality', 'Kalite')}</span><div class="tabs" style="margin:0;width:190px">
            ${(['low', 'medium', 'high'] as const).map(q => `<button class="${s.quality === q ? 'active' : ''}" data-qual="${q}">${q.toUpperCase()}</button>`).join('')}
          </div></div>
          <div class="opt-row"><span>${tr('Language', 'Dil')}</span><div class="tabs" style="margin:0;width:160px">
            <button class="${s.language === 'en' ? 'active' : ''}" data-lang="en">EN</button>
            <button class="${s.language === 'tr' ? 'active' : ''}" data-lang="tr">TR</button>
          </div></div>
        </div>
        <div class="opt-group">
          <div style="display:flex;gap:8px">
            <button class="chip-btn accent" style="flex:1" data-act="export-save">${tr('Export Save', 'Kaydı Dışa Aktar')}</button>
            <button class="chip-btn" style="flex:1" data-act="import-save">${tr('Import Save', 'Kaydı İçe Aktar')}</button>
          </div>
          <textarea class="save-io" id="save-io-box" placeholder="${tr('Paste exported save JSON here...', 'Kayıt JSON metnini buraya yapıştır...')}">${this.exportBoxText}</textarea>
        </div>
        <button class="btn-glass" style="border-color:#ff5b7c;color:#ff849d" data-act="reset-step">
          ${this.resetConfirm === 0 ? tr('Reset Progress', 'İlerlemeyi Sıfırla') : tr('Confirm Reset Progress?', 'Sıfırlamayı Onayla?')}
        </button>
      </div>
    </section>`
  }

  private renderOfflineModal(rep: OfflineBreakdown): string {
    return `<div class="modal-backdrop"><div class="modal-card">
      <h2>${tr('WELCOME BACK', 'TEKRAR HOŞ GELDİN')}</h2>
      ${
        rep.tampered
          ? `<p>${tr('Device clock change detected. Offline accumulation was safely paused.', 'Cihaz saatinde geriye alınma tespit edildi. Offline gelir güvenli şekilde durduruldu.')}</p>
             <button class="btn-primary" data-act="collect-offline">${tr('CONTINUE', 'DEVAM ET')}</button>`
          : `<p>${tr('Away for', 'Uzak kalınan süre')}: <b>${fmtDuration(rep.cappedSec)}</b> · ${tr('Offline Bonus', 'Offline Çarpanı')} ×${rep.bonusMult.toFixed(2)}</p>
             <div style="font-size:26px;font-weight:900;color:var(--green);margin-bottom:10px">+${fmtCash(rep.totalEarned)}</div>
             ${rep.items.map(i => `<div class="breakdown-row"><span>${tr(i.name[0], i.name[1])}</span><b>+${fmtCash(i.earned)}</b></div>`).join('')}
             <button class="btn-primary" style="margin-top:14px" data-act="collect-offline">💎 ${tr('COLLECT ALL', 'HEPSİNİ TOPLA')}</button>`
      }
    </div></div>`
  }

  private renderRebootModal(): string {
    const s = SaveManager.get()
    const reward = Economy.getPendingFluxCore(s)
    const nextSeed = 25 + Math.pow(10, (s.upgrades.res_start || 0) + 1)
    return `<div class="modal-backdrop"><div class="modal-card">
      <h2>✦ ${tr('CITY REBOOT', 'ŞEHRİ YENİDEN BAŞLAT')}</h2>
      <p>${tr('Reset business levels and cash to permanently amplify the entire city.', 'İşletme seviyelerini ve parayı sıfırlayarak tüm şehri kalıcı olarak güçlendir.')}</p>
      <div class="breakdown-row"><span>${tr('Flux Core Gain', 'Kazanılacak Flux Core')}</span><b style="color:var(--amber)">+${reward} ✦</b></div>
      <div class="breakdown-row"><span>${tr('Permanent Income Bonus', 'Kalıcı Gelir Bonusu')}</span><b>+${reward * 15}%</b></div>
      <div class="breakdown-row"><span>${tr('Starting Cash After Reboot', 'Reboot Sonrası Başlangıç')}</span><b>${fmtCash(nextSeed)}</b></div>
      <p style="margin-top:10px;font-size:11px">${tr('Kept: Flux Core, Research, QoL, Cosmetics, District Stars & Quests.', 'Korunanlar: Flux Core, Araştırmalar, Kolaylıklar, Kozmetikler ve Görevler.')}</p>
      <div style="display:flex;gap:8px;margin-top:12px">
        <button class="btn-glass" style="flex:1" data-act="close-reboot">${tr('Cancel', 'İptal')}</button>
        <button class="btn-primary" style="flex:1.4" data-act="confirm-reboot" ${reward <= 0 ? 'disabled' : ''}>${tr('REBOOT NOW', 'REBOOT YAP')}</button>
      </div>
    </div></div>`
  }

  private renderBottomNav(active: Screen, badge: number): string {
    return `<nav class="bottom-nav">
      <button class="nav-btn ${active === 'game' ? 'active' : ''}" data-nav="game"><span>🏙</span>${tr('CITY', 'ŞEHİR')}</button>
      <button class="nav-btn ${active === 'map' ? 'active' : ''}" data-nav="map"><span>🗺</span>${tr('MAP', 'HARİTA')}</button>
      <button class="nav-btn ${active === 'managers' ? 'active' : ''}" data-nav="managers"><span>👤</span>${tr('MGRS', 'YÖNETİCİ')}</button>
      <button class="nav-btn ${active === 'upgrades' ? 'active' : ''}" data-nav="upgrades"><span>⚡</span>${tr('UPG', 'YÜKSELT')}</button>
      <button class="nav-btn ${active === 'collection' ? 'active' : ''}" data-nav="collection"><span>✦</span>${tr('HUB', 'MERKEZ')}${badge ? ` (${badge})` : ''}</button>
    </nav>`
  }

  private bindEvents() {
    this.root.querySelectorAll<HTMLElement>('[data-nav]').forEach(el => {
      el.onclick = () => {
        AudioManager.play('panel')
        buzz()
        this.screen = el.dataset.nav as Screen
        this.scrollTop = 0
        this.resetConfirm = 0
        this.render()
      }
    })

    this.root.querySelectorAll<HTMLElement>('[data-utab]').forEach(el => {
      el.onclick = () => {
        AudioManager.play('click')
        this.upgTab = el.dataset.utab as UpgradeCategory
        this.render()
      }
    })

    this.root.querySelectorAll<HTMLElement>('[data-mtab]').forEach(el => {
      el.onclick = () => {
        AudioManager.play('click')
        this.moreTab = el.dataset.mtab as typeof this.moreTab
        this.render()
      }
    })

    this.root.querySelectorAll<HTMLInputElement>('[data-vol]').forEach(inp => {
      inp.oninput = () => {
        const k = inp.dataset.vol as 'master' | 'musicLevel' | 'effectsLevel'
        SaveManager.update(s => { s[k] = inp.valueAsNumber })
        AudioManager.mix()
        inp.previousElementSibling!.textContent = `${inp.previousElementSibling!.textContent!.split(':')[0]}: ${inp.valueAsNumber}%`
      }
    })

    this.root.querySelectorAll<HTMLElement>('[data-toggle]').forEach(el => {
      el.onclick = () => {
        const k = el.dataset.toggle as 'music' | 'sfx' | 'vibration' | 'skipIntro'
        SaveManager.update(s => { s[k] = !s[k] })
        AudioManager.mix()
        AudioManager.play('click')
        this.render()
      }
    })

    this.root.querySelectorAll<HTMLElement>('[data-qual]').forEach(el => {
      el.onclick = () => {
        SaveManager.update(s => { s.quality = el.dataset.qual as 'low' | 'medium' | 'high' })
        AudioManager.play('click')
        this.render()
      }
    })

    this.root.querySelectorAll<HTMLElement>('[data-lang]').forEach(el => {
      el.onclick = () => {
        SaveManager.update(s => { s.language = el.dataset.lang as 'en' | 'tr' })
        AudioManager.play('click')
        this.render()
      }
    })

    this.root.querySelectorAll<HTMLElement>('[data-act]').forEach(el => {
      el.onclick = () => {
        const act = el.dataset.act!
        const id = el.dataset.id!
        const s = SaveManager.get()
        this.scrollTop = this.root.querySelector<HTMLElement>('.scroll-cards')?.scrollTop || 0

        if (act === 'run-biz') {
          const st = s.businesses[id]
          if (!st) return
          if (st.banked > 0) {
            SaveManager.update(d => {
              d.cash += st.banked
              d.totalEarned += st.banked
              d.runEarned += st.banked
              st.banked = 0
            })
            AudioManager.play('coin')
            this.scene.emitSparks(0.5, 0.3, 0xffd85c, 12)
          } else if (!st.running) {
            SaveManager.update(d => { d.businesses[id].running = true })
            AudioManager.play('click')
          } else {
            SaveManager.update(d => { d.businesses[id].progress = Math.min(0.99, d.businesses[id].progress + 0.25) })
            AudioManager.play('click')
          }
          buzz()
        } else if (act === 'unlock-biz') {
          const b = businesses.find(x => x.id === id)!
          if (s.cash >= b.baseCost) {
            SaveManager.update(d => {
              d.cash -= b.baseCost
              d.businesses[id] = { level: 1, progress: 0, running: false, banked: 0 }
            })
            AudioManager.play('unlock')
            this.scene.emitSparks(0.5, 0.25, 0x3ef6ff, 16)
          }
        } else if (act === 'buy-biz') {
          const b = businesses.find(x => x.id === id)!
          const st = s.businesses[id]
          const cnt = Economy.getEffectiveModeCount(b, st.level, this.buyMode, s.cash)
          const cost = Economy.getBusinessCost(b, st.level, cnt)
          if (s.cash >= cost) {
            SaveManager.update(d => {
              d.cash -= cost
              d.businesses[id].level += cnt
            })
            AudioManager.play('upgrade')
            this.scene.emitSparks(0.5, 0.28, 0xa46bff, 10)
          }
        } else if (act === 'hire-biz-mgr' || act === 'hire-mgr') {
          const m = managers.find(x => x.id === id)!
          const cur = s.managers[m.id] || 0
          const cost = cur === 0 ? m.hireCost : Math.round(m.hireCost * Math.pow(2.6, cur))
          if (s.cash >= cost) {
            SaveManager.update(d => {
              d.cash -= cost
              d.managers[m.id] = cur + 1
              if (d.businesses[m.businessId]) d.businesses[m.businessId].running = true
            })
            AudioManager.play('hire')
            this.toast(`${m.name} ${tr('Hired!', 'İşe Alındı!')}`)
          }
        } else if (act === 'upg-all-mgr') {
          let count = 0
          SaveManager.update(d => {
            for (const m of managers) {
              const b = businesses.find(x => x.id === m.businessId)!
              if (b.district !== d.activeDistrict) continue
              const cur = d.managers[m.id] || 0
              const cost = cur === 0 ? m.hireCost : Math.round(m.hireCost * Math.pow(2.6, cur))
              if (d.cash >= cost) {
                d.cash -= cost
                d.managers[m.id] = cur + 1
                count++
              }
            }
          })
          if (count > 0) AudioManager.play('hire')
        } else if (act === 'collect-all') {
          const total = Economy.collectAll()
          if (total > 0) {
            AudioManager.play('coin')
            this.scene.emitSparks(0.5, 0.25, 0x4dffab, 18)
            this.toast(`+${fmtCash(total)}`)
          }
        } else if (act === 'upgrade-all') {
          let bought = 0
          SaveManager.update(d => {
            for (const b of businesses) {
              if (b.district !== d.activeDistrict) continue
              const st = d.businesses[b.id]
              if (!st || st.level <= 0) continue
              const cost = Economy.getBusinessCost(b, st.level, 1)
              if (d.cash >= cost) {
                d.cash -= cost
                st.level += 1
                bought++
              }
            }
          })
          if (bought > 0) AudioManager.play('upgrade')
        } else if (act === 'cycle-buy') {
          const order: BuyMode[] = [1, 10, 25, 'MAX']
          this.buyMode = order[(order.indexOf(this.buyMode) + 1) % order.length]
          AudioManager.play('click')
        } else if (act === 'select-dist') {
          SaveManager.update(d => { d.activeDistrict = Number(id) })
          AudioManager.play('panel')
          this.screen = 'game'
        } else if (act === 'unlock-dist') {
          const dist = districts[Number(id)]
          if (s.cash >= dist.unlockCost) {
            const firstBiz = businesses.find(b => b.district === dist.index)!
            SaveManager.update(d => {
              d.cash -= dist.unlockCost
              if (!d.unlockedDistricts.includes(dist.index)) d.unlockedDistricts.push(dist.index)
              d.activeDistrict = dist.index
              d.businesses[firstBiz.id] = { level: 1, progress: 0, running: false, banked: 0 }
            })
            AudioManager.play('restore')
            this.screen = 'game'
          }
        } else if (act === 'buy-upg') {
          const u = upgrades.find(x => x.id === id)!
          const cost = Economy.getUpgradeCost(u.id)
          const cur = s.upgrades[u.id] || 0
          if (cur < u.maxLevel && (u.currency === 'cash' ? s.cash >= cost : s.fluxCore >= cost)) {
            SaveManager.update(d => {
              if (u.currency === 'cash') d.cash -= cost
              else d.fluxCore -= cost
              d.upgrades[u.id] = cur + 1
            })
            AudioManager.play('upgrade')
          }
        } else if (act === 'collect-offline') {
          if (this.offlineModal && !this.offlineModal.tampered) {
            const earned = this.offlineModal.totalEarned
            const sec = this.offlineModal.cappedSec
            SaveManager.update(d => {
              d.cash += earned
              d.totalEarned += earned
              d.runEarned += earned
              d.offlineSecondsTotal += sec
            })
            AudioManager.play('offline')
            this.scene.emitSparks(0.5, 0.3, 0xffd85c, 22)
          }
          this.offlineModal = null
        } else if (act === 'open-reboot') {
          AudioManager.play('panel')
          this.rebootModal = true
        } else if (act === 'close-reboot') {
          AudioManager.play('click')
          this.rebootModal = false
        } else if (act === 'confirm-reboot') {
          const gain = Economy.rebootCity()
          if (gain > 0) {
            AudioManager.play('reboot')
            this.toast(`+${gain} ✦ Flux Core`)
          }
          this.rebootModal = false
          this.screen = 'game'
        } else if (act === 'claim-quest') {
          const q = quests.find(x => x.id === id)!
          if (!s.questsClaimed.includes(q.id) && Economy.isQuestReady(q.checkKey, s)) {
            SaveManager.update(d => {
              d.questsClaimed.push(q.id)
              d.fluxCore += q.rewardFlux
            })
            AudioManager.play('restore')
            this.toast(`+${q.rewardFlux} ✦ Flux Core`)
          }
        } else if (act === 'golden') {
          const now = Date.now()
          if (now >= s.goldenHourCooldownUntil) {
            SaveManager.update(d => {
              d.goldenHourUntil = now + 90_000
              d.goldenHourCooldownUntil = now + 300_000
            })
            AudioManager.play('unlock')
            this.toast(tr('Golden Hour Activated!', 'Altın Saat Başladı!'))
          }
        } else if (act === 'claim-daily') {
          const today = new Date().toISOString().slice(0, 10)
          if (s.dailyRestoreDone !== today) {
            SaveManager.update(d => {
              d.dailyRestoreDone = today
              d.fluxCore += 2
            })
            AudioManager.play('restore')
            this.toast('+2 ✦ Flux Core')
          }
        } else if (act === 'invest') {
          if (s.cash >= 50) {
            const stake = s.cash * 0.2
            const win = Math.random() < 0.65
            SaveManager.update(d => {
              d.cash = d.cash - stake + stake * (win ? 2 : 0.6)
            })
            AudioManager.play(win ? 'coin' : 'click')
            this.toast(win ? tr('Investment Doubled!', 'Yatırım İkiye Katlandı!') : tr('Modest Return', 'Mütevazı Getiri'))
          }
        } else if (act === 'cosmetic') {
          const c = cosmetics.find(x => x.id === id)!
          const owned = s.cosmeticsOwned.includes(c.id)
          if (!owned && c.fluxCost && s.fluxCore >= c.fluxCost) {
            SaveManager.update(d => {
              d.fluxCore -= c.fluxCost!
              d.cosmeticsOwned.push(c.id)
              d.equippedCosmetics[c.kind] = c.id
            })
            AudioManager.play('unlock')
          } else if (owned) {
            SaveManager.update(d => { d.equippedCosmetics[c.kind] = c.id })
            AudioManager.play('click')
          }
        } else if (act === 'export-save') {
          this.exportBoxText = SaveManager.exportSave()
          AudioManager.play('click')
          this.toast(tr('Save Exported Below', 'Kayıt Aşağıda Oluşturuldu'))
        } else if (act === 'import-save') {
          const box = this.root.querySelector<HTMLTextAreaElement>('#save-io-box')
          if (box && SaveManager.importSave(box.value.trim())) {
            AudioManager.play('restore')
            this.toast(tr('Save Imported!', 'Kayıt Yüklendi!'))
          } else {
            this.toast(tr('Invalid Save JSON', 'Geçersiz Kayıt Verisi'))
          }
        } else if (act === 'reset-step') {
          if (this.resetConfirm === 0) {
            this.resetConfirm = 1
            AudioManager.play('click')
          } else {
            SaveManager.resetAll()
            this.resetConfirm = 0
            AudioManager.play('reboot')
            this.toast(tr('Progress Reset', 'İlerleme Sıfırlandı'))
          }
        }
        this.render()
      }
    })
  }
}
