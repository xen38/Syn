const fs = require('fs')
const src = fs.readFileSync('renderer/syn-code-app.ts', 'utf8')
const lines = src.split('\n')

// Track cumulative paren depth across the whole file, handling strings/regex/comments
let i = 0, n = src.length
let depth = 0
const lineDepth = []  // depth at start of each line
let inBlockComment = false, inLineComment = false

let li = 0
while (i < n) {
  // record depth at start of line
  lineDepth[li] = depth
  const lineStart = i
  // process until newline or EOF
  let lineEnd = n
  for (let j = i; j < n; j++) { if (src[j] === '\n') { lineEnd = j; break } }
  
  let k = i
  while (k < lineEnd) {
    const ch = src[k]
    if (inBlockComment) {
      if (ch === '*' && k + 1 < n && src[k + 1] === '/') { inBlockComment = false; k += 2; continue }
      k++; continue
    }
    if (inLineComment) { if (ch === '\n') { inLineComment = false; break } k++; continue }
    if (ch === '/' && k + 1 < n && src[k + 1] === '/') { inLineComment = true; break }
    if (ch === '/' && k + 1 < n && src[k + 1] === '*') { inBlockComment = true; k += 2; continue }
    if (ch === '"' || ch === "'" || ch === '`') {
      const q = ch; k++
      while (k < lineEnd) { if (src[k] === '\\') { k += 2; continue } if (src[k] === q) break; k++ }
      if (k < lineEnd) k++ // skip closing quote
      continue
    }
    if (ch === '/') {
      const prev = k > 0 ? src[k - 1] : ''
      if (/[=(,:!&|?[\s]/.test(prev) || prev === '') {
        k++; let inClass = false
        while (k < lineEnd) { const c2 = src[k]; if (inClass) { if (c2 === ']') inClass = false; k++; continue } if (c2 === '\\') { k += 2; continue } if (c2 === '[') { inClass = true; k++; continue } if (c2 === '/') break; k++ }
        if (k < lineEnd) k++ // skip closing /
        while (k < lineEnd && /[a-zA-Z]/.test(src[k])) k++
        continue
      }
    }
    if (ch === '(') { depth++; k++; continue }
    if (ch === ')') { depth--; k++; continue }
    k++
  }
  i = lineEnd + 1
  li++
}
lineDepth[li] = depth  // depth after last line

// Print depth changes for lines 648-748 (1-indexed: 649-749)
for (let l = 648; l <= 749 && l < lineDepth.length; l++) {
  const dStart = lineDepth[l - 1] || 0
  const dEnd = lineDepth[l] || 0
  const delta = dEnd - dStart
  if (delta !== 0 || l >= 649 && l <= 748) {
    console.log(`L${l}: start=${dStart} end=${dEnd} delta=${delta} | ${(lines[l-1] || '').trim().slice(0,70)}`)
  }
}
console.log('\nFinal depth:', depth)
