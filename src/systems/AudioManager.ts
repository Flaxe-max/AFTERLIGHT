import { SaveManager } from './SaveManager'

import mp3Intro from '../assets/audio/feware-intro.mp3'
import mp3Menu from '../assets/audio/menu-chill.mp3'
import mp3D0 from '../assets/audio/dist-0.mp3'
import mp3D1 from '../assets/audio/dist-1.mp3'
import mp3D2 from '../assets/audio/dist-2.mp3'
import mp3D3 from '../assets/audio/dist-3.mp3'
import mp3D4 from '../assets/audio/dist-4.mp3'
import mp3D5 from '../assets/audio/dist-5.mp3'

import mp3Coin from '../assets/audio/coin.mp3'
import mp3Unlock from '../assets/audio/unlock.mp3'
import mp3Hire from '../assets/audio/hire.mp3'
import mp3Upgrade from '../assets/audio/upgrade.mp3'
import mp3Reboot from '../assets/audio/reboot.mp3'
import mp3Offline from '../assets/audio/offline.mp3'
import mp3Restore from '../assets/audio/restore.mp3'
import mp3Click from '../assets/audio/click.mp3'
import mp3Panel from '../assets/audio/panel.mp3'

export type MusicKey = 'menu' | 'dist0' | 'dist1' | 'dist2' | 'dist3' | 'dist4' | 'dist5'
export type SfxKey = 'intro' | 'coin' | 'unlock' | 'hire' | 'upgrade' | 'reboot' | 'offline' | 'restore' | 'click' | 'panel'

const musicUrls: Record<MusicKey, string> = {
  menu: mp3Menu,
  dist0: mp3D0,
  dist1: mp3D1,
  dist2: mp3D2,
  dist3: mp3D3,
  dist4: mp3D4,
  dist5: mp3D5,
}

const sfxUrls: Record<SfxKey, string> = {
  intro: mp3Intro,
  coin: mp3Coin,
  unlock: mp3Unlock,
  hire: mp3Hire,
  upgrade: mp3Upgrade,
  reboot: mp3Reboot,
  offline: mp3Offline,
  restore: mp3Restore,
  click: mp3Click,
  panel: mp3Panel,
}

export class AudioManager {
  private static ctx?: AudioContext
  private static master: GainNode
  private static musicBus: GainNode
  private static sfxBus: GainNode
  private static buffers = new Map<string, AudioBuffer>()
  private static loading = new Set<string>()
  private static activeMusic: MusicKey = 'menu'
  private static currentSrc?: { key: MusicKey; src: AudioBufferSourceNode; gain: GainNode }
  private static silentIntro = false

  static unlock() {
    try {
      if (!this.ctx) {
        const c = (this.ctx = new AudioContext())
        this.master = c.createGain()
        const limiter = c.createDynamicsCompressor()
        this.master.connect(limiter).connect(c.destination)
        this.musicBus = c.createGain()
        this.sfxBus = c.createGain()
        this.musicBus.connect(this.master)
        this.sfxBus.connect(this.master)
        this.mix(true)
        this.lazyLoad('sfx:intro', sfxUrls.intro)
        this.lazyLoad('music:' + this.activeMusic, musicUrls[this.activeMusic])
        document.addEventListener('visibilitychange', () => {
          if (document.hidden) void c.suspend().catch(() => {})
          else void c.resume().catch(() => {})
        })
      }
      if (this.ctx.state !== 'running') {
        void this.ctx.resume().then(() => this.ensureMusic()).catch(() => {})
      } else {
        this.ensureMusic()
      }
    } catch {
      /* Audio restricted */
    }
  }

  private static async lazyLoad(id: string, url: string) {
    if (!this.ctx || this.buffers.has(id) || this.loading.has(id)) return
    this.loading.add(id)
    try {
      const r = await fetch(url)
      if (!r.ok) return
      const buf = await this.ctx.decodeAudioData(await r.arrayBuffer())
      this.buffers.set(id, buf)
      if (id === 'music:' + this.activeMusic) this.ensureMusic()
    } catch {
      /* Offline / file:// fallback */
    } finally {
      this.loading.delete(id)
    }
  }

  static preloadSfx() {
    for (const [k, url] of Object.entries(sfxUrls)) void this.lazyLoad('sfx:' + k, url)
  }

  static mix(snap = false) {
    const c = this.ctx
    if (!c) return
    const s = SaveManager.get()
    const t = c.currentTime
    const set = (p: AudioParam, v: number, tau = 0.03) => (snap ? p.setValueAtTime(v, t) : p.setTargetAtTime(v, t, tau))
    set(this.master.gain, s.master / 100)
    set(this.musicBus.gain, !this.silentIntro && s.music ? s.musicLevel / 100 : 0, 0.08)
    set(this.sfxBus.gain, s.sfx ? s.effectsLevel / 100 : 0)
  }

  static intro(active: boolean) {
    this.silentIntro = active
    this.mix()
  }

  static setMusic(key: MusicKey) {
    if (this.activeMusic !== key) {
      this.activeMusic = key
      void this.lazyLoad('music:' + key, musicUrls[key])
      this.ensureMusic()
    }
    this.mix()
  }

  private static ensureMusic() {
    const c = this.ctx
    if (!c || c.state !== 'running' || this.silentIntro || !SaveManager.get().music) return
    if (this.currentSrc?.key === this.activeMusic) return
    const buf = this.buffers.get('music:' + this.activeMusic)
    if (!buf) {
      void this.lazyLoad('music:' + this.activeMusic, musicUrls[this.activeMusic])
      return
    }
    const t = c.currentTime
    if (this.currentSrc) {
      const old = this.currentSrc
      old.gain.gain.setTargetAtTime(0, t, 0.25)
      window.setTimeout(() => {
        try { old.src.stop() } catch {}
      }, 750)
    }
    const src = c.createBufferSource()
    src.buffer = buf
    src.loop = true
    const g = c.createGain()
    g.gain.setValueAtTime(0.001, t)
    g.gain.setTargetAtTime(1, t, 0.35)
    src.connect(g).connect(this.musicBus)
    src.start(0)
    this.currentSrc = { key: this.activeMusic, src, gain: g }
  }

  static play(k: SfxKey) {
    if (!this.ctx || !SaveManager.get().sfx) return
    const buf = this.buffers.get('sfx:' + k)
    if (buf) {
      const src = this.ctx.createBufferSource()
      src.buffer = buf
      src.playbackRate.value = k === 'intro' || k === 'reboot' || k === 'restore' ? 1 : 0.95 + Math.random() * 0.1
      src.connect(this.sfxBus)
      src.start(this.ctx.currentTime)
      return
    }
    void this.lazyLoad('sfx:' + k, sfxUrls[k])
    // Soft fallback chime while buffer loads
    const c = this.ctx
    const o = c.createOscillator()
    const g = c.createGain()
    o.type = 'triangle'
    o.frequency.setValueAtTime(k === 'click' ? 620 : 520, c.currentTime)
    g.gain.setValueAtTime(0.07, c.currentTime)
    g.gain.exponentialRampToValueAtTime(0.0001, c.currentTime + 0.12)
    o.connect(g).connect(this.sfxBus)
    o.start()
    o.stop(c.currentTime + 0.13)
  }
}
