const fs = require('fs');
const path = require('path');

const files = [
  'cenarios-bdd.md',
  'playwright.config.js',
  'package.json',
  path.join('tests', 'serverest-api.spec.js')
];

for (const file of files) {
  const abs = path.join(process.cwd(), file);
  if (!fs.existsSync(abs)) continue;
  const content = fs.readFileSync(abs, 'utf8');
  fs.writeFileSync(abs, content, { encoding: 'utf8' });
}

console.log('utf8-ok');
