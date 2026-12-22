import type { BusinessCategory } from './businesses'

export type Rarity = 'Common' | 'Rare' | 'Epic' | 'Legendary'
export type ManagerBonusKind = 'income' | 'speed' | 'category' | 'offline' | 'restore' | 'prestige'
export type ManagerTalent = 'offline' | 'restore' | 'events'

export interface ManagerDef {
  id: string
  businessId: string
  name: string
  title: [string, string]
  personality: [string, string]
  story: [string, string]
  rarity: Rarity
  hireCost: number
  bonusKind: ManagerBonusKind
  targetCategory?: BusinessCategory
  bonusDesc: [string, string]
  hue: string
}

const named: ManagerDef[] = [
  {
    id: 'mgr_lemon',
    businessId: 'lemon',
    name: 'Kael Moss',
    title: ['Street Vendor Lead', 'Sokak Şefi'],
    personality: ['Optimistic & resourceful', 'İyimser ve pratik'],
    story: ['Kept the first lantern cart lit through the long blackout.', 'Uzun kesinti boyunca ilk fenerli tezgahı ayakta tuttu.'],
    rarity: 'Common',
    hireCost: 45,
    bonusKind: 'income',
    bonusDesc: ['Automates + ×1.5 Cart Income', 'Otomatik + ×1.5 Tezgah Geliri'],
    hue: '#ffe14d',
  },
  {
    id: 'mgr_coffee',
    businessId: 'coffee',
    name: 'Lina Sparks',
    title: ['Night Barista', 'Gece Baristası'],
    personality: ['Calm night owl', 'Sakin gece kuşu'],
    story: ['Knows every courier in the Market by their espresso order.', 'Pazardaki her kuryeyi kahve siparişinden tanır.'],
    rarity: 'Common',
    hireCost: 450,
    bonusKind: 'speed',
    bonusDesc: ['Automates + -15% Cycle Time', 'Otomatik + %15 Hızlı Üretim'],
    hue: '#ff9a4f',
  },
  {
    id: 'mgr_garage',
    businessId: 'garage',
    name: 'Orrin-7',
    title: ['Precision Automaton', 'Hassas Otomaton'],
    personality: ['Methodical & loyal', 'Düzenli ve sadık'],
    story: ['Rebuilt himself from salvaged metro relays.', 'Kendini hurda metro rölelerinden yeniden inşa etti.'],
    rarity: 'Rare',
    hireCost: 4800,
    bonusKind: 'speed',
    bonusDesc: ['Automates + -22% Global Cycle Time', 'Otomatik + %22 Global Hız Artışı'],
    hue: '#56e8ff',
  },
  {
    id: 'mgr_radio',
    businessId: 'radio',
    name: 'Sera Coil',
    title: ['Broadcast Keeper', 'Yayın Koruyucusu'],
    personality: ['Dreamy synthwave DJ', 'Melodik gece yayıncısı'],
    story: ['Transmits chill frequencies so workers never lose hope.', 'Çalışanlar umudunu kaybetmesin diye gece yayınları yapar.'],
    rarity: 'Rare',
    hireCost: 52000,
    bonusKind: 'offline',
    bonusDesc: ['Automates + +35% Offline Yield', 'Otomatik + +%35 Offline Gelir'],
    hue: '#d074ff',
  },
  {
    id: 'mgr_drone',
    businessId: 'drone',
    name: 'Dex Talon',
    title: ['Airspace Dispatcher', 'Hava Yönlendirici'],
    personality: ['Sharp sky watcher', 'Keskin gökyüzü gözlemcisi'],
    story: ['Charts safe neon corridors above the foggy rooftops.', 'Sisli çatıların üzerinde güvenli neon rotalar çizer.'],
    rarity: 'Rare',
    hireCost: 550000,
    bonusKind: 'category',
    targetCategory: 'transit',
    bonusDesc: ['Automates + ×1.6 Transit Yield', 'Otomatik + ×1.6 Transit Geliri'],
    hue: '#4cffb8',
  },
  {
    id: 'mgr_cinema',
    businessId: 'cinema',
    name: 'Veyra Noon',
    title: ['Civic Architect', 'Şehir Mimarı'],
    personality: ['Visionary planner', 'Vizyoner şehir planlamacısı'],
    story: ['Sketched the blueprint to bring warmth back to steel alleys.', 'Çelik sokaklara sıcaklığı geri getiren planları çizdi.'],
    rarity: 'Epic',
    hireCost: 6500000,
    bonusKind: 'restore',
    bonusDesc: ['Automates + +30% Restore Bonus', 'Otomatik + +%30 Restore Bonusu'],
    hue: '#ff66b2',
  },
  {
    id: 'mgr_metro',
    businessId: 'metro',
    name: 'Mina Vale',
    title: ['Grid Engineer', 'Şebeke Mühendisi'],
    personality: ['Steady under pressure', 'Baskı altında soğukkanlı'],
    story: ['Woke the dormant rail line after ten silent winters.', 'On sessiz kışın ardından uyuyan metro hattını uyandırdı.'],
    rarity: 'Epic',
    hireCost: 75000000,
    bonusKind: 'category',
    targetCategory: 'energy',
    bonusDesc: ['Automates + ×2.0 Energy Businesses', 'Otomatik + ×2.0 Enerji İşletmeleri'],
    hue: '#3eeeff',
  },
  {
    id: 'mgr_farm',
    businessId: 'farm',
    name: 'Solen Reed',
    title: ['Canopy Botanist', 'Botanik Uzmanı'],
    personality: ['Gentle & patient', 'Nazik ve sabırlı'],
    story: ['Cultivates glowing flora beneath purple sodium lamps.', 'Mor lambaların altında ışıldayan bitkiler yetiştirir.'],
    rarity: 'Rare',
    hireCost: 820000000,
    bonusKind: 'category',
    targetCategory: 'street',
    bonusDesc: ['Automates + ×1.8 Street Yield', 'Otomatik + ×1.8 Sokak Geliri'],
    hue: '#6aff7d',
  },
  {
    id: 'mgr_data',
    businessId: 'data',
    name: 'Nyx Ledger',
    title: ['Neural Accountant', 'Nöral Muhasebeci'],
    personality: ['Quiet tactician', 'Sessiz stratejist'],
    story: ['Balances every watt across six districts effortlessly.', 'Altı bölge arasındaki her watt enerjiyi kusursuz dengeler.'],
    rarity: 'Epic',
    hireCost: 9500000000,
    bonusKind: 'category',
    targetCategory: 'tech',
    bonusDesc: ['Automates + ×1.9 Tech Yield', 'Otomatik + ×1.9 Teknoloji Geliri'],
    hue: '#8992ff',
  },
  {
    id: 'mgr_tower',
    businessId: 'tower',
    name: 'The Archivist',
    title: ['Memory Keeper', 'Hafıza Bekçisi'],
    personality: ['Enigmatic & timeless', 'Gizemli ve zamansız'],
    story: ['Guards the original FeWare city core atop Afterlight Tower.', 'Afterlight Kulesi tepesinde orijinal FeWare şehir çekirdeğini korur.'],
    rarity: 'Legendary',
    hireCost: 110000000000,
    bonusKind: 'prestige',
    bonusDesc: ['Automates + +40% Flux Core Reward', 'Otomatik + +%40 Flux Çekirdeği'],
    hue: '#ffd85c',
  },
]

const districtManagers: Omit<ManagerDef, 'id' | 'rarity' | 'bonusKind' | 'bonusDesc' | 'personality' | 'story'>[] = [
  { businessId: 'pier',    name: 'Maris Tide',    title: ['Dock Steward', 'İskele Sorumlusu'],     hireCost: 80000,         hue: '#4de8ff' },
  { businessId: 'ferry',   name: 'Captain Juno',  title: ['Ferry Pilot', 'Feribot Kaptanı'],       hireCost: 1200000,       hue: '#ffb64f' },
  { businessId: 'cold',    name: 'Bram Frost',    title: ['Cryo Keeper', 'Soğuk Depo Şefi'],       hireCost: 18000000,      hue: '#7bf5ff' },
  { businessId: 'wave',    name: 'Talia Surge',   title: ['Tidal Analyst', 'Dalga Analisti'],      hireCost: 260000000,     hue: '#4dffbe' },
  { businessId: 'beacon',  name: 'Corin Ray',     title: ['Optics Master', 'Optik Ustası'],        hireCost: 3600000000,    hue: '#ffd75e' },
  { businessId: 'crane',   name: 'Vektor-9',      title: ['Gantry AI', 'Vinç Yapay Zekası'],       hireCost: 52000000000,   hue: '#a783ff' },
  { businessId: 'forge',   name: 'Rhea Spark',    title: ['Foundry Smith', 'Döküm Ustası'],        hireCost: 6000000,       hue: '#ff9642' },
  { businessId: 'steam',   name: 'Kip Valve',     title: ['Pressure Tech', 'Basınç Teknisyeni'],   hireCost: 95000000,      hue: '#ff6489' },
  { businessId: 'botfab',  name: 'Unit M4',       title: ['Line Supervisor', 'Hat Sorumlusu'],     hireCost: 1.5e9,         hue: '#ffd15c' },
  { businessId: 'smelter', name: 'Doran Ash',     title: ['Plasma Warden', 'Plazma Gözcüsü'],      hireCost: 2.5e10,        hue: '#ff5268' },
  { businessId: 'turbine', name: 'Helia Spin',    title: ['Rotor Chief', 'Rotor Şefi'],            hireCost: 4.0e11,        hue: '#5cefff' },
  { businessId: 'grid',    name: 'Volt Mercer',   title: ['Substation Lead', 'Trafo Lideri'],      hireCost: 6.5e12,        hue: '#ffb554' },
  { businessId: 'kiosk',   name: 'Pia Drift',     title: ['Transit Host', 'Transit Görevlisi'],    hireCost: 4.2e8,         hue: '#75e8ff' },
  { businessId: 'maglev',  name: 'Zed Rail',      title: ['Rail Conductor', 'Ray Şefi'],           hireCost: 7.0e9,         hue: '#b47aff' },
  { businessId: 'lounge',  name: 'Aria Velvet',   title: ['Sky Hostess', 'Teras Yöneticisi'],      hireCost: 1.2e11,        hue: '#ff70c7' },
  { businessId: 'relay',   name: 'Echo-12',       title: ['Signal Node', 'Sinyal Düğümü'],         hireCost: 2.0e12,        hue: '#56f5ff' },
  { businessId: 'hangar',  name: 'Soren Wing',    title: ['Flight Chief', 'Uçuş Şefi'],            hireCost: 3.3e13,        hue: '#ffe169' },
  { businessId: 'spire',   name: 'Lyra Crest',    title: ['Terminal Director', 'Terminal Müdürü'], hireCost: 5.5e14,        hue: '#8cf8ff' },
  { businessId: 'moss',    name: 'Fern Pulse',    title: ['Flora Tender', 'Bitki Bakıcısı'],       hireCost: 3.0e10,        hue: '#5effa8' },
  { businessId: 'dome',    name: 'Iris Bloom',    title: ['Bio Curator', 'Biyo Küratör'],          hireCost: 5.0e11,        hue: '#4de8ff' },
  { businessId: 'synth',   name: 'Bee-08',        title: ['Hive Mind', 'Kovan Zekası'],            hireCost: 8.5e12,        hue: '#ffe366' },
  { businessId: 'biolab',  name: 'Dr. Elia Ray',  title: ['Optic Biologist', 'Optik Biyolog'],     hireCost: 1.4e14,        hue: '#c27aff' },
  { businessId: 'canopy',  name: 'Helios Lin',    title: ['Solar Keeper', 'Güneş Bekçisi'],        hireCost: 2.4e15,        hue: '#68ff94' },
  { businessId: 'oasis',   name: 'Gaia Lux',      title: ['Sanctuary Guide', 'Sığınak Rehberi'],   hireCost: 4.0e16,        hue: '#47f7ff' },
  { businessId: 'atrium',  name: 'Nova Lane',     title: ['Atrium Host', 'Avlu Yöneticisi'],       hireCost: 2.4e12,        hue: '#ffd85c' },
  { businessId: 'lift',    name: 'Orbis Two',     title: ['Tether Pilot', 'Asansör Kaptanı'],      hireCost: 4.2e13,        hue: '#78eaff' },
  { businessId: 'mirror',  name: 'Selene Ray',    title: ['Beam Architect', 'Işın Mimarı'],        hireCost: 7.4e14,        hue: '#d585ff' },
  { businessId: 'vault',   name: 'Cipher Zero',   title: ['Vault Warden', 'Kasa Bekçisi'],         hireCost: 1.3e16,        hue: '#5cffbd' },
  { businessId: 'observ',  name: 'Orion Vale',    title: ['Sky Watcher', 'Gökyüzü Gözcüsü'],       hireCost: 2.2e17,        hue: '#ff7fb5' },
  { businessId: 'crown',   name: 'Aurelia Prime', title: ['Tower Sovereign', 'Kule Yöneticisi'],   hireCost: 3.8e18,        hue: '#ffe678' },
]

const rarities: Rarity[] = ['Common', 'Rare', 'Epic', 'Legendary']
export const managers: ManagerDef[] = [
  ...named,
  ...districtManagers.map((m, i) => {
    const r = rarities[Math.min(3, Math.floor((i % 6) / 1.6))]
    const kind: ManagerBonusKind = i % 3 === 0 ? 'income' : i % 3 === 1 ? 'speed' : 'offline'
    const desc: [string, string] =
      kind === 'income'
        ? ['Automates + ×1.7 Business Yield', 'Otomatik + ×1.7 İşletme Geliri']
        : kind === 'speed'
          ? ['Automates + -18% Cycle Time', 'Otomatik + %18 Hızlı Üretim']
          : ['Automates + +15% Offline Bonus', 'Otomatik + +%15 Offline Bonus']
    return {
      ...m,
      id: 'mgr_' + m.businessId,
      rarity: r,
      bonusKind: kind,
      bonusDesc: desc,
      personality: ['Dedicated specialist', 'Uzman yönetici'] as [string, string],
      story: ['Bringing quiet order back to this sector.', 'Bu bölgeye yeniden düzen ve ışık getiriyor.'] as [string, string],
    }
  }),
]

export const talentOptions: { id: ManagerTalent; label: [string, string]; desc: [string, string] }[] = [
  { id: 'offline', label: ['Offline Yield', 'Offline Verim'], desc: ['+25% offline earnings', '+%25 offline gelir'] },
  { id: 'restore', label: ['Restore Speed', 'Restore Hızı'], desc: ['+20% district restore', '+%20 bölge restore'] },
  { id: 'events',  label: ['Event Mastery', 'Olay Bonusu'],  desc: ['+35% city event rewards', '+%35 şehir olayı ödülü'] },
]
