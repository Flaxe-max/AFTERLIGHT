export type BusinessCategory = 'street' | 'energy' | 'tech' | 'transit' | 'landmark'

export interface BusinessDef {
  id: string
  district: number
  name: [string, string]
  category: BusinessCategory
  baseCost: number
  growth: number
  baseIncome: number
  cycleSec: number
  iconType: 'cart' | 'coffee' | 'garage' | 'radio' | 'drone' | 'cinema' | 'metro' | 'farm' | 'data' | 'tower'
  accent: string
}

export const businesses: BusinessDef[] = [
  // District 0: Afterlight Market (10 businesses)
  { id: 'lemon',   district: 0, name: ['Neon Lemon Cart', 'Neon Limon Tezgahı'],       category: 'street',   baseCost: 4,            growth: 1.07, baseIncome: 2,            cycleSec: 0.8,  iconType: 'cart',   accent: '#ffe14d' },
  { id: 'coffee',  district: 0, name: ['Street Coffee Node', 'Sokak Kahve Noktası'],    category: 'street',   baseCost: 60,           growth: 1.13, baseIncome: 24,           cycleSec: 2.4,  iconType: 'coffee', accent: '#ff9a4f' },
  { id: 'garage',  district: 0, name: ['Repair Garage', 'Tamir Garajı'],               category: 'transit',  baseCost: 720,          growth: 1.14, baseIncome: 190,          cycleSec: 4.5,  iconType: 'garage', accent: '#56e8ff' },
  { id: 'radio',   district: 0, name: ['Synthwave Radio', 'Synthwave Radyo'],           category: 'tech',     baseCost: 8640,         growth: 1.14, baseIncome: 1450,         cycleSec: 7.5,  iconType: 'radio',  accent: '#d074ff' },
  { id: 'drone',   district: 0, name: ['Drone Delivery Hub', 'Drone Teslimat Üssü'],    category: 'transit',  baseCost: 103680,       growth: 1.15, baseIncome: 11200,        cycleSec: 12,   iconType: 'drone',  accent: '#4cffb8' },
  { id: 'cinema',  district: 0, name: ['Hologram Cinema', 'Hologram Sineması'],         category: 'tech',     baseCost: 1244160,      growth: 1.15, baseIncome: 88000,        cycleSec: 18,   iconType: 'cinema', accent: '#ff66b2' },
  { id: 'metro',   district: 0, name: ['Metro Energy Station', 'Metro Enerji İstasyonu'], category: 'energy', baseCost: 14929920,     growth: 1.15, baseIncome: 690000,       cycleSec: 28,   iconType: 'metro',  accent: '#3eeeff' },
  { id: 'farm',    district: 0, name: ['Rooftop Farm', 'Çatı Bahçesi'],                 category: 'street',   baseCost: 179159040,    growth: 1.15, baseIncome: 5500000,      cycleSec: 40,   iconType: 'farm',   accent: '#6aff7d' },
  { id: 'data',    district: 0, name: ['Cloud Data Center', 'Bulut Veri Merkezi'],      category: 'tech',     baseCost: 2149908480,   growth: 1.15, baseIncome: 44000000,     cycleSec: 55,   iconType: 'data',   accent: '#8992ff' },
  { id: 'tower',   district: 0, name: ['Afterlight Tower', 'Afterlight Kulesi'],        category: 'landmark', baseCost: 25798901760,  growth: 1.16, baseIncome: 380000000,    cycleSec: 75,   iconType: 'tower',  accent: '#ffd85c' },

  // District 1: Neon Harbor (6 businesses)
  { id: 'pier',    district: 1, name: ['Tidal Lantern Pier', 'Fener Rıhtımı'],          category: 'street',   baseCost: 15000,        growth: 1.11, baseIncome: 3200,         cycleSec: 1.4,  iconType: 'cart',   accent: '#4de8ff' },
  { id: 'ferry',   district: 1, name: ['Hydro Ferry Dock', 'Hidro Feribot İskelesi'],   category: 'transit',  baseCost: 240000,       growth: 1.13, baseIncome: 38000,        cycleSec: 4.0,  iconType: 'drone',  accent: '#ffb64f' },
  { id: 'cold',    district: 1, name: ['Cryo Fish Vault', 'Soğuk Depo'],                category: 'tech',     baseCost: 3600000,      growth: 1.14, baseIncome: 420000,       cycleSec: 8.5,  iconType: 'data',   accent: '#7bf5ff' },
  { id: 'wave',    district: 1, name: ['Wave Dynamo Array', 'Dalga Dinamosu'],          category: 'energy',   baseCost: 52000000,     growth: 1.14, baseIncome: 4600000,      cycleSec: 15,   iconType: 'metro',  accent: '#4dffbe' },
  { id: 'beacon',  district: 1, name: ['Holo Lighthouse', 'Holo Deniz Feneri'],         category: 'landmark', baseCost: 750000000,    growth: 1.15, baseIncome: 51000000,     cycleSec: 26,   iconType: 'tower',  accent: '#ffd75e' },
  { id: 'crane',   district: 1, name: ['Sky Freight Gantry', 'Otomatik Yük Vinci'],     category: 'transit',  baseCost: 11000000000,  growth: 1.15, baseIncome: 580000000,    cycleSec: 42,   iconType: 'garage', accent: '#a783ff' },

  // District 2: Industrial Ward (6 businesses)
  { id: 'forge',   district: 2, name: ['Micro-Arc Foundry', 'Mikro Ark Atölyesi'],      category: 'energy',   baseCost: 1200000,      growth: 1.12, baseIncome: 190000,       cycleSec: 1.8,  iconType: 'garage', accent: '#ff9642' },
  { id: 'steam',   district: 2, name: ['Steam Condenser', 'Buhar Yoğuşturucu'],         category: 'energy',   baseCost: 21000000,     growth: 1.13, baseIncome: 2400000,      cycleSec: 5.0,  iconType: 'metro',  accent: '#ff6489' },
  { id: 'botfab',  district: 2, name: ['Servo Assembly Line', 'Servo Montaj Hattı'],    category: 'tech',     baseCost: 340000000,    growth: 1.14, baseIncome: 29000000,     cycleSec: 10,   iconType: 'drone',  accent: '#ffd15c' },
  { id: 'smelter', district: 2, name: ['Plasma Smelter', 'Plazma İzabe'],               category: 'energy',   baseCost: 5800000000,   growth: 1.14, baseIncome: 350000000,    cycleSec: 18,   iconType: 'data',   accent: '#ff5268' },
  { id: 'turbine', district: 2, name: ['Core Turbine Hall', 'Ana Türbin Salonu'],       category: 'energy',   baseCost: 92000000000,  growth: 1.15, baseIncome: 4300000000,   cycleSec: 32,   iconType: 'tower',  accent: '#5cefff' },
  { id: 'grid',    district: 2, name: ['Substation Nexus', 'Trafo Merkezi'],            category: 'landmark', baseCost: 1500000000000,growth: 1.15, baseIncome: 52000000000,  cycleSec: 50,   iconType: 'radio',  accent: '#ffb554' },

  // District 3: Skyrail District (6 businesses)
  { id: 'kiosk',   district: 3, name: ['Platform Ticket Node', 'Peron Bilet Noktası'],  category: 'transit',  baseCost: 85000000,     growth: 1.12, baseIncome: 11000000,     cycleSec: 2.0,  iconType: 'coffee', accent: '#75e8ff' },
  { id: 'maglev',  district: 3, name: ['Maglev Shuttle Bay', 'Maglev Peronu'],          category: 'transit',  baseCost: 1500000000,   growth: 1.13, baseIncome: 145000000,    cycleSec: 6.0,  iconType: 'drone',  accent: '#b47aff' },
  { id: 'lounge',  district: 3, name: ['Skydeck Lounge', 'Gökyüzü Terası'],             category: 'street',   baseCost: 26000000000,  growth: 1.14, baseIncome: 1850000000,   cycleSec: 12,   iconType: 'cinema', accent: '#ff70c7' },
  { id: 'relay',   district: 3, name: ['Airspace Relay', 'Hava Sahası Rölesi'],         category: 'tech',     baseCost: 440000000000, growth: 1.14, baseIncome: 24000000000,  cycleSec: 22,   iconType: 'radio',  accent: '#56f5ff' },
  { id: 'hangar',  district: 3, name: ['Cloudliner Hangar', 'Bulut Gemisi Hangarı'],    category: 'transit',  baseCost: 7200000000000,growth: 1.15, baseIncome: 310000000000, cycleSec: 36,   iconType: 'garage', accent: '#ffe169' },
  { id: 'spire',   district: 3, name: ['Zenith Sky Terminal', 'Zenit Gök Terminali'],   category: 'landmark', baseCost: 1.2e14,         growth: 1.15, baseIncome: 4.1e12,       cycleSec: 56,   iconType: 'tower',  accent: '#8cf8ff' },

  // District 4: Digital Garden (6 businesses)
  { id: 'moss',    district: 4, name: ['Lumen Moss Beds', 'Işıltılı Yosun Tarlası'],    category: 'street',   baseCost: 6.5e9,          growth: 1.12, baseIncome: 820000000,    cycleSec: 2.2,  iconType: 'farm',   accent: '#5effa8' },
  { id: 'dome',    district: 4, name: ['Hydroponic Dome', 'Hidroponik Kubbe'],          category: 'street',   baseCost: 1.1e11,         growth: 1.13, baseIncome: 1.1e10,       cycleSec: 6.5,  iconType: 'farm',   accent: '#4de8ff' },
  { id: 'synth',   district: 4, name: ['Pollen Drone Hive', 'Polen Drone Kovanı'],      category: 'transit',  baseCost: 1.9e12,         growth: 1.14, baseIncome: 1.45e11,      cycleSec: 13,   iconType: 'drone',  accent: '#ffe366' },
  { id: 'biolab',  district: 4, name: ['Bio-Optic Lab', 'Biyo-Optik Laboratuvar'],      category: 'tech',     baseCost: 3.2e13,         growth: 1.14, baseIncome: 1.95e12,      cycleSec: 24,   iconType: 'data',   accent: '#c27aff' },
  { id: 'canopy',  district: 4, name: ['Solar Canopy Array', 'Güneş Gölgelik Ağı'],     category: 'energy',   baseCost: 5.5e14,         growth: 1.15, baseIncome: 2.6e13,       cycleSec: 38,   iconType: 'metro',  accent: '#68ff94' },
  { id: 'oasis',   district: 4, name: ['Aurora Sanctuary', 'Aurora Sığınağı'],          category: 'landmark', baseCost: 9.4e15,         growth: 1.15, baseIncome: 3.5e14,       cycleSec: 60,   iconType: 'tower',  accent: '#47f7ff' },

  // District 5: Moonline Tower (6 businesses)
  { id: 'atrium',  district: 5, name: ['Starlight Atrium', 'Yıldız Işığı Avlusu'],      category: 'street',   baseCost: 5.2e11,         growth: 1.13, baseIncome: 6.4e10,       cycleSec: 2.5,  iconType: 'coffee', accent: '#ffd85c' },
  { id: 'lift',    district: 5, name: ['Orbital Tether Lift', 'Yörünge Asansörü'],      category: 'transit',  baseCost: 9.0e12,         growth: 1.14, baseIncome: 8.6e11,       cycleSec: 7.5,  iconType: 'metro',  accent: '#78eaff' },
  { id: 'mirror',  district: 5, name: ['Lunar Beam Array', 'Ay Işını Dizisi'],          category: 'energy',   baseCost: 1.6e14,         growth: 1.14, baseIncome: 1.15e13,      cycleSec: 15,   iconType: 'radio',  accent: '#d585ff' },
  { id: 'vault',   district: 5, name: ['Quantum Archive', 'Kuantum Arşivi'],            category: 'tech',     baseCost: 2.8e15,         growth: 1.15, baseIncome: 1.55e14,      cycleSec: 27,   iconType: 'data',   accent: '#5cffbd' },
  { id: 'observ',  district: 5, name: ['Horizon Observatory', 'Ufuk Gözlemevi'],        category: 'tech',     baseCost: 4.8e16,         growth: 1.15, baseIncome: 2.1e15,       cycleSec: 44,   iconType: 'cinema', accent: '#ff7fb5' },
  { id: 'crown',   district: 5, name: ['Moonline Crown Core', 'Ay Işığı Çekirdeği'],    category: 'landmark', baseCost: 8.5e17,         growth: 1.16, baseIncome: 3.0e16,       cycleSec: 65,   iconType: 'tower',  accent: '#ffe678' },
]
