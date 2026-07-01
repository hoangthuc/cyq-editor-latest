#!/usr/bin/env node
/**
 * Regenerate locale JSON from API /language/list (optional refresh from backend).
 * Usage: npm run i18n:export
 */
import { writeFileSync, mkdirSync, readFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import axios from 'axios'
import {
  ORIGIN_TO_KEY,
  SHAPE_CIRCLE_KEY,
  SUPPORTED_LOCALES,
  setNested,
  slugifyContent,
} from './i18n-key-map.mjs'

const __dirname = dirname(fileURLToPath(import.meta.url))
const root = join(__dirname, '..')
const localesDir = join(root, 'src/shared/i18n/locales')

function loadApiUrl() {
  const fromEnv = process.env.API_URL || process.env.VITE_API_URL
  if (fromEnv) return fromEnv.replace(/\/$/, '')
  try {
    const text = readFileSync(join(root, '.env'), 'utf8')
    const match = text.match(/^VITE_API_URL\s*=\s*["']?([^"'\s#]+)/m)
    if (match?.[1]) return match[1].replace(/\/$/, '')
  } catch {
    // ignore
  }
  return 'https://ckzzf-api.krarks.com'
}

async function fetchApiLanguages(apiUrl) {
  const res = await axios.post(`${apiUrl}/language/list`, {}, {
    headers: { 'Content-Type': 'application/json' },
    timeout: 120_000,
  })
  const data = res.data?.data
  if (!Array.isArray(data)) {
    throw new Error(`Unexpected /language/list response: ${JSON.stringify(res.data).slice(0, 200)}`)
  }
  return data
}

function buildLookup(apiItems) {
  const byOrigin = new Map()
  for (const item of apiItems) {
    if (item?.origin) byOrigin.set(item.origin.toLowerCase(), item)
  }
  return byOrigin
}

function buildLocaleMessages(lookup) {
  const messages = Object.fromEntries(SUPPORTED_LOCALES.map((l) => [l, {}]))

  for (const [origin, keyPath] of Object.entries(ORIGIN_TO_KEY)) {
    const record = lookup.get(origin.toLowerCase())
    for (const lang of SUPPORTED_LOCALES) {
      const value = record?.[lang] ?? (lang === 'en' ? origin : record?.en ?? origin)
      setNested(messages[lang], keyPath, value)
    }
  }

  setNested(messages.en, SHAPE_CIRCLE_KEY, 'Circle')
  for (const lang of SUPPORTED_LOCALES) {
    if (lang === 'en') continue
    const record = lookup.get('circle')
    setNested(messages[lang], SHAPE_CIRCLE_KEY, record?.[lang] ?? 'Circle')
  }

  const mappedOrigins = new Set(Object.keys(ORIGIN_TO_KEY).map((o) => o.toLowerCase()))
  for (const [originLower, record] of lookup) {
    const origin = record.origin
    if (mappedOrigins.has(originLower)) continue
    const slug = slugifyContent(origin)
    if (!slug) continue
    const contentKey = `content.${slug}`
    for (const lang of SUPPORTED_LOCALES) {
      const value = record[lang] ?? (lang === 'en' ? origin : record.en ?? origin)
      setNested(messages[lang], contentKey, value)
    }
  }

  return messages
}

async function main() {
  const apiUrl = loadApiUrl()
  console.log(`API: ${apiUrl}`)
  mkdirSync(localesDir, { recursive: true })

  const apiItems = await fetchApiLanguages(apiUrl)
  console.log(`API records: ${apiItems.length}`)

  const lookup = buildLookup(apiItems)
  const messages = buildLocaleMessages(lookup)

  for (const lang of SUPPORTED_LOCALES) {
    const outPath = join(localesDir, `${lang}.json`)
    writeFileSync(outPath, `${JSON.stringify(messages[lang], null, 2)}\n`, 'utf8')
    console.log(`Wrote ${outPath}`)
  }
}

main().catch((err) => {
  console.error(err)
  process.exit(1)
})
