const fs = require('fs');
const b = fs.readFileSync('renderer/syn-code-app.ts');
const lines = b.toString().split('\n');
const stack = [];
let inStr = false, strChar = '';
let found = false;
for (let i = 0; i < lines.length && !found; i++) {
  const l = lines[i];
  for (let c = 0; c < l.length; c++) {
    const ch = l[c];
    if (inStr) {
      if (ch === '\\') { c++; continue; }
      if (ch === strChar) inStr = false;
      continue;
    }
    if (ch === "'" || ch === '"' || ch === '`') { inStr = true; strChar = ch; continue; }
    if (ch === '(' || ch === '{' || ch === '[') {
      stack.push({ ch, line: i + 1, col: c + 1 });
    } else if (ch === ')') {
      const top = stack.pop();
      if (!top || top.ch !== '(') {
        console.log('MISMATCH ) at line ' + (i+1) + ' col ' + (c+1) + ', expected ' + (top ? top.ch : 'nothing'));
        found = true; break;
      }
    } else if (ch === '}') {
      const top = stack.pop();
      if (!top || top.ch !== '{') {
        console.log('MISMATCH } at line ' + (i+1) + ' col ' + (c+1) + ', expected ' + (top ? top.ch : 'nothing'));
        found = true; break;
      }
    } else if (ch === ']') {
      const top = stack.pop();
      if (!top || top.ch !== '[') {
        console.log('MISMATCH ] at line ' + (i+1) + ' col ' + (c+1));
        found = true; break;
      }
    }
  }
  // Report stack at error lines
  if (i + 1 === 380 || i + 1 === 385 || i + 1 === 436 || i + 1 === 746) {
    console.log('--- after line ' + (i+1) + ' stack:');
    stack.forEach(s => console.log('   ' + s.ch + ' opened at line ' + s.line + ' col ' + s.col));
  }
}
if (!found) {
  console.log('Remaining unclosed:');
  stack.forEach(s => console.log('   ' + s.ch + ' opened at line ' + s.line + ' col ' + s.col));
}
