#!/usr/bin/env node
import { readFileSync, writeFileSync, readdirSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'

const __dirname = dirname(fileURLToPath(import.meta.url))
const localesDir = join(__dirname, '../src/shared/i18n/locales')
const code = process.argv[2]

if (!code || !/^[a-z]{2}(-[A-Z]{2})?$/.test(code)) {
  console.error('Usage: npm run i18n:add-locale -- <code>   e.g. fr')
  process.exit(1)
}

const outPath = join(localesDir, `${code}.json`)
try {
  readFileSync(outPath)
  console.error(`Already exists: ${outPath}`)
  process.exit(1)
} catch {
  // ok
}

const en = readFileSync(join(localesDir, 'en.json'), 'utf8')
writeFileSync(outPath, en, 'utf8')
console.log(`Created ${outPath} (copy of en.json — translate values)`)
console.log(`Also add '${code}' to SUPPORTED_LOCALES in src/shared/i18n/index.ts`)
