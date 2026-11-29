const fs = require('fs');
const lines = fs.readFileSync('renderer/syn-code-app.ts').toString().split('\n');

// Count ALL parens (not in strings) in TopBar function lines 308-387
let totalOpen = 0, totalClose = 0;
let inString = false, stringChar = null;

for (let i = 307; i < 387; i++) {
  const l = lines[i];
  let j = 0;
  while (j < l.length) {
    const ch = l[j];
    if (inString) {
      if (ch === stringChar) inString = false;
      j++;
      continue;
    }
    if (ch === "'" || ch === '"' || ch === '`') { inString = true; stringChar = ch; j++; continue; }
    if (ch === '(') totalOpen++;
    if (ch === ')') totalClose++;
    j++;
  }
  // Reset string state per line
  inString = false; stringChar = null;
}

console.log('TopBar lines 308-387:');
console.log('  Total opens:  ' + totalOpen);
console.log('  Total closes: ' + totalClose);
console.log('  Net:          ' + (totalOpen - totalClose));

// Now SessionsLeftRail lines 394-434
totalOpen = 0; totalClose = 0;
inString = false; stringChar = null;
for (let i = 393; i < 435; i++) {
  const l = lines[i];
  let j = 0;
  while (j < l.length) {
    const ch = l[j];
    if (inString) { if (ch === stringChar) inString = false; j++; continue; }
    if (ch === "'" || ch === '"' || ch === '`') { inString = true; stringChar = ch; j++; continue; }
    if (ch === '(') totalOpen++;
    if (ch === ')') totalClose++;
    j++;
  }
  inString = false; stringChar = null;
}
console.log('\nSessionsLeftRail lines 394-434:');
console.log('  Total opens:  ' + totalOpen);
console.log('  Total closes: ' + totalClose);
console.log('  Net:          ' + (totalOpen - totalClose));

// AgentCenterStage lines 652-744
totalOpen = 0; totalClose = 0;
inString = false; stringChar = null;
for (let i = 651; i < 745; i++) {
  const l = lines[i];
  let j = 0;
  while (j < l.length) {
    const ch = l[j];
    if (inString) { if (ch === stringChar) inString = false; j++; continue; }
    if (ch === "'" || ch === '"' || ch === '`') { inString = true; stringChar = ch; j++; continue; }
    if (ch === '(') totalOpen++;
    if (ch === ')') totalClose++;
    j++;
  }
  inString = false; stringChar = null;
}
console.log('\nAgentCenterStage lines 652-744:');
console.log('  Total opens:  ' + totalOpen);
console.log('  Total closes: ' + totalClose);
console.log('  Net:          ' + (totalOpen - totalClose));
