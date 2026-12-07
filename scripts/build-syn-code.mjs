import esbuild from 'esbuild'
import path from 'path'

// Bundle the Syn Code renderer entries into browser-compatible bundles.
// app.ts bundles everything (including syn-code-entry) into a self-contained IIFE
// with no require() calls, so it works in the Electron renderer (nodeIntegration: false).
async function build () {
  const outdir = path.resolve('dist/renderer')

  // Bundle app.ts — inlines syn-code-entry.ts and syn-code-app.tsx so the output
  // is a self-contained browser bundle with no require() or import() calls.
  await esbuild.build({
    entryPoints: [path.resolve('renderer/app.ts')],
    bundle: true,
    platform: 'browser',
    format: 'iife',
    target: 'es2022',
    outfile: path.resolve(outdir, 'app.js'),
    external: ['electron'],
    define: {
      'process.env.NODE_ENV': JSON.stringify(process.env.NODE_ENV || 'development'),
    },
    sourcemap: true,
    minify: false,
    logLevel: 'info',
  })

  console.log('[syn-code build] bundled renderer/app.ts → dist/renderer/app.js')

  // Bundle syn-code-entry.ts separately (ESM format) for standalone use.
  await esbuild.build({
    entryPoints: [path.resolve('renderer/syn-code-entry.ts')],
    bundle: true,
    platform: 'browser',
    format: 'esm',
    target: 'es2022',
    outfile: path.resolve(outdir, 'syn-code-entry.js'),
    external: ['electron'],
    define: {
      'process.env.NODE_ENV': JSON.stringify(process.env.NODE_ENV || 'development'),
    },
    sourcemap: true,
    minify: false,
    logLevel: 'info',
  })

  console.log('[syn-code build] bundled renderer/syn-code-entry.ts → dist/renderer/syn-code-entry.js')
}

build().catch(err => {
  console.error(err)
  process.exit(1)
})
