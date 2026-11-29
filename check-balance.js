const fs = require('fs');
const b = fs.readFileSync('renderer/syn-code-app.ts');
const lines = b.toString().split('\n');
for (const ln of [379, 384, 435, 745]) {
  let depth = 0;
  let inStr = false;
  let strChar = '';
  for (let i = 0; i <= ln; i++) {
    const l = lines[i];
    for (let c = 0; c < l.length; c++) {
      const ch = l[c];
      if (inStr) {
        if (ch === '\\') { c++; continue; }
        if (ch === strChar) { inStr = false; }
        continue;
      }
      if (ch === "'" || ch === '"' || ch === '`') { inStr = true; strChar = ch; continue; }
      if (ch === '(') depth++;
      if (ch === ')') depth--;
      if (ch === '{') depth++;
      if (ch === '}') depth--;
    }
  }
  console.log('line ' + (ln + 1) + ' cumulative paren/brace depth: ' + depth);
}
