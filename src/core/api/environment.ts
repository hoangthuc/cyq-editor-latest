/**
 * Cấu hình môi trường — port từ `src/functions/environments.js` của source cũ.
 * Detect theo hostname/origin rồi chọn nhóm biến VITE_* tương ứng (ed/local/dev/qc/live),
 * fallback về biến mặc định.
 */
export interface EnvironmentConfig {
  env: string
  apiUrl: string
  baseUrl: string
  mediaUrl: string
  productUrl: string
  domain: string
}

type Env = ImportMetaEnv

function pick(env: Env, suffixKey: keyof ImportMetaEnv, baseKey: keyof ImportMetaEnv): string {
  return (env[suffixKey] as string) || (env[baseKey] as string) || ''
}

export function detectEnvironment(): EnvironmentConfig {
  const env = import.meta.env
  const hostname = typeof window !== 'undefined' ? window.location.hostname : ''
  const currentUrl = typeof window !== 'undefined' ? window.location.origin : ''

  const domainLocal = env.VITE_DOMAIN_LOCAL
  const domainDev = env.VITE_DOMAIN_DEV
  const domainQC = env.VITE_DOMAIN_QC
  const domainLive = env.VITE_DOMAIN_LIVE
  const domainED = env.VITE_DOMAIN_ED

  const build = (
    name: string,
    api: keyof ImportMetaEnv,
    base: keyof ImportMetaEnv,
    media: keyof ImportMetaEnv,
    product: keyof ImportMetaEnv,
    domain: string | undefined,
  ): EnvironmentConfig => ({
    env: name,
    apiUrl: pick(env, api, 'VITE_API_URL'),
    baseUrl: pick(env, base, 'VITE_BASE_URL'),
    mediaUrl: pick(env, media, 'VITE_API_MEDIA'),
    productUrl: pick(env, product, 'VITE_CREATE_PRODUCT'),
    domain: domain || env.VITE_DOMAIN || '',
  })

  if (hostname === domainED || hostname === 'localhost' || hostname === '127.0.0.1') {
    return build('ed', 'VITE_API_URL_ED', 'VITE_BASE_URL_ED', 'VITE_API_MEDIA_ED', 'VITE_CREATE_PRODUCT_ED', domainED)
  }
  if (hostname === domainLocal || hostname.includes('ckzzf.local.com')) {
    return build('local', 'VITE_API_URL_LOCAL', 'VITE_BASE_URL_LOCAL', 'VITE_API_MEDIA_LOCAL', 'VITE_CREATE_PRODUCT_LOCAL', domainLocal)
  }
  if (currentUrl === domainDev || hostname.includes('dev-ckzzf.krarks.com')) {
    return build('dev', 'VITE_API_URL_DEV', 'VITE_BASE_URL_DEV', 'VITE_API_MEDIA_DEV', 'VITE_CREATE_PRODUCT_DEV', domainDev)
  }
  if (currentUrl === domainQC || hostname.includes('cyq2023.krarks.com')) {
    return build('qc', 'VITE_API_URL_QC', 'VITE_BASE_URL_QC', 'VITE_API_MEDIA_QC', 'VITE_CREATE_PRODUCT_QC', domainQC)
  }
  if (currentUrl === domainLive || hostname.includes('beta.cyq2023.com')) {
    return build('live', 'VITE_API_URL_LIVE', 'VITE_BASE_URL_LIVE', 'VITE_API_MEDIA_LIVE', 'VITE_CREATE_PRODUCT_LIVE', domainLive)
  }

  return {
    env: 'default',
    apiUrl: env.VITE_API_URL ?? '',
    baseUrl: env.VITE_BASE_URL ?? '',
    mediaUrl: env.VITE_API_MEDIA ?? '',
    productUrl: env.VITE_CREATE_PRODUCT ?? '',
    domain: env.VITE_DOMAIN ?? '',
  }
}

let cached: EnvironmentConfig | null = null

export function getEnvironmentConfig(): EnvironmentConfig {
  if (!cached) cached = detectEnvironment()
  return cached
}
