// Все проверки одной командой: node tools/run-tests.js
const { spawnSync } = require('child_process'), fs = require('fs'), path = require('path');
let failed = 0;
for (const f of fs.readdirSync(__dirname).filter(f => /^test-.*\.js$/.test(f)).sort()) {
  const r = spawnSync(process.execPath, [path.join(__dirname, f)], { encoding: 'utf8' });
  console.log((r.status ? 'ОШИБКА ' : 'ок     ') + f);
  if (r.status) { failed++; console.log(r.stdout + r.stderr); }
}
console.log(failed ? 'Не пройдено: ' + failed : 'Все проверки пройдены');
process.exit(failed ? 1 : 0);
