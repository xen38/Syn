const fs = require('fs')
const src = fs.readFileSync('renderer/syn-code-app.ts', 'utf8')
const lines = src.split('\n')

// Track h() call depth. We scan char by char, tracking whether we're inside
// a string literal (single or double quoted, with backslash escapes).
let depth = 0
let inString = null   // "'", '"', or '`' 
let escape = false

for (let li = 0; li < lines.length; li++) {
  const line = lines[li]
  let lineDepthChange = 0
  let hOpens = 0
  for (let ci = 0; ci < line.length; ci++) {
    const ch = line[ci]
    if (escape) { escape = false; continue }
    if (inString) {
      if (ch === '\\') { escape = true; continue }
      if (ch === inString) inString = null
      continue
    }
    if (ch === '"' || ch === "'" || ch === '`') { inString = ch; continue }
    if (ch === '(') {
      // check if this paren is part of h(
      const before = line.slice(Math.max(0, ci - 3), ci)
      if (/h\s*$/.test(before)) { hOpens++; depth++; lineDepthChange++; }
      else { depth++; lineDepthChange++; }
    }
    if (ch === ')') { depth--; lineDepthChange--; }
  }
  if (lineDepthChange !== 0) {
    console.log(`L${li+1}: delta=${lineDepthChange} depth=${depth}  | ${line.trim().slice(0, 80)}`)
  }
}
console.log('\nFINAL depth:', depth)
