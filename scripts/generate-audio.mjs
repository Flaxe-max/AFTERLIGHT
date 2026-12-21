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
  const scale = peak > 0.9 ? 0.9 / peak : 1
  for (let i = 0; i < n; i++) {
    const l = Math.max(-1, Math.min(1, Math.tanh(left[i] * scale)))
    const r = Math.max(-1, Math.min(1, Math.tanh(right[i] * scale)))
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

function padVoice(L, R, startSec, durSec, freq, amp, wave = 'sine', pan = 0, attack = 0.25, cutoff = 0.28, glideTo = 0) {
  const s0 = Math.max(0, Math.floor(startSec * SR))
  const len = Math.floor(durSec * SR)
  const s1 = Math.min(L.length, s0 + len)
  const pL = amp * Math.cos((pan + 1) * Math.PI * 0.25)
  const pR = amp * Math.sin((pan + 1) * Math.PI * 0.25)
  let ph1 = 0, ph2 = 0.23, lp1 = 0, lp2 = 0
  for (let i = s0; i < s1; i++) {
    const t = (i - s0) / SR
    const u = t / durSec
    const env = (t < attack ? t / attack : 1) * Math.pow(1 - u, 1.25)
    const f = glideTo > 0 ? freq * Math.pow(glideTo / freq, u) : freq
    ph1 += f / SR
    ph2 += (f * 1.003) / SR
    const w1 = wave === 'saw' ? saw(ph1) : wave === 'tri' ? tri(ph1) : Math.sin(ph1 * Math.PI * 2)
    const w2 = wave === 'saw' ? saw(ph2) : wave === 'tri' ? tri(ph2) : Math.sin(ph2 * Math.PI * 2)
    const alpha = Math.max(0.02, Math.min(0.9, cutoff * (1 - u * 0.5)))
    lp1 += alpha * (w1 - lp1)
    lp2 += alpha * (w2 - lp2)
    L[i] += lp1 * env * pL
    R[i] += lp2 * env * pR
  }
}

function softKick(L, R, startSec, amp = 0.35) {
  const s0 = Math.max(0, Math.floor(startSec * SR))
  const s1 = Math.min(L.length, s0 + Math.floor(0.28 * SR))
  let ph = 0
  for (let i = s0; i < s1; i++) {
    const t = (i - s0) / SR
    const f = 44 + 85 * Math.exp(-t * 28)
    ph += f / SR
    const v = Math.sin(ph * Math.PI * 2) * Math.exp(-t * 9) * amp
    L[i] += v; R[i] += v
  }
}

function chillLoop(name, bpm, bars, rootMidi, prog, arpNotes) {
  const beat = 60 / bpm
  const barDur = beat * 4
  const n = Math.floor(bars * barDur * SR)
  const L = new Float32Array(n), R = new Float32Array(n)
  for (let b = 0; b < bars; b++) {
    const root = rootMidi + prog[b % prog.length]
    const bs = b * barDur
    // Warm wide ambient pads (root, 5th, 7th, 9th)
    ;[0, 7, 10, 14].forEach((semi, idx) => {
      padVoice(L, R, bs, barDur * 1.04, midiHz(root + 12 + semi), 0.11, 'saw', (idx - 1.5) * 0.4, 0.35, 0.18)
    })
    // Gentle sub-bass pulse on beat 1 & 3
    padVoice(L, R, bs, beat * 2.2, midiHz(root - 12), 0.22, 'sine', 0, 0.05, 0.4)
    padVoice(L, R, bs + beat * 2, beat * 2.0, midiHz(root - 12), 0.18, 'sine', 0, 0.05, 0.4)
    // Plucky relaxing chillwave arpeggio
    for (let s = 0; s < 8; s++) {
      const semi = arpNotes[(s + b * 2) % arpNotes.length]
      padVoice(L, R, bs + s * beat * 0.5, beat * 0.75, midiHz(root + 24 + semi), 0.09, 'tri', Math.sin(s * 0.9) * 0.45, 0.012, 0.42)
    }
    softKick(L, R, bs, 0.28)
    softKick(L, R, bs + beat * 2, 0.22)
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

sting('feware-intro', 4.0, (L, R) => {
  padVoice(L, R, 0.08, 3.6, 55, 0.32, 'sine', 0, 0.35, 0.35, 110)
  ;[62, 69, 74, 79, 81].forEach((m, i) => padVoice(L, R, 0.4 + i * 0.24, 2.5 - i * 0.2, midiHz(m), 0.15, 'tri', (i - 2) * 0.2, 0.02, 0.65))
})

chillLoop('menu-chill', 82, 4, 50, [0, -2, -5, -3], [0, 3, 7, 10, 12, 10, 7, 3])
chillLoop('dist-0', 88, 4, 50, [0, -4, -2, -5], [0, 7, 10, 14, 12, 10, 7, 3])
chillLoop('dist-1', 84, 4, 52, [0, -3, -5, -2], [0, 4, 7, 11, 14, 11, 7, 4])
chillLoop('dist-2', 92, 4, 47, [0, 3, -2, 1], [0, 7, 10, 12, 15, 12, 10, 7])
chillLoop('dist-3', 90, 4, 55, [0, -2, 3, 5], [0, 5, 7, 12, 14, 12, 7, 5])
chillLoop('dist-4', 80, 4, 53, [0, -4, -5, -2], [0, 4, 9, 12, 16, 12, 9, 4])
chillLoop('dist-5', 76, 4, 48, [0, -2, -4, 3], [0, 7, 11, 14, 19, 14, 11, 7])

sting('coin', 0.28, (L, R) => {
  padVoice(L, R, 0, 0.14, 1046, 0.22, 'tri', -0.15, 0.005, 0.8)
  padVoice(L, R, 0.065, 0.2, 1568, 0.22, 'tri', 0.15, 0.005, 0.85)
})
sting('unlock', 0.55, (L, R) => {
  ;[523, 659, 784, 1046].forEach((f, i) => padVoice(L, R, i * 0.07, 0.3, f, 0.18, 'tri', (i - 1.5) * 0.2, 0.008, 0.7))
})
sting('hire', 0.45, (L, R) => {
  padVoice(L, R, 0, 0.25, 440, 0.2, 'sine', -0.2, 0.01, 0.7, 660)
  padVoice(L, R, 0.09, 0.32, 660, 0.22, 'tri', 0.2, 0.01, 0.75, 880)
})
sting('upgrade', 0.32, (L, R) => {
  padVoice(L, R, 0, 0.22, 587, 0.2, 'tri', 0, 0.006, 0.8, 880)
})
sting('reboot', 1.4, (L, R) => {
  padVoice(L, R, 0, 1.3, 110, 0.32, 'saw', 0, 0.08, 0.4, 440)
  ;[523, 659, 784, 1046, 1318].forEach((f, i) => padVoice(L, R, 0.2 + i * 0.1, 0.8, f, 0.16, 'tri', (i - 2) * 0.2, 0.01, 0.8))
})
sting('offline', 0.7, (L, R) => {
  ;[440, 554, 659, 880].forEach((f, i) => padVoice(L, R, i * 0.08, 0.4, f, 0.18, 'sine', (i - 1.5) * 0.25, 0.01, 0.75))
})
sting('restore', 1.1, (L, R) => {
  ;[392, 494, 587, 784, 988, 1175].forEach((f, i) => padVoice(L, R, i * 0.08, 0.65, f, 0.18, 'tri', (i - 2.5) * 0.2, 0.015, 0.8))
})
sting('click', 0.09, (L, R) => {
  padVoice(L, R, 0, 0.07, 760, 0.14, 'sine', 0, 0.002, 0.8, 420)
})
sting('panel', 0.22, (L, R) => {
  padVoice(L, R, 0, 0.19, 260, 0.12, 'tri', 0, 0.01, 0.6, 540)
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
