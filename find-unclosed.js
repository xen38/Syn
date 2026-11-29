const fs = require('fs');
const b = fs.readFileSync('renderer/syn-code-app.ts');
const lines = b.toString().split('\n');

// Track h() call opens: when we see h(, push. When we see ), pop if top is h(.
// Also track { and } normally.
// We need to handle strings: " ' `  and regex /.../
// Simple approach: track string state, skip brackets inside strings.
// For regex, it's hard to detect, but in this file regex is only in .replace() calls.

let inStr = false;
let strChar = '';
let inRegex = false;
let hStack = []; // stack of {line, col} for h( opens
let braceStack = []; // stack of {line, col} for { opens
let parenStack = []; // stack of {line, col} for ( opens (non-h)

for (let i = 0; i < lines.length; i++) {
  const l = lines[i];
  for (let c = 0; c < l.length; c++) {
    const ch = l[c];
    if (inStr) {
      if (ch === '\\') { c++; continue; }
      if (ch === strChar) inStr = false;
      continue;
    }
    if (inRegex) {
      if (ch === '\\') { c++; continue; }
      if (ch === '/') { inRegex = false; continue; }
      continue;
    }
    if (ch === "'" || ch === '"' || ch === '`') { inStr = true; strChar = ch; continue; }
    // Detect regex: / at start after (, =, :, ,, or return
    if (ch === '/' && c > 0) {
      const prev = l[c-1];
      if (prev === '(' || prev === '=' || prev === ':' || prev === ',' || prev === ' ') {
        // Could be regex - check if it looks like /pattern/
        // Simple heuristic: if next char is not * or / and not space
        const next = l[c+1];
        if (next && next !== ' ' && next !== '*' && next !== '/') {
          inRegex = true;
          continue;
        }
      }
    }
    if (ch === '(') {
      // Check if this is h( 
      const before = l.substring(Math.max(0, c-3), c);
      if (/\bh\s*$/.test(before)) {
        hStack.push({ line: i+1, col: c+1 });
      } else {
        parenStack.push({ line: i+1, col: c+1, ch: '(' });
      }
    } else if (ch === ')') {
      if (hStack.length > 0) {
        // Check if this ) closes an h( or a regular (
        // We need to know what's on top. But h( and ( are in separate stacks.
        // A ) could close either. Let's check: if there's an h( that hasn't been closed
        // and the ) is at the end of an h() call... this is ambiguous.
        // Simple approach: pop from hStack first if it's the most recent open bracket
        const lastH = hStack[hStack.length-1];
        const lastP = parenStack[parenStack.length-1];
        const lastB = braceStack[braceStack.length-1];
        // Find most recent among all stacks
        let mostRecent = null;
        let from = null;
        if (lastH && (!lastP || lastH.line > lastP.line || (lastH.line === lastP.line && lastH.col > lastP.col))) {
          mostRecent = lastH; from = 'h';
        }
        if (lastP && (!mostRecent || lastP.line > mostRecent.line || (lastP.line === mostRecent.line && lastP.col > mostRecent.col))) {
          mostRecent = lastP; from = 'paren';
        }
        if (lastB && (!mostRecent || lastB.line > mostRecent.line || (lastB.line === mostRecent.line && lastB.col > mostRecent.col))) {
          mostRecent = lastB; from = 'brace';
        }
        if (from === 'h') {
          hStack.pop();
        } else if (from === 'paren') {
          parenStack.pop();
        } else if (from === 'brace') {
          // ) doesn't match {, mismatch
          console.log('MISMATCH ) at line '+(i+1)+' col '+(c+1)+', expected }');
        } else {
          console.log('UNEXPECTED ) at line '+(i+1)+' col '+(c+1));
        }
      } else if (parenStack.length > 0) {
        parenStack.pop();
      } else {
        console.log('UNEXPECTED ) at line '+(i+1)+' col '+(c+1));
      }
    } else if (ch === '{') {
      braceStack.push({ line: i+1, col: c+1 });
    } else if (ch === '}') {
      if (braceStack.length > 0) {
        braceStack.pop();
      } else {
        console.log('UNEXPECTED } at line '+(i+1)+' col '+(c+1));
      }
    }
  }
}

console.log('\nUnclosed h( calls:');
hStack.forEach(s => console.log('  line '+s.line+' col '+s.col));
console.log('Unclosed ( calls:');
parenStack.forEach(s => console.log('  line '+s.line+' col '+s.col));
console.log('Unclosed { calls:');
braceStack.forEach(s => console.log('  line '+s.line+' col '+s.col));
