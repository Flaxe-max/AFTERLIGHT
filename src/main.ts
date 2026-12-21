import Phaser from 'phaser'
import { CityScene } from './scenes/CityScene'
import { AudioManager } from './systems/AudioManager'
import { SaveManager } from './systems/SaveManager'
import { AppUI } from './ui/AppUI'
import './styles/afterlight.css'

const app = document.getElementById('app')!
const intro = !SaveManager.get().skipIntro
app.innerHTML = '<div id="game"></div><div id="ui"></div>'
AudioManager.intro(intro)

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
for (const ev of ['pointerdown', 'touchend', 'keydown', 'click']) {
  window.addEventListener(ev, unlock, { capture: true, passive: true })
}
window.addEventListener('contextmenu', e => e.preventDefault())

const cityScene = new CityScene()
let ui: AppUI | undefined

const origCreate = cityScene.create.bind(cityScene)
cityScene.create = () => {
  origCreate()
  ui = new AppUI(cityScene)
  window.setInterval(() => ui?.tickVisuals(0.1), 100)
  window.setInterval(() => SaveManager.persist(), 5000)
}

const game = new Phaser.Game({
  type: Phaser.CANVAS,
  transparent: false,
  parent: 'game',
  scale: { mode: Phaser.Scale.RESIZE, width: '100%', height: '100%' },
  fps: { target: 60, forceSetTimeOut: false },
  scene: [cityScene],
  audio: { noAudio: true },
})
window.addEventListener('resize', () => game.scale.refresh())
window.addEventListener('beforeunload', () => SaveManager.persist())

if (intro) {
  const el = document.getElementById('intro')!
  const finish = () => {
    if (!el.isConnected) return
    el.remove()
    document.body.classList.remove('starting')
    AudioManager.intro(false)
  }
  el.onanimationend = e => {
    if (e.target === el) finish()
  }
  window.setTimeout(finish, 4200)
}
