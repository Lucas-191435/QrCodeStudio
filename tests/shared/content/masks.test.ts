import { describe, expect, test } from 'bun:test'
import {
  applyMask,
  maskAmount,
  maskCnpj,
  maskCpf,
  maskEmail,
  maskMobile,
  maskPhone,
  maskTxid,
  maskUuid
} from '../../../shared/utils/content/masks'

describe('máscaras', () => {
  test.each([
    [maskCpf, '12a3b4', '123.4'],
    [maskCpf, 'abc', ''],
    [maskCpf, '123.456.789-09', '123.456.789-09'],
    [maskCpf, '123456789091111', '123.456.789-09'],
    [maskCnpj, '12abc34501de35', '12.ABC.345/01DE-35'],
    [maskCnpj, '12ABC34501DEX3Y5', '12.ABC.345/01DE-35'],
    [maskCnpj, '00.038.166/0001-05', '00.038.166/0001-05'],
    [maskMobile, '61912345678', '(61) 91234-5678'],
    [maskMobile, '+55 61 91234-5678', '(61) 91234-5678'],
    [maskMobile, '(61) 9abc1234', '(61) 91234'],
    [maskMobile, '55991234567', '(55) 99123-4567'],
    [maskMobile, '+55 (55) 99123-4567', '(55) 99123-4567'],
    [maskMobile, '619123456789', '(61) 91234-5678'],
    [maskPhone, '6132345678', '(61) 3234-5678'],
    [maskPhone, '61912345678', '(61) 91234-5678'],
    [maskPhone, '61a9b', '(61) 9'],
    [maskPhone, '55 61 3234-5678', '(61) 3234-5678'],
    [maskPhone, '5561912345678', '(61) 91234-5678'],
    [maskPhone, '559912345678', '(55) 99123-4567'],
    [maskPhone, ' +1 (202) 555-0100', '+12025550100'],
    [maskPhone, '+', '+'],
    [maskPhone, '+1234567890123456', '+123456789012345'],
    [maskEmail, ' a @b.com ', 'a@b.com'],
    [maskUuid, '123E4567E12B12D1A456426655440000', '123e4567-e12b-12d1-a456-426655440000'],
    [maskUuid, '12xz3e', '123e'],
    [maskAmount, 'R$ 1.234,50', '1.234,50'],
    [maskAmount, '-10abc', '0,10'],
    [maskAmount, '1', '0,01'],
    [maskAmount, '0,105', '1,05'],
    [maskAmount, '1.234,567', '12.345,67'],
    [maskAmount, '123456789', '1.234.567,89'],
    [maskAmount, '0,0', ''],
    [maskAmount, '9.999.999.999,999', '9.999.999.999,99'],
    [maskTxid, 'PEDIDO 123-á', 'PEDIDO123'],
    [maskTxid, 'a'.repeat(30), 'a'.repeat(25)]
  ])('%#: %p %p', (mask, text, expected) => {
    expect(mask(text)).toBe(expected)
    expect(mask(expected)).toBe(expected)
  })
})

describe('applyMask', () => {
  test('no valor, o cursor mantém os números à sua direita', () => {
    // Digitou o 9 em "1.2|34,50".
    expect(applyMask(maskAmount, '1.2934,50', 4)).toEqual({ value: '12.934,50', caret: 4 })
    // Apagou o 2 de "1.2|34,50".
    expect(applyMask(maskAmount, '1.34,50', 2)).toEqual({ value: '134,50', caret: 1 })
    // Apagou a vírgula: ela volta, e o cursor passa para antes dela.
    expect(applyMask(maskAmount, '1050', 2)).toEqual({ value: '10,50', caret: 2 })
    expect(applyMask(maskAmount, '0,105', 5)).toEqual({ value: '1,05', caret: 4 })
  })

  test('digitando no fim, o cursor acompanha a pontuação', () => {
    expect(applyMask(maskCpf, '1234', 4)).toEqual({ value: '123.4', caret: 5 })
  })

  test('no meio, o cursor fica depois do mesmo caractere', () => {
    // Apagou o 3 de 123.456.789-09
    expect(applyMask(maskCpf, '12.456.789-09', 2)).toEqual({ value: '124.567.890-9', caret: 2 })
    // Digitou 9 depois do 2
    expect(applyMask(maskCpf, '1293.456.789-0', 3)).toEqual({ value: '129.345.678-90', caret: 3 })
  })

  test('uma letra no meio não move o cursor', () => {
    expect(applyMask(maskCpf, '12x3.456', 3)).toEqual({ value: '123.456', caret: 2 })
    expect(applyMask(maskEmail, 'a@ b.com', 3)).toEqual({ value: 'a@b.com', caret: 2 })
  })
})
