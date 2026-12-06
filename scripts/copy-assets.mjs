import { cp } from 'fs/promises'
import { join } from 'path'

const root = join(process.cwd(), 'dist')

await cp('renderer', join(root, 'renderer'), { recursive: true })
await cp('assets', join(root, 'assets'), { recursive: true })
// sql.js needs its wasm file available at dist/node_modules/sql.js/dist/sql-wasm.wasm
await cp('node_modules/sql.js/dist/sql-wasm.wasm', join(root, 'node_modules', 'sql.js', 'dist', 'sql-wasm.wasm'))
// Curated models snapshot + refresh script (needed at runtime in dist/)
await cp('src/models-snapshot.json', join(root, 'src', 'models-snapshot.json'))
await cp('scripts/update-models-snapshot.ts', join(root, 'scripts', 'update-models-snapshot.ts'))

console.log('Assets copied to dist/')
