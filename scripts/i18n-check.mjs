#!/usr/bin/env node
import { readFileSync, readdirSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { flattenKeys } from './i18n-key-map.mjs'

const __dirname = dirname(fileURLToPath(import.meta.url))
const localesDir = join(__dirname, '../src/shared/i18n/locales')

function loadJson(name) {
  return JSON.parse(readFileSync(join(localesDir, name), 'utf8'))
}

const files = readdirSync(localesDir).filter((f) => f.endsWith('.json'))
if (!files.includes('en.json')) {
  console.error('Missing en.json')
  process.exit(1)
}

const base = new Set(flattenKeys(loadJson('en.json')))
let failed = false

for (const file of files) {
  if (file === 'en.json') continue
  const keys = new Set(flattenKeys(loadJson(file)))
  const missing = [...base].filter((k) => !keys.has(k))
  const extra = [...keys].filter((k) => !base.has(k))
  if (missing.length || extra.length) {
    failed = true
    console.error(`\n${file}:`)
    if (missing.length) console.error(`  missing (${missing.length}):`, missing.slice(0, 10), missing.length > 10 ? '...' : '')
    if (extra.length) console.error(`  extra (${extra.length}):`, extra.slice(0, 10), extra.length > 10 ? '...' : '')
  } else {
    console.log(`${file}: OK (${keys.size} keys)`)
  }
}

console.log(`en.json: ${base.size} keys`)
if (failed) process.exit(1)
