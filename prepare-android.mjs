import { readFileSync, writeFileSync, existsSync, copyFileSync, readdirSync, mkdirSync } from 'node:fs'
import { execFileSync } from 'node:child_process'

if (!existsSync('android/app/build.gradle')) {
  execFileSync(process.execPath, ['node_modules/@capacitor/cli/bin/capacitor', 'add', 'android'], { stdio: 'inherit' })
}

const mainDir = 'android/app/src/main/'
const manifestPath = mainDir + 'AndroidManifest.xml'
if (existsSync(manifestPath)) {
  let xml = readFileSync(manifestPath, 'utf8')
  if (!xml.includes('android:screenOrientation=')) {
    xml = xml.replace(/<activity\b([^>]*android:name="[^"]*MainActivity")/, '<activity$1\n            android:screenOrientation="portrait"')
    writeFileSync(manifestPath, xml)
  }
}

const resDir = mainDir + 'res/'
const iconSrc = 'src/assets/app-icon-1024.png'
if (existsSync(iconSrc) && existsSync(resDir)) {
  const drawableDir = resDir + 'drawable/'
  mkdirSync(drawableDir, { recursive: true })
  copyFileSync(iconSrc, drawableDir + 'ic_launcher_full.png')

  for (const entry of readdirSync(resDir)) {
    if (entry.startsWith('mipmap-') && !entry.includes('anydpi')) {
      const dir = resDir + entry + '/'
      for (const name of ['ic_launcher.png', 'ic_launcher_round.png', 'ic_launcher_foreground.png']) {
        if (existsSync(dir + name)) copyFileSync(iconSrc, dir + name)
      }
    }
  }

  const anydpi = resDir + 'mipmap-anydpi-v26/'
  if (existsSync(anydpi)) {
    const adaptive = `<?xml version="1.0" encoding="utf-8"?>
<adaptive-icon xmlns:android="http://schemas.android.com/apk/res/android">
    <background android:drawable="@color/ic_launcher_background"/>
    <foreground android:drawable="@drawable/ic_launcher_full"/>
</adaptive-icon>
`
    writeFileSync(anydpi + 'ic_launcher.xml', adaptive)
    writeFileSync(anydpi + 'ic_launcher_round.xml', adaptive)
  }

  const bgXml = resDir + 'values/ic_launcher_background.xml'
  if (existsSync(bgXml)) {
    writeFileSync(bgXml, `<?xml version="1.0" encoding="utf-8"?>\n<resources>\n    <color name="ic_launcher_background">#050712</color>\n</resources>\n`)
  }
}

const colorsPath = resDir + 'values/colors.xml'
if (existsSync(colorsPath)) {
  writeFileSync(
    colorsPath,
    `<?xml version="1.0" encoding="utf-8"?>
<resources>
    <color name="colorPrimary">#050712</color>
    <color name="colorPrimaryDark">#03050c</color>
    <color name="colorAccent">#3ef6ff</color>
</resources>
`
  )
}
