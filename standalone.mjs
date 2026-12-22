import fs from 'node:fs'
let js = ''
let html = fs
  .readFileSync('dist/index.html', 'utf8')
  .replace(/<script type="module" crossorigin src="\.\/(assets\/[^"]+)"><\/script>/, (_, f) => {
    js = fs.readFileSync('dist/' + f, 'utf8').replace(/<\/script/gi, '<\\/script')
    js = js.replace(/new URL\((["'])([^"']+\.(?:jpg|jpeg|png|webp))\1,import\.meta\.url\)\.href/gi, (m, q, rel) => {
      const p = 'dist/assets/' + rel.replace(/^\.?\/?assets\//, '')
      if (!fs.existsSync(p)) return m
      const ext = rel.split('.').pop().toLowerCase()
      const mime = ext === 'png' ? 'image/png' : ext === 'webp' ? 'image/webp' : 'image/jpeg'
      return `${q}data:${mime};base64,${fs.readFileSync(p).toString('base64')}${q}`
    })
    return '<script type="module">' + js + '</script>'
  })
  .replace(/<link rel="stylesheet" crossorigin href="\.\/(assets\/[^"]+)">/, (_, f) => '<style>' + fs.readFileSync('dist/' + f, 'utf8') + '</style>')
if (html.length < 500000 || html.includes('src="./assets')) throw Error('inline failed')
fs.writeFileSync('AFTERLIGHT.html', html)
console.log(html.length)
