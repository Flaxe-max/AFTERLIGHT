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

export interface DecorationDef {
  id: string
  name: [string, string]
  desc: [string, string]
  costCash: number
  repGain: number
  color: string
}

export const decorations: DecorationDef[] = [
  { id: 'dec_lanterns', name: ['Street Neon Arches', 'Sokak Neon Kemerleri'], desc: ['Illuminates street walkways (+15 Rep)', 'Sokak yürüyüş yollarını aydınlatır (+15 İtibar)'], costCash: 180, repGain: 15, color: '#3ef6ff' },
  { id: 'dec_trees',    name: ['Lumen Canopy Trees', 'Işıltılı Ağaçlar'],     desc: ['Glowing bioluminescent street flora (+25 Rep)', 'Işıldayan sokak ağaçları (+25 İtibar)'], costCash: 2500, repGain: 25, color: '#4dffab' },
  { id: 'dec_holo',     name: ['Hologram Sky Signs', 'Hologram Gökyüzü Panosu'], desc: ['Adds floating district banners (+40 Rep)', 'Gökyüzü hologram tabelaları ekler (+40 İtibar)'], costCash: 32000, repGain: 40, color: '#c47bff' },
  { id: 'dec_fountain', name: ['Prism Light Plaza', 'Prizma Işık Meydanı'],    desc: ['Reflective civic light sculpture (+70 Rep)', 'Şehir ışık heykeli kurar (+70 İtibar)'], costCash: 450000, repGain: 70, color: '#ffd85c' },
]

export interface CityGoalDef {
  id: string
  name: [string, string]
  hint: [string, string]
  rewardFlux: number
  rewardRep: number
}

export const cityGoals: CityGoalDef[] = [
  { id: 'g_market_light', name: ['Illuminate the Market', 'Pazarı Tamamen Aydınlat'],      hint: ['Reach 100% Restoration in Afterlight Market', 'Afterlight Pazarında %100 restorasyona ulaş'], rewardFlux: 3, rewardRep: 35 },
  { id: 'g_night_train',  name: ['Start the First Night Train', 'İlk Gece Trenini Çalıştır'], hint: ['Unlock Metro Energy Station', 'Metro Enerji İstasyonunu aç'],                               rewardFlux: 2, rewardRep: 25 },
  { id: 'g_lost_bots',    name: ['Find & Repair Lost Drones', 'Kayıp Droneları Onar'],      hint: ['Resolve 3 city events in the skyline', 'Şehirdeki 3 olayı çöz'],                            rewardFlux: 2, rewardRep: 30 },
  { id: 'g_biz_chain',    name: ['Build a Business Chain', 'Bir İşletme Zincirini Tamamla'], hint: ['Own 6 active businesses in one district', 'Bir bölgede 6 işletme aç'],                        rewardFlux: 2, rewardRep: 20 },
  { id: 'g_mgr_story',    name: ['Unlock a Manager Story', 'Bir Yöneticinin Hikayesini Aç'], hint: ['Hire & specialize a manager with a talent', 'Bir yönetici tutup uzmanlık seç'],              rewardFlux: 1, rewardRep: 20 },
  { id: 'g_rooftop',      name: ['Discover Rooftop Flora', 'Gizli Çatı Bahçesini Keşfet'],   hint: ['Unlock Rooftop Farm above the neon alleys', 'Neon sokakların üstünde Çatı Bahçesini aç'],   rewardFlux: 2, rewardRep: 25 },
  { id: 'g_tower_power',  name: ['Power Afterlight Tower', 'Afterlight Kulesine Enerji Ver'],hint: ['Unlock Afterlight Tower in District 1', '1. bölgede Afterlight Kulesini aç'],              rewardFlux: 4, rewardRep: 50 },
  { id: 'g_restore_any',  name: ['Restore a District Sector', 'Bir Şehir Bölgesini Restore Et'],hint: ['Unlock a 2nd city district', '2. şehir bölgesinin kilidini aç'],                         rewardFlux: 3, rewardRep: 40 },
]
