/** Os caracteres que o Pix aceita, sem pontos nas pontas ou repetidos, e um domínio com ponto. */
const EMAIL = /^[a-z\d!#$%&'*+/=?^_`{|}~-]+(?:\.[a-z\d!#$%&'*+/=?^_`{|}~-]+)*@(?:[a-z\d](?:[a-z\d-]{0,61}[a-z\d])?\.)+[a-z]{2,}$/i

export function isEmail(text: string): boolean {
  return EMAIL.test(text)
}
