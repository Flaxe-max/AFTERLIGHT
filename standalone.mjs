import fs from 'node:fs'
const html = fs
  .readFileSync('dist/index.html', 'utf8')
  .replace(/<script type="module" crossorigin src="\.\/(assets\/[^"]+)"><\/script>/, (_, f) => '<script type="module">' + fs.readFileSync('dist/' + f, 'utf8').replace(/<\/script/gi, '<\\/script') + '</script>')
  .replace(/<link rel="stylesheet" crossorigin href="\.\/(assets\/[^"]+)">/, (_, f) => '<style>' + fs.readFileSync('dist/' + f, 'utf8') + '</style>')
if (html.length < 500000 || html.includes('src="./assets')) throw Error('inline failed')
fs.writeFileSync('AFTERLIGHT.html', html)
console.log(html.length)
