/** Um campo do BR Code: id, tamanho com dois dígitos e valor. */
export function brCodeField(id: string, value: string): string {
  return `${id}${String(value.length).padStart(2, '0')}${value}`
}

/** CRC16 do BR Code: polinômio 0x1021, valor inicial 0xFFFF, quatro hexadecimais maiúsculos. Só para texto ASCII. */
export function crc16(text: string): string {
  let crc = 0xFFFF
  for (let i = 0; i < text.length; i++) {
    crc ^= text.charCodeAt(i) << 8
    for (let bit = 0; bit < 8; bit++) {
      crc = (crc & 0x8000 ? (crc << 1) ^ 0x1021 : crc << 1) & 0xFFFF
    }
  }
  return crc.toString(16).toUpperCase().padStart(4, '0')
}

/** Fecha o BR Code com o campo 63, cujo CRC cobre tudo o que vem antes, incluindo o próprio "6304". */
export function sealBrCode(fields: string): string {
  const payload = `${fields}6304`
  return payload + crc16(payload)
}
