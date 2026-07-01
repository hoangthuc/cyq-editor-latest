#!/usr/bin/env node
/**
 * One-time codemod: useTranslate + origin t('...') → useI18n + structured keys.
 */
import { readFileSync, writeFileSync } from 'node:fs'
import { globSync } from 'node:fs'
import { join, dirname } from 'node:path'
import { fileURLToPath } from 'node:url'
import { ORIGIN_TO_KEY } from './i18n-key-map.mjs'

const root = join(dirname(fileURLToPath(import.meta.url)), '..')
const srcDir = join(root, 'src')

const files = [
  ...globSync('**/*.{vue,ts}', { cwd: srcDir }).map((f) => join(srcDir, f)),
].filter(
  (f) =>
    !f.includes('/shared/i18n/locales/') &&
    !f.includes('useTranslate.ts') &&
    !f.includes('languageCatalog.ts') &&
    !f.includes('mergeLanguageCatalog.ts') &&
    !f.includes('editorLanguageKeys.ts'),
)

function escapeRe(s) {
  return s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
}

function migrateContent(content) {
  let out = content

  // origin t('...') and t("...") including multiline
  const sorted = Object.entries(ORIGIN_TO_KEY).sort((a, b) => b[0].length - a[0].length)
  for (const [origin, key] of sorted) {
    const escaped = escapeRe(origin)
    out = out.replace(new RegExp(`t\\(\\s*'${escaped.replace(/\n/g, '\\n')}'\\s*\\)`, 'g'), `t('${key}')`)
    out = out.replace(new RegExp(`t\\(\\s*"${escaped.replace(/\n/g, '\\n')}"\\s*\\)`, 'g'), `t('${key}')`)
    // template literals in JS like t(`Saving`)
    out = out.replace(new RegExp(`t\\(\\s*\`${escaped}\`\\s*\\)`, 'g'), `t('${key}')`)
  }

  // shape circle in dev toolbar
  out = out.replace(/t\('editor\.text\.path\.circle'\)/g, "t('editor.shape.circle')")

  // useTranslate → useI18n
  if (out.includes('useTranslate')) {
    out = out.replace(
      /import \{ useTranslate \} from '@\/shared\/composables\/useTranslate'\n?/g,
      "import { useI18n } from 'vue-i18n'\n",
    )
    out = out.replace(/const t = useTranslate\(\)/g, "const { t } = useI18n()")
  }

  // item.label → item.labelKey for menu
  out = out.replace(/t\(item\.label\)/g, 't(item.labelKey)')

  // dynamic API content patterns
  out = out.replace(/\bt\(tag\.name\)/g, 'translateContent(tag.name)')
  out = out.replace(/\bt\(group\.name\)/g, 'translateContent(group.name)')
  out = out.replace(/\bt\(store\.parentCategory\.name\)/g, 'translateContent(store.parentCategory.name)')
  out = out.replace(
    /\bt\(store\.currentCategory\?\.name \? t\(store\.currentCategory\.name\) : ''\)/g,
    "store.currentCategory?.name ? translateContent(store.currentCategory.name) : ''",
  )
  out = out.replace(
    /\{\{ store\.currentCategory\?\.name \? t\(store\.currentCategory\.name\) : '' \}\}/g,
    '{{ store.currentCategory?.name ? translateContent(store.currentCategory.name) : \'\' }}',
  )
  out = out.replace(
    /props\.templateItem\.name \? t\(props\.templateItem\.name\) : ''/g,
    "props.templateItem.name ? translateContent(props.templateItem.name) : ''",
  )
  out = out.replace(/\bt\(p\.name\)/g, 'translateContent(p.name)')
  out = out.replace(/\bt\(modeTitle\)/g, 'translateContent(modeTitle)')

  // photo/text tool labelKey arrays - manual follow-up if needed
  out = out.replace(/\bt\(item\.label\)/g, "t(item.labelKey)")
  out = out.replace(/\bt\(p\.label\)/g, "t(p.labelKey)")
  out = out.replace(/\bt\(preset\.label\)/g, "t(preset.labelKey)")
  out = out.replace(/\bt\(field\.label\)/g, "t(field.labelKey)")
  out = out.replace(/\bt\(tab\.label\)/g, "t(tab.labelKey)")

  // add translateContent import if used
  if (out.includes('translateContent(') && !out.includes("from '@/shared/i18n/translateContent'")) {
    const importLine = "import { translateContent } from '@/shared/i18n/translateContent'\n"
    if (out.includes("import { useI18n } from 'vue-i18n'\n")) {
      out = out.replace("import { useI18n } from 'vue-i18n'\n", `import { useI18n } from 'vue-i18n'\n${importLine}`)
    } else if (out.match(/^import .+ from 'vue'\n/m)) {
      out = out.replace(/^import .+ from 'vue'\n/m, (m) => `${m}${importLine}`)
    } else {
      out = `${importLine}${out}`
    }
  }

  return out
}

let changed = 0
for (const file of files) {
  const before = readFileSync(file, 'utf8')
  const after = migrateContent(before)
  if (after !== before) {
    writeFileSync(file, after, 'utf8')
    changed++
    console.log('updated', file.replace(root + '/', ''))
  }
}
console.log(`Done. ${changed} files updated.`)
