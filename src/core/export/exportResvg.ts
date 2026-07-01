/**
 * Rasterize SVG -> PNG — port resvgSvgToPngDataUrl / svgToPngDataUrl (function.js cũ).
 */
import { Resvg, initWasm } from '@resvg/resvg-wasm'
import resvgWasmUrl from '@resvg/resvg-wasm/index_bg.wasm?url'
import { loadFontBuffersForExport } from './exportFonts'
import type { FontItem } from '@/shared/types/editor'

let isResvgInitialized = false

async function ensureResvg(): Promise<void> {
  if (isResvgInitialized) return
  const wasmBinary = await fetch(resvgWasmUrl).then((r) => r.arrayBuffer())
  await initWasm(wasmBinary)
  isResvgInitialized = true
}

function uint8ToBase64(uint8Array: Uint8Array): string {
  let binary = ''
  const chunkSize = 0x8000
  for (let i = 0; i < uint8Array.length; i += chunkSize) {
    binary += String.fromCharCode(...uint8Array.subarray(i, i + chunkSize))
  }
  return btoa(binary)
}

async function resolveResvgImages(resvg: InstanceType<typeof Resvg>): Promise<void> {
  const images = resvg.imagesToResolve()
  if (!images?.length) return
  await Promise.all(
    images.map(async (url: string) => {
      try {
        const response = await fetch(url)
        const buffer = new Uint8Array(await response.arrayBuffer())
        resvg.resolveImage(url, buffer)
      } catch {
        /* ignore */
      }
    }),
  )
}

export async function resvgSvgToPngDataUrl(
  svgString: string,
  targetWidth: number,
  targetHeight: number,
  fontList: FontItem[],
  fontFamilies: string[] = [],
): Promise<string> {
  await ensureResvg()
  const fontBuffers = await loadFontBuffersForExport(fontList, fontFamilies)
  const resvg = new Resvg(svgString, {
    fitTo: { mode: 'width', value: targetWidth },
    font: {
      loadSystemFonts: false,
      fontBuffers,
      defaultFontFamily: 'Roboto',
      sansSerifFamily: 'Roboto',
    },
    textRendering: 1,
    shapeRendering: 2,
  })
  await resolveResvgImages(resvg)
  const pngData = resvg.render()
  return `data:image/png;base64,${uint8ToBase64(pngData.asPng())}`
}

export function svgToPngDataUrl(
  svgString: string,
  targetWidth: number,
  targetHeight: number,
): Promise<string> {
  return new Promise((resolve, reject) => {
    const img = new Image()
    const blob = new Blob([svgString], { type: 'image/svg+xml;charset=utf-8' })
    const url = URL.createObjectURL(blob)
    img.onload = () => {
      const el = document.createElement('canvas')
      el.width = targetWidth
      el.height = targetHeight
      const ctx = el.getContext('2d')
      if (!ctx) {
        URL.revokeObjectURL(url)
        reject(new Error('Canvas 2D context unavailable'))
        return
      }
      ctx.drawImage(img, 0, 0, targetWidth, targetHeight)
      URL.revokeObjectURL(url)
      resolve(el.toDataURL('image/png'))
    }
    img.onerror = () => {
      URL.revokeObjectURL(url)
      reject(new Error('Failed to rasterize SVG'))
    }
    img.src = url
  })
}
