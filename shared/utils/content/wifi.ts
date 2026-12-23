import type { ContentCodec, FieldErrors, WifiFields, WifiSecurity } from '../../types/content'
import { utf8ByteLength } from '../qr-options'
import { toRecord } from './record'

/** Limite do nome da rede no padrão Wi-Fi, em bytes. */
const SSID_MAX_BYTES = 32

export const WIFI_SECURITIES = ['WPA', 'WEP', 'nopass'] as const satisfies readonly WifiSecurity[]

/** 8 a 63 caracteres ASCII visíveis, ou a chave de 64 dígitos hexadecimais. */
const WPA_PASSWORD = /^(?:[\x20-\x7e]{8,63}|[\da-f]{64})$/i
/** 5 ou 13 caracteres ASCII visíveis, ou 10 ou 26 dígitos hexadecimais. */
const WEP_PASSWORD = /^(?:[\x20-\x7e]{5}|[\x20-\x7e]{13}|[\da-f]{10}|[\da-f]{26})$/i

function isWifiSecurity(value: unknown): value is WifiSecurity {
  return WIFI_SECURITIES.some(security => security === value)
}

/** Caracteres que separam os campos no formato `WIFI:` ganham uma `\` antes. */
function escapeWifi(text: string): string {
  return text.replace(/[\\;,":]/g, '\\$&')
}

function ssidError(ssid: string): string | null {
  if (ssid === '') return 'Preencha o nome da rede.'
  if (utf8ByteLength(ssid) > SSID_MAX_BYTES) {
    return `O nome da rede é longo demais. O limite é ${SSID_MAX_BYTES} caracteres, e acentos contam em dobro.`
  }
  return null
}

function passwordError(security: WifiSecurity, password: string): string | null {
  if (security === 'WPA' && !WPA_PASSWORD.test(password)) return 'A senha WPA tem de 8 a 63 caracteres, sem acentos.'
  if (security === 'WEP' && !WEP_PASSWORD.test(password)) {
    return 'A senha WEP tem 5 ou 13 caracteres, ou 10 ou 26 dígitos hexadecimais.'
  }
  return null
}

/**
 * Wi-Fi no formato do ZXing, lido pelas câmeras de Android e iPhone:
 * https://github.com/zxing/zxing/wiki/Barcode-Contents#wi-fi-network-config-android-ios-11
 * Os espaços nas pontas do nome e da senha contam, então nada é cortado.
 */
export const wifiCodec: ContentCodec<WifiFields> = {
  label: 'Wi-Fi',
  empty: () => ({ ssid: '', security: 'WPA', password: '', hidden: false }),
  build({ ssid, security, password, hidden }) {
    const errors: FieldErrors<WifiFields> = {}
    const ssidMessage = ssidError(ssid)
    const passwordMessage = passwordError(security, password)
    if (ssidMessage) errors.ssid = ssidMessage
    if (passwordMessage) errors.password = passwordMessage
    if (ssidMessage || passwordMessage) return { ok: false, errors }

    const parts = [`T:${security}`, `S:${escapeWifi(ssid)}`]
    if (security !== 'nopass') parts.push(`P:${escapeWifi(password)}`)
    if (hidden) parts.push('H:true')
    return { ok: true, data: `WIFI:${parts.join(';')};;` }
  },
  read(value) {
    const { ssid, security, password, hidden } = toRecord(value) ?? {}
    if (typeof ssid !== 'string' || typeof password !== 'string' || typeof hidden !== 'boolean') return null
    return isWifiSecurity(security) ? { ssid, security, password, hidden } : null
  },
  summarize: ({ ssid }) => ssid
}
