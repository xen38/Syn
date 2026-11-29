const fs = require('fs');
const lines = fs.readFileSync('renderer/syn-code-app.ts').toString().split('\n');

// Count "real" parens (not inside strings) for TopBar lines 306-386
let balance = 0;
let inString = false;
let stringChar = null;

for (let i = 305; i < 386; i++) {
  const l = lines[i];
  let lineOpen = 0, lineClose = 0;
  let j = 0;
  while (j < l.length) {
    const ch = l[j];
    if (inString) {
      if (ch === stringChar) inString = false;
      j++;
      continue;
    }
    if (ch === "'" || ch === '"' || ch === '`') { inString = true; stringChar = ch; j++; continue; }
    if (ch === '(') { lineOpen++; balance++; }
    if (ch === ')') { lineClose++; balance--; }
    j++;
  }
  if (lineOpen !== lineClose) {
    console.log('Line ' + (i + 1) + ': open=' + lineOpen + ' close=' + lineClose + ' balance=' + balance + ' | ' + l);
  }
  // Reset string state at end of each line (strings don't span lines in this file)
  inString = false;
  stringChar = null;
}
console.log('Final balance: ' + balance);
