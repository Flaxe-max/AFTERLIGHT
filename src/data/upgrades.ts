export type UpgradeCategory = 'business' | 'research' | 'qol'

export interface UpgradeDef {
  id: string
  category: UpgradeCategory
  name: [string, string]
  desc: [string, string]
  currency: 'cash' | 'flux'
  baseCost: number
  costStep: number
  maxLevel: number
  persistsOnReboot: boolean
}

export const upgrades: UpgradeDef[] = [
  // Business Upgrades (Temporary per City Reboot, bought with Cash)
  {
    id: 'biz_yield',
    category: 'business',
    name: ['Neon Grid Output', 'Neon Şebeke Çıkışı'],
    desc: ['+45% income for all businesses per rank', 'Kademe başına tüm işletmelere +%45 gelir'],
    currency: 'cash',
    baseCost: 250,
    costStep: 3.6,
    maxLevel: 25,
    persistsOnReboot: false,
  },
  {
    id: 'biz_speed',
    category: 'business',
    name: ['Turbo Conduits', 'Turbo İletkenler'],
    desc: ['-8% production cycle time per rank', 'Kademe başına %8 daha kısa üretim süresi'],
    currency: 'cash',
    baseCost: 600,
    costStep: 4.0,
    maxLevel: 12,
    persistsOnReboot: false,
  },
  {
    id: 'biz_auto',
    category: 'business',
    name: ['Auto-Sync Matrix', 'Oto-Senkron Matrisi'],
    desc: ['+35% automated manager output per rank', 'Kademe başına +%35 yönetici otomasyon geliri'],
    currency: 'cash',
    baseCost: 1500,
    costStep: 4.2,
    maxLevel: 15,
    persistsOnReboot: false,
  },

  // City Research (Permanent across Reboots, bought with Flux Core or Cash)
  {
    id: 'res_global',
    category: 'research',
    name: ['Flux Resonance', 'Flux Rezonansı'],
    desc: ['Permanent ×1.5 all-district income per rank', 'Kalıcı olarak tüm bölgelerde ×1.5 gelir'],
    currency: 'flux',
    baseCost: 2,
    costStep: 2.2,
    maxLevel: 15,
    persistsOnReboot: true,
  },
  {
    id: 'res_offline',
    category: 'research',
    name: ['Deep Sleep Capacitor', 'Uyku Kapasitörü'],
    desc: ['+3h max offline cap (up to 24h) & +25% yield', '+3 saat offline sınırı (24 saate kadar) ve +%25 verim'],
    currency: 'flux',
    baseCost: 3,
    costStep: 2.5,
    maxLevel: 4,
    persistsOnReboot: true,
  },
  {
    id: 'res_start',
    category: 'research',
    name: ['Reboot Seed Capital', 'Başlangıç Sermayesi'],
    desc: ['Start each City Reboot with larger reserve cash', 'Her Reboot sonrası daha yüksek başlangıç parası'],
    currency: 'flux',
    baseCost: 2,
    costStep: 2.4,
    maxLevel: 10,
    persistsOnReboot: true,
  },

  // Quality of Life (Permanent once unlocked!)
  {
    id: 'qol_bulk',
    category: 'qol',
    name: ['Bulk Purchase (x10/x25/MAX)', 'Toplu Alım (x10/x25/MAX)'],
    desc: ['Unlock x10, x25 and MAX upgrade modes', 'x10, x25 ve MAX toplu alım modlarını açar'],
    currency: 'cash',
    baseCost: 1200,
    costStep: 1,
    maxLevel: 1,
    persistsOnReboot: true,
  },
  {
    id: 'qol_autocollect',
    category: 'qol',
    name: ['Smart Auto-Collect', 'Akıllı Oto-Toplama'],
    desc: ['Automatically banks completed cycles smoothly', 'Tamamlanan gelirleri otomatik kasaya aktarır'],
    currency: 'flux',
    baseCost: 4,
    costStep: 1,
    maxLevel: 1,
    persistsOnReboot: true,
  },
  {
    id: 'qol_mgr_all',
    category: 'qol',
    name: ['Executive Suite', 'Toplu Yönetici Yükseltme'],
    desc: ['Unlock Upgrade All Managers + +15% restore bonus', 'Tüm yöneticileri tek tuşla yükselt + %15 restore'],
    currency: 'flux',
    baseCost: 5,
    costStep: 1,
    maxLevel: 1,
    persistsOnReboot: true,
  },
]
