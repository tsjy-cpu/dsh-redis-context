import { build } from 'esbuild'
import { mkdir, writeFile } from 'node:fs/promises'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const result = await build({
  entryPoints: [path.join(root, 'src/client.jsx')],
  bundle: true,
  write: false,
  format: 'cjs',
  platform: 'browser',
  target: ['es2020'],
  jsx: 'transform',
  jsxFactory: 'React.createElement',
  jsxFragment: 'React.Fragment',
  external: ['react'],
  minify: false,
  legalComments: 'none',
})

const code = result.outputFiles[0].text
const wrapped = `window.__ModuleLoader__.load({id:"dsh-redis-context",factory:function(require){var module={exports:{}};var exports=module.exports;\n${code}\nreturn module.exports;}});\n`
await mkdir(path.join(root, 'lib'), { recursive: true })
await writeFile(path.join(root, 'lib/client.js'), wrapped)
console.log(`built lib/client.js (${wrapped.length} bytes)`)
