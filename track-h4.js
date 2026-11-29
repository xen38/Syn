const fs = require('fs')
const src = fs.readFileSync('renderer/syn-code-app.ts', 'utf8')

let i = 0, n = src.length
let depth = 0
const hStack = []  // {line, openDepth}
let inBlockComment = false, inLineComment = false

function prevNonWs(at) {
  let j = at - 1
  while (j >= 0 && (src[j] === ' ' || src[j] === '\t' || src[j] === '\r')) j--
  return j
}

function isIdentChar(ch) { return /[a-zA-Z0-9_$]/.test(ch) }

function lineNo(at) { return src.slice(0, at).split('\n').length }

while (i < n) {
  const ch = src[i]
  if (inBlockComment) {
    if (ch === '*' && i + 1 < n && src[i + 1] === '/') { inBlockComment = false; i += 2; continue }
    i++; continue
  }
  if (inLineComment) { if (ch === '\n') inLineComment = false; i++; continue }
  if (ch === '/' && i + 1 < n && src[i + 1] === '/') { inLineComment = true; i += 2; continue }
  if (ch === '/' && i + 1 < n && src[i + 1] === '*') { inBlockComment = true; i += 2; continue }
  if (ch === '"' || ch === "'" || ch === '`') {
    const q = ch; i++
    while (i < n) { if (src[i] === '\\') { i += 2; continue } if (src[i] === q) break; i++ }
    i++; continue
  }
  // regex literal
  if (ch === '/') {
    const prev = i > 0 ? src[i - 1] : ''
    if (/[=(,:!&|?[\s]/.test(prev) || prev === '') {
      i++; let inClass = false
      while (i < n) { const c2 = src[i]; if (inClass) { if (c2 === ']') inClass = false; i++; continue } if (c2 === '\\') { i += 2; continue } if (c2 === '[') { inClass = true; i++; continue } if (c2 === '/') break; i++ }
      i++; while (i < n && /[a-zA-Z]/.test(src[i])) i++
      continue
    }
  }
  if (ch === '(') {
    const j = prevNonWs(i)
    if (j >= 0 && src[j] === 'h' && (j === 0 || !isIdentChar(src[j - 1]))) {
      depth++
      hStack.push({ line: lineNo(i), openDepth: depth })
    } else {
      depth++
    }
    i++; continue
  }
  if (ch === ')') {
    if (hStack.length > 0 && depth === hStack[hStack.length - 1].openDepth) {
      hStack.pop()
    }
    depth--
    i++; continue
  }
  i++
}

console.log('FINAL depth:', depth)
console.log('Unclosed h() calls:', hStack.length)
hStack.forEach(h => console.log(`  line ${h.line}`))
