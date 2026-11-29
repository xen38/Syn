const fs = require('fs');
const lines = fs.readFileSync('renderer/syn-code-app.ts').toString().split('\n');

// Stack-based h() tracker. Tracks which h() calls are open at each line.
let stack = []; // each entry: {line, name}
let inString = false, stringChar = null;

function isHCall(l, j) {
  return l.startsWith('h(', j);
}

for (let i = 0; i < lines.length; i++) {
  const l = lines[i];
  let j = 0;
  let lineHasChanges = false;
  while (j < l.length) {
    const ch = l[j];
    if (inString) {
      if (ch === stringChar) inString = false;
      j++;
      continue;
    }
    if (ch === "'" || ch === '"' || ch === '`') { inString = true; stringChar = ch; j++; continue; }
    if (isHCall(l, j)) {
      // Extract the h() name
      let k = j + 2;
      while (k < l.length && l[k] !== "'" && l[k] !== '"' && l[k] !== '`') k++;
      const name = l.substring(j + 2, k);
      stack.push({line: i + 1, name: name});
      lineHasChanges = true;
      j = k;
      continue;
    }
    if (ch === ')') {
      if (stack.length > 0) {
        const closed = stack.pop();
        lineHasChanges = true;
      }
      j++;
      continue;
    }
    j++;
  }
  // Reset string state per line
  inString = false; stringChar = null;

  // Report stack state at key lines
  if (i + 1 === 378 || i + 1 === 380 || i + 1 === 434 || i + 1 === 436 || i + 1 === 742 || i + 1 === 746 || i + 1 === 745) {
    console.log('After line ' + (i + 1) + ': stack depth = ' + stack.length);
    stack.forEach((s, idx) => console.log('  [' + idx + '] line ' + s.line + ': h(' + s.name + ')'));
  }
}

console.log('\nFinal stack (unclosed h() calls):');
stack.forEach((s, idx) => console.log('  [' + idx + '] line ' + s.line + ': h(' + s.name + ')'));
