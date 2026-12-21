export interface DistrictDef {
  id: string
  index: number
  name: [string, string]
  subtitle: [string, string]
  unlockCost: number
  restoreTarget: number // total business levels needed for 100% restore
  bonusDesc: [string, string]
  bonusMult: number // permanent multiplier upon restore
  palette: { bg: string; sky: string; accent: string; secondary: string; glow: string }
}

export const districts: DistrictDef[] = [
  {
    id: 'market',
    index: 0,
    name: ['Afterlight Market', 'Afterlight Pazarı'],
    subtitle: ['Lower Neon Alleyways', 'Alt Neon Sokakları'],
    unlockCost: 0,
    restoreTarget: 150,
    bonusDesc: ['+25% All District Income', '+25% Tüm Bölge Geliri'],
    bonusMult: 1.25,
    palette: { bg: '#070b1a', sky: '#18143b', accent: '#3ef6ff', secondary: '#a46bff', glow: '#32faff' },
  },
  {
    id: 'harbor',
    index: 1,
    name: ['Neon Harbor', 'Neon Limanı'],
    subtitle: ['Tidal Freight Piers', 'Kıyı Yük Rıhtımları'],
    unlockCost: 250000,
    restoreTarget: 220,
    bonusDesc: ['+35% Manager Speed', '+35% Yönetici Hızı'],
    bonusMult: 1.35,
    palette: { bg: '#05101f', sky: '#102848', accent: '#35d8ff', secondary: '#ffb54a', glow: '#40e8ff' },
  },
  {
    id: 'industrial',
    index: 2,
    name: ['Industrial Ward', 'Sanayi Bölgesi'],
    subtitle: ['Foundry & Synth Turbines', 'Dökümhane ve Türbinler'],
    unlockCost: 18000000,
    restoreTarget: 280,
    bonusDesc: ['+45% Upgrade Value', '+45% Yükseltme Gücü'],
    bonusMult: 1.45,
    palette: { bg: '#140914', sky: '#2d1424', accent: '#ff9d42', secondary: '#ff4f8b', glow: '#ff9a3b' },
  },
  {
    id: 'skyrail',
    index: 3,
    name: ['Skyrail District', 'Gökrayı Bölgesi'],
    subtitle: ['Elevated Transit Spires', 'Yüksek Transit Kuleleri'],
    unlockCost: 1200000000,
    restoreTarget: 340,
    bonusDesc: ['+50% Offline Duration & Yield', '+50% Offline Süre ve Verim'],
    bonusMult: 1.5,
    palette: { bg: '#081024', sky: '#1d2754', accent: '#75e8ff', secondary: '#d178ff', glow: '#8ef5ff' },
  },
  {
    id: 'garden',
    index: 4,
    name: ['Digital Garden', 'Dijital Bahçe'],
    subtitle: ['Bio-Synth Terraces', 'Biyo-Sentetik Teraslar'],
    unlockCost: 90000000000,
    restoreTarget: 400,
    bonusDesc: ['+65% All Business Yield', '+65% Tüm İşletme Geliri'],
    bonusMult: 1.65,
    palette: { bg: '#051414', sky: '#0e2d2c', accent: '#4dffab', secondary: '#3ee4ff', glow: '#5affb5' },
  },
  {
    id: 'moonline',
    index: 5,
    name: ['Moonline Tower', 'Ay Işığı Kulesi'],
    subtitle: ['Orbital Spire Crown', 'Yörünge Kulesi Zirvesi'],
    unlockCost: 8500000000000,
    restoreTarget: 480,
    bonusDesc: ['+100% Flux Core Gain', '+100% Flux Çekirdeği Kazancı'],
    bonusMult: 2.0,
    palette: { bg: '#0b0618', sky: '#24113d', accent: '#ffcf5c', secondary: '#a475ff', glow: '#ffd977' },
  },
]
