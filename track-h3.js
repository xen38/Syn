const fs = require('fs')
const src = fs.readFileSync('renderer/syn-code-app.ts', 'utf8')

// Tokenize: track string literals, regex literals, template literals, comments.
// Then find h( calls and track their matching close parens.
let i = 0
const n = src.length
let depth = 0
const hStack = []  // {line, col}
let inBlockComment = false
let inLineComment = false

function isHCall(at) {
  // check the char before '(' at position at: skip whitespace
  let j = at - 1
  while (j >= 0 && (src[j] === ' ' || src[j] === '\t')) j--
  return j >= 0 && src[j] === 'h'
}

while (i < n) {
  const ch = src[i]
  if (inBlockComment) {
    if (ch === '*' && i + 1 < n && src[i + 1] === '/') { inBlockComment = false; i += 2; continue }
    i++; continue
  }
  if (inLineComment) {
    if (ch === '\n') inLineComment = false
    i++; continue
  }
  if (ch === '/' && i + 1 < n && src[i + 1] === '/') { inLineComment = true; i += 2; continue }
  if (ch === '/' && i + 1 < n && src[i + 1] === '*') { inBlockComment = true; i += 2; continue }
  if (ch === '"' || ch === "'" || ch === '`') {
    const quote = ch
    i++
    while (i < n) {
      if (src[i] === '\\') { i += 2; continue }
      if (src[i] === quote) break
      i++
    }
    i++; continue
  }
  if (ch === '/' && i + 1 < n && src[i + 1] === '/') { /* already handled */ }
  // regex literal: starts after (, =, :, ,, [, !, &, |, ?, :, return, etc.
  if (ch === '/') {
    const prev = i > 0 ? src[i - 1] : ''
    const canStartRegex = /[=(,:!&|?[\s]/.test(prev) || prev === ''
    if (canStartRegex) {
      i++
      let inCharClass = false
      while (i < n) {
        const c2 = src[i]
        if (inCharClass) { if (c2 === ']') inCharClass = false; i++; continue }
        if (c2 === '\\') { i += 2; continue }
        if (c2 === '[') { inCharClass = true; i++; continue }
        if (c2 === '/') break
        i++
      }
      i++ // skip closing /
      // skip flags
      while (i < n && /[a-zA-Z]/.test(src[i])) i++
      continue
    }
  }
  if (ch === '(') {
    if (isHCall(i)) {
      // find line number
      const lineNo = src.slice(0, i).split('\n').length
      hStack.push({line: lineNo, col: i})
    }
    depth++
    i++; continue
  }
  if (ch === ')') {
    depth--
    if (hStack.length > 0) {
      // this close paren matches the most recent h( at same depth
      // pop if depth after decrement equals the depth when h was pushed
      // simpler: just pop the last h( (LIFO) - but only if this ) actually closes it
      const h = hStack[hStack.length - 1]
      // the h( opened at some depth; track by depth is complex
      // just record line of each close
    }
    i++; continue
  }
  i++
}

console.log('FINAL depth:', depth)
console.log('Unclosed h() calls:', hStack.length)
hStack.forEach(h => console.log(`  line ${h.line}`))
