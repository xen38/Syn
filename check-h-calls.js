const fs = require('fs');
const lines = fs.readFileSync('renderer/syn-code-app.ts').toString().split('\n');

// Stack-based h() tracker for TopBar lines 308-378
let stack = [];
let inString = false;
let stringChar = null;

for (let i = 307; i < 378; i++) {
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
    if (l.startsWith('h(', j)) { stack.push('h at line ' + (i + 1)); j += 2; continue; }
    if (ch === ')') { if (stack.length > 0) stack.pop(); else console.log('Extra ) at line ' + (i + 1)); j++; continue; }
    j++;
  }
}
console.log('Unclosed h() calls after TopBar line 378:');
stack.forEach(s => console.log('  ' + s));

// Now check SessionsLeftRail lines 394-434
stack = [];
for (let i = 393; i < 435; i++) {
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
    if (l.startsWith('h(', j)) { stack.push('h at line ' + (i + 1)); j += 2; continue; }
    if (ch === ')') { if (stack.length > 0) stack.pop(); else console.log('Extra ) at line ' + (i + 1)); j++; continue; }
    j++;
  }
}
console.log('Unclosed h() calls after SessionsLeftRail line 434:');
stack.forEach(s => console.log('  ' + s));

// AgentCenterStage lines 652-744
stack = [];
for (let i = 651; i < 745; i++) {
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
    if (l.startsWith('h(', j)) { stack.push('h at line ' + (i + 1)); j += 2; continue; }
    if (ch === ')') { if (stack.length > 0) stack.pop(); else console.log('Extra ) at line ' + (i + 1)); j++; continue; }
    j++;
  }
}
console.log('Unclosed h() calls after AgentCenterStage line 744:');
stack.forEach(s => console.log('  ' + s));
