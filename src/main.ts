import Phaser from 'phaser'
import coverUrl from './assets/cover.jpg'
import { CityScene } from './scenes/CityScene'
import { AudioManager } from './systems/AudioManager'
import { Economy } from './systems/Economy'
import { SaveManager, tr } from './systems/SaveManager'
import { AppUI } from './ui/AppUI'
import './styles/afterlight.css'

const app = document.getElementById('app')!
const intro = !SaveManager.get().skipIntro
app.innerHTML = '<div id="game"></div><div id="ui"></div>'
AudioManager.intro(intro)

// Cover artwork loading screen (sits directly under FeWare intro and reveals as intro fades out)
app.insertAdjacentHTML(
  'beforeend',
  `<div id="loader" aria-label="Loading">
    <div class="ld-art" style="background-image:url('${coverUrl}')"></div>
    <div class="ld-scrim"></div>
    <div class="ld-top">
      <small>FEWARE ENGINE</small>
      <h1>AFTER<span>LIGHT</span></h1>
    </div>
    <div class="ld-foot">
      <div class="ld-row"><span id="ld-msg">${tr('Waking the power grid…', 'Şehir şebekesi uyandırılıyor…')}</span><b id="ld-pct">0%</b></div>
      <div class="ld-bar"><i id="ld-fill"></i></div>
      <p class="ld-tip">${tr('Tip: Hire managers to keep earning while you are away.', 'İpucu: Yöneticiler sen yokken bile gelir üretir.')}</p>
    </div>
  </div>`
)

if (intro) {
  document.body.classList.add('starting')
  app.insertAdjacentHTML(
    'beforeend',
    `<div id="intro"><div class="studio">
      <svg viewBox="0 0 86 72" width="76" fill="currentColor"><path d="M16 4h67L72 20H28L17 68H2zm15 23h36L56 43H27z"/></svg>
      <div class="brand">FeWare <b>Engine</b></div><small>PRESENTS</small>
    </div></div>`
  )
}

let jingled = false
function unlock() {
  AudioManager.unlock()
  AudioManager.preloadSfx()
  if (!jingled && document.body.classList.contains('starting')) {
    jingled = true
    AudioManager.play('intro')
  }
}
for (const ev of ['touchstart', 'pointerdown', 'touchend', 'keydown', 'click']) window.addEventListener(ev, unlock, { capture: true, passive: true })
window.addEventListener('contextmenu', e => e.preventDefault())

let sceneReady = false
let coverReady = false
const preImg = new Image()
preImg.onload = preImg.onerror = () => { coverReady = true }
preImg.src = coverUrl

const cityScene = new CityScene()
let ui: AppUI | undefined
cityScene.onReady = () => {
  sceneReady = true
  ui = new AppUI(cityScene)
  ;(window as unknown as Record<string, unknown>).__al = { scene: cityScene, ui, Economy, SaveManager }
  let last = performance.now()
  const loop = (t: number) => {
    const dt = Math.min(0.1, (t - last) / 1000)
    last = t
    ui?.tickVisuals(dt)
    requestAnimationFrame(loop)
  }
  requestAnimationFrame(loop)
  window.setInterval(() => SaveManager.persist(), 5000)
}

const game = new Phaser.Game({
  type: Phaser.CANVAS,
  transparent: false,
  backgroundColor: '#03050c',
  parent: 'game',
  scale: { mode: Phaser.Scale.RESIZE, width: '100%', height: '100%' },
  fps: { target: 60, forceSetTimeOut: false },
  scene: [cityScene],
  audio: { noAudio: true },
})
window.addEventListener('resize', () => game.scale.refresh())
window.addEventListener('beforeunload', () => SaveManager.persist())

function runLoader() {
  const ld = document.getElementById('loader')
  if (!ld) return
  const fill = document.getElementById('ld-fill')
  const pct = document.getElementById('ld-pct')
  const msg = document.getElementById('ld-msg')
  const steps = [
    tr('Waking the power grid…', 'Şehir şebekesi uyandırılıyor…'),
    tr('Tuning city ambience…', 'Şehir atmosferi hazırlanıyor…'),
    tr('Lighting Afterlight Market…', 'Afterlight Pazarı aydınlatılıyor…'),
    tr('Ready', 'Hazır'),
  ]
  const t0 = performance.now()
  const minMs = 1900
  const tick = (now: number) => {
    const elapsed = now - t0
    const timeK = Math.min(1, elapsed / minMs)
    const ready = sceneReady && coverReady
    const p = ready ? timeK : Math.min(0.88, timeK * 0.9)
    const n = Math.round(p * 100)
    if (fill) fill.style.width = n + '%'
    if (pct) pct.textContent = n + '%'
    if (msg) msg.textContent = steps[n < 36 ? 0 : n < 72 ? 1 : n < 100 ? 2 : 3]
    if (ready && timeK >= 1) {
      ld.classList.add('out')
      window.setTimeout(() => ld.remove(), 520)
      return
    }
    requestAnimationFrame(tick)
  }
  requestAnimationFrame(tick)
}

if (intro) {
  const el = document.getElementById('intro')!
  const finish = () => {
    if (!el.isConnected) return
    el.remove()
    document.body.classList.remove('starting')
    AudioManager.intro(false)
    runLoader()
  }
  el.onanimationend = e => { if (e.target === el) finish() }
  window.setTimeout(finish, 4200)
} else {
  runLoader()
}
