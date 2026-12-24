// node tools/build.mjs   ->  docs/index.html, the whole site in one file.
// One file on purpose: GitHub Pages lets browsers cache each file for 10 minutes, so separate
// files can end up from different versions and break the page.
import fs from 'fs'; import { fileURLToPath } from 'url';
const src = f => fs.readFileSync(new URL('../src/' + f, import.meta.url), 'utf8').replace(/\r\n/g, '\n');
export function build() {
  const html = src('index.html')
    .replace(/<link rel="stylesheet" href="([\w.-]+)">/g, (_, f) => '<style>\n' + src(f) + '</style>')
    .replace(/<script src="([\w.-]+)"><\/script>/g, (_, f) => {
      const code = src(f); if (/<\/script|<!--/i.test(code)) throw Error(f + ' cannot be inlined');
      return '<script>\n' + code + '</script>\n';
    });
  if (/<script src=|<link rel="stylesheet"/.test(html)) throw Error('A file was not inlined');
  return html;
}
export function userscript() {
  const window = {}; new Function('window', src('data.js') + src('bookmark.js'))(window);
  return window.PP6_USERSCRIPT(window.PP6_DATA.maps.map(m => m.id), 'https://hiksipt.github.io/PP6-Kacky-Index/');
}
if (process.argv[1] === fileURLToPath(import.meta.url)) {
  fs.writeFileSync(new URL('../docs/index.html', import.meta.url), build());
  fs.writeFileSync(new URL('../docs/pp6-updater.user.js', import.meta.url), userscript());
  console.log('Built docs/index.html and docs/pp6-updater.user.js');
}
