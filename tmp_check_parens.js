const fs = require('fs');
const path = 'd:/Best_Site/frontend/src/pages/Planner.tsx';
const s = fs.readFileSync(path, 'utf8');
const lines = s.split('\n');
let bal = 0;
for (let i = 0; i < lines.length; i++) {
  const line = lines[i];
  for (const ch of line) {
    if (ch === '(') bal++;
    if (ch === ')') bal--;
  }
  if (bal < 0) {
    console.log('Negative at line', i + 1, 'bal', bal);
    console.log('Line content:');
    console.log(line);
    process.exit(0);
  }
}
console.log('Final balance', bal);
