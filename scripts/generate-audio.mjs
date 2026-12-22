import { execFileSync } from 'node:child_process'
import { mkdirSync, unlinkSync, writeFileSync, statSync } from 'node:fs'
import { join } from 'node:path'

const OUT_DIR = join(process.cwd(), 'src', 'assets', 'audio')
mkdirSync(OUT_DIR, { recursive: true })
const SR = 44100

function writeWav(path, left, right) {
  const n = left.length
  const buf = Buffer.alloc(44 + n * 4)
  buf.write('RIFF', 0)
  buf.writeUInt32LE(36 + n * 4, 4)
  buf.write('WAVEfmt ', 8)
  buf.writeUInt32LE(16, 16)
  buf.writeUInt16LE(1, 20)
  buf.writeUInt16LE(2, 22)
  buf.writeUInt32LE(SR, 24)
  buf.writeUInt32LE(SR * 4, 28)
  buf.writeUInt16LE(4, 32)
  buf.writeUInt16LE(16, 34)
  buf.write('data', 36)
  buf.writeUInt32LE(n * 4, 40)
  let peak = 0
  for (let i = 0; i < n; i++) {
    const a = Math.abs(left[i]), b = Math.abs(right[i])
    if (a > peak) peak = a
    if (b > peak) peak = b
  }
  const scale = peak > 0.001 ? 0.88 / peak : 1
  for (let i = 0; i < n; i++) {
    const l = Math.max(-1, Math.min(1, Math.tanh(left[i] * scale * 1.15)))
    const r = Math.max(-1, Math.min(1, Math.tanh(right[i] * scale * 1.15)))
    buf.writeInt16LE(Math.round(l * 32767), 44 + i * 4)
    buf.writeInt16LE(Math.round(r * 32767), 44 + i * 4 + 2)
  }
  writeFileSync(path, buf)
}

const pending = []
function addJob(name, left, right) {
  writeWav(join(OUT_DIR, name + '.wav'), left, right)
  pending.push(name)
}

const midiHz = m => 440 * Math.pow(2, (m - 69) / 12)
const tri = p => 1 - 4 * Math.abs(Math.round(p - 0.25) - (p - 0.25))
const saw = p => 2 * (p - Math.floor(p + 0.5))
const sqr = p => (p - Math.floor(p) < 0.5 ? 1 : -1)

let seed = 1337
const rand = () => { seed = (seed * 16807) % 2147483647; return (seed - 1) / 2147483646 }

function padVoice(L, R, startSec, durSec, freq, amp, wave = 'sine', pan = 0, attack = 0.2, cutoff = 0.35, glideTo = 0) {
  const s0 = Math.max(0, Math.floor(startSec * SR))
  const len = Math.floor(durSec * SR)
  const s1 = Math.min(L.length, s0 + len)
  const pL = amp * Math.cos((pan + 1) * Math.PI * 0.25)
  const pR = amp * Math.sin((pan + 1) * Math.PI * 0.25)
  let ph1 = 0, ph2 = 0.19, lp1 = 0, lp2 = 0
  for (let i = s0; i < s1; i++) {
    const t = (i - s0) / SR
    const u = t / durSec
    const env = (t < attack ? t / attack : 1) * Math.pow(1 - u, 1.15)
    const f = glideTo > 0 ? freq * Math.pow(glideTo / freq, u) : freq
    ph1 += f / SR
    ph2 += (f * 1.004) / SR
    const w1 = wave === 'saw' ? saw(ph1) : wave === 'tri' ? tri(ph1) : wave === 'sqr' ? sqr(ph1) : Math.sin(ph1 * Math.PI * 2)
    const w2 = wave === 'saw' ? saw(ph2) : wave === 'tri' ? tri(ph2) : wave === 'sqr' ? sqr(ph2) : Math.sin(ph2 * Math.PI * 2)
    const alpha = Math.max(0.02, Math.min(0.95, cutoff * (1 - u * 0.35)))
    lp1 += alpha * (w1 - lp1)
    lp2 += alpha * (w2 - lp2)
    L[i] += lp1 * env * pL
    R[i] += lp2 * env * pR
  }
}

function bellLead(L, R, startSec, durSec, freq, amp, pan = 0) {
  padVoice(L, R, startSec, durSec, freq, amp, 'sine', pan, 0.008, 0.9)
  padVoice(L, R, startSec, durSec * 0.65, freq * 2, amp * 0.35, 'tri', -pan * 0.5, 0.005, 0.85)
  padVoice(L, R, startSec, durSec * 0.35, freq * 3, amp * 0.12, 'sine', pan * 0.7, 0.004, 0.9)
}

function softKick(L, R, startSec, amp = 0.42, punch = 95) {
  const s0 = Math.max(0, Math.floor(startSec * SR))
  const s1 = Math.min(L.length, s0 + Math.floor(0.28 * SR))
  let ph = 0
  for (let i = s0; i < s1; i++) {
    const t = (i - s0) / SR
    const f = 46 + punch * Math.exp(-t * 28)
    ph += f / SR
    const v = Math.sin(ph * Math.PI * 2) * Math.exp(-t * 9.5) * amp
    L[i] += v; R[i] += v
  }
}

function softHat(L, R, startSec, amp = 0.09, dur = 0.055, pan = 0.2) {
  const s0 = Math.max(0, Math.floor(startSec * SR))
  const s1 = Math.min(L.length, s0 + Math.floor(dur * SR))
  const pL = amp * Math.cos((pan + 1) * Math.PI * 0.25)
  const pR = amp * Math.sin((pan + 1) * Math.PI * 0.25)
  let prev = 0
  for (let i = s0; i < s1; i++) {
    const u = (i - s0) / (s1 - s0)
    const n = rand() * 2 - 1
    const hp = n - prev * 0.82
    prev = n
    const env = Math.pow(1 - u, 2.2)
    L[i] += hp * env * pL
    R[i] += hp * env * pR
  }
}

function softSnare(L, R, startSec, amp = 0.16) {
  softHat(L, R, startSec, amp * 0.9, 0.13, 0)
  padVoice(L, R, startSec, 0.11, 195, amp * 0.8, 'tri', 0, 0.003, 0.65, 115)
}

function buildTheme(name, cfg) {
  const { bpm, bars, rootMidi, prog, chord, arp, melody, padWave, leadWave, bassStyle, drums, hatAmp = 0.07 } = cfg
  const beat = 60 / bpm
  const barDur = beat * 4
  const n = Math.floor(bars * barDur * SR)
  const L = new Float32Array(n), R = new Float32Array(n)

  for (let b = 0; b < bars; b++) {
    const root = rootMidi + prog[b % prog.length]
    const bs = b * barDur

    // Rich stereo chords
    chord.forEach((semi, idx) => {
      padVoice(L, R, bs, barDur * 1.04, midiHz(root + 12 + semi), 0.13, padWave, (idx - 1.5) * 0.45, 0.22, 0.26)
    })

    // Bass groove
    if (bassStyle === 'driving') {
      for (let s = 0; s < 8; s++) {
        padVoice(L, R, bs + s * beat * 0.5, beat * 0.48, midiHz(root - 12 + (s % 4 === 3 ? 7 : 0)), s % 2 === 0 ? 0.28 : 0.19, 'saw', 0, 0.01, 0.28)
      }
    } else if (bassStyle === 'syncopated') {
      for (const [off, semi] of [[0, 0], [0.75, 0], [1.5, 7], [2, 0], [3, 5], [3.5, 3]]) {
        padVoice(L, R, bs + off * beat, beat * 0.55, midiHz(root - 12 + semi), 0.28, 'saw', 0, 0.008, 0.34)
      }
    } else {
      padVoice(L, R, bs, beat * 2.1, midiHz(root - 12), 0.28, 'sine', 0, 0.04, 0.45)
      padVoice(L, R, bs + beat * 2, beat * 2.0, midiHz(root - 12 + (b % 2 ? 7 : 0)), 0.23, 'sine', 0, 0.04, 0.45)
    }

    // Arpeggio layer
    if (arp.length) {
      for (let s = 0; s < 8; s++) {
        const semi = arp[(s + b * 2) % arp.length]
        padVoice(L, R, bs + s * beat * 0.5, beat * 0.65, midiHz(root + 24 + semi), 0.11, 'tri', Math.sin(s * 0.85) * 0.5, 0.01, 0.52)
      }
    }

    // Memorable lead melody (distinct per world)
    const barMel = melody[b % melody.length]
    for (const [step, semi, len] of barMel) {
      const f = midiHz(root + 24 + semi)
      const pan = Math.sin((b * 4 + step) * 0.6) * 0.32
      if (leadWave === 'bell') bellLead(L, R, bs + step * beat * 0.5, len * beat * 0.5, f, 0.22, pan)
      else padVoice(L, R, bs + step * beat * 0.5, len * beat * 0.5, f, 0.21, leadWave, pan, 0.018, 0.62)
    }

    // Drums / rhythm
    if (drums === 'lofi') {
      softKick(L, R, bs, 0.36); softKick(L, R, bs + beat * 2.5, 0.28)
      softSnare(L, R, bs + beat, 0.13); softSnare(L, R, bs + beat * 3, 0.15)
      for (let s = 0; s < 8; s++) softHat(L, R, bs + s * beat * 0.5, s % 2 ? hatAmp * 0.6 : hatAmp, 0.045, s % 2 ? 0.3 : -0.2)
    } else if (drums === 'industrial') {
      for (let k = 0; k < 4; k++) softKick(L, R, bs + k * beat, k % 2 === 0 ? 0.44 : 0.32, 130)
      softSnare(L, R, bs + beat, 0.22); softSnare(L, R, bs + beat * 3, 0.24)
      for (let s = 0; s < 8; s++) softHat(L, R, bs + s * beat * 0.5, hatAmp * 1.2, 0.04, (s % 2 ? 0.35 : -0.35))
    } else if (drums === 'synthwave') {
      softKick(L, R, bs, 0.38); softKick(L, R, bs + beat * 2, 0.34)
      softSnare(L, R, bs + beat, 0.16); softSnare(L, R, bs + beat * 3, 0.17)
      for (let s = 0; s < 8; s++) softHat(L, R, bs + s * beat * 0.5, hatAmp, 0.05, 0.25)
    } else if (drums === 'zen') {
      softKick(L, R, bs, 0.22, 60); softKick(L, R, bs + beat * 2.5, 0.16, 55)
      softHat(L, R, bs + beat * 1.5, 0.04, 0.07, 0.4); softHat(L, R, bs + beat * 3.5, 0.04, 0.07, -0.4)
    } else {
      softKick(L, R, bs, 0.32); softKick(L, R, bs + beat * 2, 0.25)
    }
  }

  const fade = Math.floor(0.03 * SR)
  for (let i = 0; i < fade; i++) {
    const k = i / fade
    L[i] *= k; R[i] *= k; L[n - 1 - i] *= k; R[n - 1 - i] *= k
  }
  addJob(name, L, R)
}

function sting(name, sec, fn) {
  const n = Math.floor(sec * SR)
  const L = new Float32Array(n), R = new Float32Array(n)
  fn(L, R)
  addJob(name, L, R)
}

// FeWare Engine Signature
sting('feware-intro', 4.0, (L, R) => {
  padVoice(L, R, 0.08, 3.6, 55, 0.36, 'sine', 0, 0.35, 0.4, 110)
  ;[62, 69, 74, 79, 81].forEach((m, i) => bellLead(L, R, 0.4 + i * 0.24, 2.5 - i * 0.2, midiHz(m), 0.2, (i - 2) * 0.22))
})

// Main Menu Theme (Warm midnight twilight bells)
buildTheme('menu-chill', {
  bpm: 82, bars: 4, rootMidi: 50, prog: [0, -2, -5, -3], chord: [0, 7, 10, 14],
  arp: [0, 3, 7, 10, 12, 10, 7, 3], padWave: 'saw', leadWave: 'bell', bassStyle: 'warm', drums: 'soft',
  melody: [
    [[0, 12, 3], [3, 10, 2], [5, 7, 3]],
    [[0, 14, 2], [2, 12, 2], [4, 10, 4]],
    [[0, 7, 2], [2, 10, 2], [4, 12, 2], [6, 15, 2]],
    [[0, 14, 4], [4, 12, 4]],
  ],
})

// District 0: Afterlight Market (Cozy lo-fi street groove)
buildTheme('dist-0', {
  bpm: 90, bars: 4, rootMidi: 53, prog: [0, -3, -5, -2], chord: [0, 4, 7, 11],
  arp: [0, 7, 11, 14, 12, 7, 4, 0], padWave: 'tri', leadWave: 'bell', bassStyle: 'warm', drums: 'lofi', hatAmp: 0.08,
  melody: [
    [[0, 12, 2], [2, 14, 1.5], [4, 16, 2.5], [7, 14, 1]],
    [[0, 12, 2], [2, 11, 2], [4, 7, 4]],
    [[0, 9, 2], [2, 12, 2], [4, 14, 2], [6, 16, 2]],
    [[0, 14, 3], [3, 12, 2], [5, 11, 3]],
  ],
})

// District 1: Neon Harbor (Dreamy coastal synthwave)
buildTheme('dist-1', {
  bpm: 86, bars: 4, rootMidi: 52, prog: [0, -4, -2, -5], chord: [0, 3, 7, 10],
  arp: [0, 7, 10, 15, 12, 10, 7, 3], padWave: 'saw', leadWave: 'tri', bassStyle: 'driving', drums: 'synthwave', hatAmp: 0.07,
  melody: [
    [[0, 15, 3], [3, 14, 1], [4, 12, 2], [6, 10, 2]],
    [[0, 12, 4], [4, 7, 4]],
    [[0, 10, 2], [2, 12, 2], [4, 15, 2], [6, 17, 2]],
    [[0, 15, 3], [3, 12, 5]],
  ],
})

// District 2: Industrial Ward (Punchy cyber-industrial rhythm)
buildTheme('dist-2', {
  bpm: 104, bars: 4, rootMidi: 47, prog: [0, 3, -2, 1], chord: [0, 7, 10, 15],
  arp: [0, 7, 12, 10, 7, 3, 0, 7], padWave: 'saw', leadWave: 'saw', bassStyle: 'syncopated', drums: 'industrial', hatAmp: 0.09,
  melody: [
    [[0, 12, 1.5], [2, 12, 1], [3, 15, 2], [6, 14, 2]],
    [[0, 10, 2], [2, 12, 1.5], [4, 7, 3.5]],
    [[0, 12, 1.5], [2, 15, 1.5], [4, 17, 2], [6, 15, 2]],
    [[0, 14, 2], [2, 12, 2], [4, 10, 4]],
  ],
})

// District 3: Skyrail District (Airy uplifting future-glide)
buildTheme('dist-3', {
  bpm: 96, bars: 4, rootMidi: 55, prog: [0, -2, 3, 5], chord: [0, 5, 7, 12],
  arp: [0, 7, 12, 14, 19, 14, 12, 7], padWave: 'tri', leadWave: 'bell', bassStyle: 'driving', drums: 'synthwave', hatAmp: 0.08,
  melody: [
    [[0, 12, 1.5], [2, 14, 1.5], [4, 19, 2.5], [7, 16, 1]],
    [[0, 14, 2], [2, 12, 2], [4, 16, 4]],
    [[0, 19, 2], [2, 16, 2], [4, 14, 2], [6, 12, 2]],
    [[0, 14, 3], [3, 16, 2], [5, 19, 3]],
  ],
})

// District 4: Digital Garden (Serene zen-electronic harp & flute)
buildTheme('dist-4', {
  bpm: 78, bars: 4, rootMidi: 48, prog: [0, -3, -5, -2], chord: [0, 4, 7, 14],
  arp: [0, 4, 7, 12, 16, 12, 7, 4], padWave: 'sine', leadWave: 'sine', bassStyle: 'warm', drums: 'zen',
  melody: [
    [[0, 16, 3], [3, 14, 2], [5, 12, 3]],
    [[0, 19, 4], [4, 16, 4]],
    [[0, 12, 2], [2, 14, 2], [4, 16, 2], [6, 19, 2]],
    [[0, 16, 4], [4, 12, 4]],
  ],
})

// District 5: Moonline Tower (Majestic cinematic finale)
buildTheme('dist-5', {
  bpm: 88, bars: 4, rootMidi: 48, prog: [0, -4, -2, 3], chord: [0, 7, 12, 15],
  arp: [0, 7, 12, 15, 19, 15, 12, 7], padWave: 'saw', leadWave: 'bell', bassStyle: 'driving', drums: 'synthwave', hatAmp: 0.08,
  melody: [
    [[0, 19, 3], [3, 17, 1], [4, 15, 2], [6, 14, 2]],
    [[0, 15, 3], [3, 12, 5]],
    [[0, 14, 2], [2, 15, 2], [4, 19, 2], [6, 22, 2]],
    [[0, 24, 4], [4, 19, 4]],
  ],
})

// SFX
sting('coin', 0.28, (L, R) => {
  padVoice(L, R, 0, 0.14, 1046, 0.26, 'tri', -0.15, 0.005, 0.85)
  padVoice(L, R, 0.065, 0.2, 1568, 0.26, 'tri', 0.15, 0.005, 0.9)
})
sting('unlock', 0.55, (L, R) => {
  ;[523, 659, 784, 1046].forEach((f, i) => bellLead(L, R, i * 0.07, 0.32, f, 0.2, (i - 1.5) * 0.2))
})
sting('hire', 0.45, (L, R) => {
  padVoice(L, R, 0, 0.25, 440, 0.22, 'sine', -0.2, 0.01, 0.75, 660)
  padVoice(L, R, 0.09, 0.32, 660, 0.24, 'tri', 0.2, 0.01, 0.8, 880)
})
sting('upgrade', 0.32, (L, R) => {
  padVoice(L, R, 0, 0.22, 587, 0.24, 'tri', 0, 0.006, 0.85, 880)
})
sting('reboot', 1.4, (L, R) => {
  padVoice(L, R, 0, 1.3, 110, 0.34, 'saw', 0, 0.08, 0.45, 440)
  ;[523, 659, 784, 1046, 1318].forEach((f, i) => bellLead(L, R, 0.2 + i * 0.1, 0.8, f, 0.18, (i - 2) * 0.2))
})
sting('offline', 0.7, (L, R) => {
  ;[440, 554, 659, 880].forEach((f, i) => bellLead(L, R, i * 0.08, 0.42, f, 0.2, (i - 1.5) * 0.25))
})
sting('restore', 1.1, (L, R) => {
  ;[392, 494, 587, 784, 988, 1175].forEach((f, i) => bellLead(L, R, i * 0.08, 0.68, f, 0.2, (i - 2.5) * 0.2))
})
sting('click', 0.09, (L, R) => {
  padVoice(L, R, 0, 0.07, 760, 0.16, 'sine', 0, 0.002, 0.85, 420)
})
sting('panel', 0.22, (L, R) => {
  padVoice(L, R, 0, 0.19, 260, 0.14, 'tri', 0, 0.01, 0.65, 540)
})

const psScript = `
Add-Type -AssemblyName System.Runtime.WindowsRuntime
$asTask = ([System.WindowsRuntimeSystemExtensions].GetMethods() | Where-Object { $_.Name -eq 'AsTask' -and $_.GetParameters().Count -eq 1 -and $_.GetParameters()[0].ParameterType.Name -eq 'IAsyncOperation\`1' })[0]
$asTaskProg = ([System.WindowsRuntimeSystemExtensions].GetMethods() | Where-Object { $_.Name -eq 'AsTask' -and $_.GetParameters().Count -eq 1 -and $_.GetParameters()[0].ParameterType.Name -eq 'IAsyncActionWithProgress\`1' })[0]
function Await($op, $type) { $t = $asTask.MakeGenericMethod($type).Invoke($null, @($op)); $t.GetAwaiter().GetResult() }
function AwaitProg($op) { $t = $asTaskProg.MakeGenericMethod([double]).Invoke($null, @($op)); try { $t.Wait() } catch {} }
[Windows.Media.MediaProperties.MediaEncodingProfile, Windows.Media.MediaProperties, ContentType=WindowsRuntime] | Out-Null
[Windows.Media.Transcoding.MediaTranscoder, Windows.Media.Transcoding, ContentType=WindowsRuntime] | Out-Null
$profile = [Windows.Media.MediaProperties.MediaEncodingProfile]::CreateMp3([Windows.Media.MediaProperties.AudioEncodingQuality]::Low)
$transcoder = New-Object Windows.Media.Transcoding.MediaTranscoder
$dir = '${OUT_DIR.replace(/'/g, "''")}'
foreach ($name in @(${pending.map(n => `'${n}'`).join(',')})) {
  $inFs = [System.IO.File]::OpenRead((Join-Path $dir "$name.wav"))
  $outFs = [System.IO.File]::Create((Join-Path $dir "$name.mp3"))
  try {
    $inStream = [System.IO.WindowsRuntimeStreamExtensions]::AsRandomAccessStream($inFs)
    $outStream = [System.IO.WindowsRuntimeStreamExtensions]::AsRandomAccessStream($outFs)
    $prep = Await ($transcoder.PrepareStreamTranscodeAsync($inStream, $outStream, $profile)) ([Windows.Media.Transcoding.PrepareTranscodeResult])
    if (-not $prep.CanTranscode) { throw "Cannot transcode $name : $($prep.FailureReason)" }
    AwaitProg ($prep.TranscodeAsync())
  } finally {
    if ($outStream) { $outStream.Dispose() }
    if ($inStream) { $inStream.Dispose() }
    $outFs.Dispose()
    $inFs.Dispose()
  }
}
`
execFileSync('powershell.exe', ['-NoProfile', '-ExecutionPolicy', 'Bypass', '-Command', psScript], { stdio: 'inherit' })
const sizes = {}
for (const name of pending) {
  try { unlinkSync(join(OUT_DIR, name + '.wav')) } catch {}
  sizes[name] = statSync(join(OUT_DIR, name + '.mp3')).size
}
console.log(JSON.stringify({ count: pending.length, totalKB: Math.round(Object.values(sizes).reduce((a, b) => a + b, 0) / 1024), sizes }, null, 2))
