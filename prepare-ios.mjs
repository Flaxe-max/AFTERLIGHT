import { readFileSync, writeFileSync, existsSync, copyFileSync } from 'node:fs'
import { execFileSync } from 'node:child_process'

if (!existsSync('ios/App/App.xcodeproj')) {
  execFileSync(process.execPath, ['node_modules/@capacitor/cli/bin/capacitor', 'add', 'ios', '--packagemanager', 'SPM'], { stdio: 'inherit' })
}

const base = 'ios/App/App/'
const path = base + 'Info.plist'
const settings = {
  UISupportedInterfaceOrientations: '<array><string>UIInterfaceOrientationPortrait</string></array>',
  'UISupportedInterfaceOrientations~ipad': '<array><string>UIInterfaceOrientationPortrait</string></array>',
  UIRequiresFullScreen: '<true/>',
  UIUserInterfaceStyle: '<string>Dark</string>',
  UIViewControllerBasedStatusBarAppearance: '<false/>',
  UIStatusBarStyle: '<string>UIStatusBarStyleLightContent</string>',
}

let xml = readFileSync(path, 'utf8')
for (const [k, v] of Object.entries(settings)) {
  const entry = '<key>' + k + '</key>\n\t' + v
  const re = new RegExp('<key>' + k + '</key>\\s*(<array>[\\s\\S]*?</array>|<string>[^<]*</string>|<(?:true|false)\\s*/>)')
  xml = re.test(xml) ? xml.replace(re, entry) : xml.replace('</dict>', '\t' + entry + '\n</dict>')
}
writeFileSync(path, xml)

const screen = base + 'Base.lproj/LaunchScreen.storyboard'
if (existsSync(screen)) {
  writeFileSync(
    screen,
    readFileSync(screen, 'utf8')
      .replace(' image="Splash"', '')
      .replace('systemColor="systemBackgroundColor"', 'white="0" alpha="1" colorSpace="custom" customColorSpace="genericGamma22GrayColorSpace"')
  )
}

const iconSrc = 'src/assets/app-icon-1024.png'
const iconDst = base + 'Assets.xcassets/AppIcon.appiconset/AppIcon-512@2x.png'
if (existsSync(iconSrc) && existsSync(base + 'Assets.xcassets/AppIcon.appiconset')) {
  copyFileSync(iconSrc, iconDst)
}
