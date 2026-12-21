export type CosmeticKind = 'avatar' | 'theme' | 'skin' | 'bg' | 'particle' | 'drone' | 'sound'

export interface CosmeticDef {
  id: string
  kind: CosmeticKind
  name: [string, string]
  unlockHint: [string, string]
  color: string
  fluxCost?: number
}

export const cosmetics: CosmeticDef[] = [
  { id: 'av_founder',  kind: 'avatar',   name: ['FeWare Founder', 'FeWare Kurucu'],         unlockHint: ['Starter Badge', 'Başlangıç Rozeti'],             color: '#3ef6ff' },
  { id: 'av_arch',     kind: 'avatar',   name: ['The Archivist Emblem', 'Arşivci Amblemi'], unlockHint: ['First City Reboot', 'İlk City Reboot'],           color: '#ffd85c' },
  { id: 'thm_cyber',   kind: 'theme',    name: ['Midnight Cyan', 'Gece Mavisi'],            unlockHint: ['Starter Theme', 'Başlangıç Teması'],             color: '#3ef6ff' },
  { id: 'thm_amber',   kind: 'theme',    name: ['Solar Amber', 'Güneş Kehribarı'],          unlockHint: ['Restore District 1', '1. Bölgeyi Restore Et'],   color: '#ffb54a', fluxCost: 3 },
  { id: 'thm_violet',  kind: 'theme',    name: ['Deep Horizon', 'Derin Ufuk'],              unlockHint: ['Restore 3 Districts', '3 Bölge Restore Et'],     color: '#b47aff', fluxCost: 6 },
  { id: 'skn_chrome',  kind: 'skin',     name: ['Neon Chrome Facades', 'Neon Krom Cephe'],  unlockHint: ['Hire 5 Managers', '5 Yönetici İşe Al'],          color: '#7ef8ff', fluxCost: 2 },
  { id: 'bg_skyline',  kind: 'bg',       name: ['Starlight Skyline', 'Yıldız Silüeti'],     unlockHint: ['Unlock Skyrail', 'Gökrayı Bölgesini Aç'],        color: '#a783ff', fluxCost: 4 },
  { id: 'pt_prism',    kind: 'particle', name: ['Prism Cash Sparks', 'Prizma Kıvılcımlar'], unlockHint: ['Reach $1M/sec', '$1M/sn Gelire Ulaş'],           color: '#4dffbe', fluxCost: 3 },
  { id: 'dr_stealth',  kind: 'drone',    name: ['Valkyrie Cruisers', 'Valkyrie Araçları'],  unlockHint: ['Reach Lv 25 Business', 'İşletme Lv 25 Yap'],     color: '#ff66b2', fluxCost: 2 },
  { id: 'snd_lofi',    kind: 'sound',    name: ['Moonline Echo Pack', 'Ay Işığı Ambiyansı'],unlockHint: ['Complete 5 Quests', '5 Görev Tamamla'],          color: '#ffd85c', fluxCost: 3 },
]

export interface QuestDef {
  id: string
  name: [string, string]
  rewardFlux: number
  checkKey: 'first_mgr' | 'lv25' | 'restore1' | 'offline1000' | 'auto5' | 'reboot1' | 'full_light' | 'rate1m'
}

export const quests: QuestDef[] = [
  { id: 'q_mgr1',      name: ['Hire your first manager', 'İlk yöneticini işe al'],                 rewardFlux: 1, checkKey: 'first_mgr' },
  { id: 'q_lv25',      name: ['Level a business to 25', 'Bir işletmeyi seviye 25 yap'],            rewardFlux: 2, checkKey: 'lv25' },
  { id: 'q_auto5',     name: ['Automate 5 businesses at once', 'Aynı anda 5 işletmeyi otomatikleştir'], rewardFlux: 2, checkKey: 'auto5' },
  { id: 'q_restore1',  name: ['Restore your first district', 'İlk bölgeyi restore et'],             rewardFlux: 3, checkKey: 'restore1' },
  { id: 'q_off1000',   name: ['Accumulate 1000s offline time', '1000 saniye offline gelir biriktir'], rewardFlux: 2, checkKey: 'offline1000' },
  { id: 'q_rate1m',    name: ['Reach 1M cash / sec', '1 milyon gelir / saniye seviyesine ulaş'],   rewardFlux: 4, checkKey: 'rate1m' },
  { id: 'q_reboot1',   name: ['Perform your first City Reboot', 'İlk City Reboot’u yap'],           rewardFlux: 5, checkKey: 'reboot1' },
  { id: 'q_full_light',name: ['Fully illuminate a district (100%)', 'Bir bölgeyi tamamen ışıklandır (%100)'], rewardFlux: 5, checkKey: 'full_light' },
]
