const fs = require('fs');
const b = fs.readFileSync('renderer/syn-code-app.ts');
const lines = b.toString().split('\n');
const stack = [];
let inStr = false, strChar = '';
for (let i = 0; i < 90; i++) {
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
      if (i + 1 === 78 || i + 1 === 83) console.log('PUSH ' + ch + ' at line ' + (i+1) + ' col ' + (c+1) + ' char ' + JSON.stringify(ch));
    } else if (ch === ')') {
      const top = stack.pop();
      if (i + 1 >= 78 && i + 1 <= 85) console.log('POP ) at line ' + (i+1) + ' col ' + (c+1) + ', popped ' + (top ? top.ch + ' (line ' + top.line + ')' : 'nothing'));
      if (!top || top.ch !== '(') { console.log('MISMATCH )'); break; }
    } else if (ch === '}') {
      const top = stack.pop();
      if (i + 1 >= 78 && i + 1 <= 85) console.log('POP } at line ' + (i+1) + ' col ' + (c+1) + ', popped ' + (top ? top.ch + ' (line ' + top.line + ')' : 'nothing'));
      if (!top || top.ch !== '{') { console.log('MISMATCH }'); break; }
    }
  }
  console.log('after line ' + (i+1) + ' stack size: ' + stack.length + ' top: ' + (stack.length ? stack[stack.length-1].ch + '@' + stack[stack.length-1].line : 'none'));
}
