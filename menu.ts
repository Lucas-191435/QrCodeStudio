#!/usr/bin/env bun
// Menu dos comandos do projeto: `bun run menu` (ou `bun menu.ts`) na raiz do repositório.
// ↑↓ (ou j/k) escolhe, número pula direto, Enter executa, q sai. Sem dependências.
// Ctrl+C encerra o comando em execução (logs, dev, docker run) e volta ao menu.

import { spawn } from 'node:child_process'
import { dirname } from 'node:path'
import { emitKeypressEvents } from 'node:readline'
import { createInterface } from 'node:readline/promises'
import { fileURLToPath } from 'node:url'

const ROOT = dirname(fileURLToPath(import.meta.url))

interface MenuItem {
  label: string
  cmd: string
}

interface MenuGroup {
  title: string
  items: MenuItem[]
}

const GROUPS: MenuGroup[] = [
  {
    title: 'Docker (produção)',
    items: [
      { label: 'Como na avaliação: build + run (Ctrl+C para)', cmd: 'docker build -t qr-code-studio . && docker run --rm -p 3000:3000 qr-code-studio' },
      { label: 'Subir/atualizar em segundo plano', cmd: 'docker compose up -d --build' },
      { label: 'Build do zero (sem cache)', cmd: 'docker compose build --no-cache && docker compose up -d' },
      { label: 'Logs', cmd: 'docker compose logs -f --tail 100' },
      { label: 'Status', cmd: 'docker compose ps' },
      { label: 'Parar (libera a porta 3000)', cmd: 'docker compose down' }
    ]
  },
  {
    title: 'Desenvolvimento',
    items: [
      { label: 'Instalar dependências', cmd: 'bun install' },
      { label: 'Servidor de desenvolvimento', cmd: 'bun run dev' },
      { label: 'redes de desenvolvimento', cmd: 'bun run dev -- --host' },
      { label: 'Build de produção e preview local', cmd: 'bun run build && bun run preview' }
    ]
  },
  {
    title: 'Qualidade',
    items: [
      { label: 'Tudo: lint + typecheck + testes', cmd: 'bun run lint && bun run typecheck && bun run test' },
      { label: 'Testes', cmd: 'bun run test' },
      { label: 'Lint', cmd: 'bun run lint' },
      { label: 'Lint corrigindo o que der', cmd: 'bun run lint --fix' },
      { label: 'Typecheck', cmd: 'bun run typecheck' }
    ]
  }
]

const ITEMS = GROUPS.flatMap(group => group.items)

// Cores só num terminal de verdade (saída redirecionada recebe texto puro).
const paint = (open: number, close: number) => (s: string) => (process.stdout.isTTY ? `\x1b[${open}m${s}\x1b[${close}m` : s)
const c = {
  bold: paint(1, 22),
  dim: paint(2, 22),
  cyan: paint(36, 39),
  green: paint(32, 39),
  red: paint(31, 39)
}

const width = Math.max(...ITEMS.map(item => item.label.length)) + 2

function header(): string {
  const runtime = process.versions.bun ? `Bun ${process.versions.bun}` : `Node ${process.versions.node} (rode com Bun: bun run menu)`
  return c.dim(`${runtime} · app em http://localhost:3000 · Docker e dev usam a mesma porta`)
}

function render(selected: number): void {
  const lines = [c.bold('QR Code Studio'), header(), '']
  let index = 0
  for (const group of GROUPS) {
    lines.push(` ${c.bold(group.title)}`)
    for (const item of group.items) {
      const number = String(index + 1).padStart(2)
      const text = `${number}. ${item.label.padEnd(width)}${c.dim(item.cmd)}`
      lines.push(index === selected ? c.cyan(` › ${text}`) : `   ${text}`)
      index++
    }
  }
  lines.push('', c.dim(' ↑↓ escolhe · número pula · Enter executa · q sai'))
  // Limpa a tela e volta o cursor ao topo.
  process.stdout.write(`\x1b[2J\x1b[H${lines.join('\n')}\n`)
}

/** Roda o comando com o terminal entregue a ele. Ctrl+C encerra o comando, não o menu. */
function run(item: MenuItem): Promise<number> {
  return new Promise((resolve) => {
    process.stdout.write(`\n${c.bold('$')} ${item.cmd}\n\n`)
    const ignoreSigint = () => {}
    process.on('SIGINT', ignoreSigint)
    const child = spawn(item.cmd, { cwd: ROOT, shell: true, stdio: 'inherit' })
    child.on('exit', (code) => {
      process.off('SIGINT', ignoreSigint)
      resolve(code ?? 1)
    })
    child.on('error', (error) => {
      process.off('SIGINT', ignoreSigint)
      process.stdout.write(c.red(`\nNão foi possível executar: ${error.message}\n`))
      resolve(1)
    })
  })
}

async function waitEnter(): Promise<void> {
  const rl = createInterface({ input: process.stdin, output: process.stdout })
  try {
    await rl.question(c.dim('\nEnter para voltar ao menu '))
  }
  catch {
    // Ctrl+C aqui também volta ao menu.
  }
  finally {
    rl.close()
  }
}

/** Lê as teclas do menu: resolve com o índice escolhido, ou null para sair. */
function pick(initial: number): Promise<number | null> {
  return new Promise((resolve) => {
    let selected = initial
    let digits = ''
    let digitsTimer: ReturnType<typeof setTimeout> | undefined

    const finish = (value: number | null) => {
      process.stdin.off('keypress', onKey)
      process.stdin.setRawMode(false)
      process.stdin.pause()
      resolve(value)
    }

    const onKey = (text: string | undefined, key: { name?: string, ctrl?: boolean } = {}) => {
      if (key.name === 'up' || key.name === 'k') selected = (selected - 1 + ITEMS.length) % ITEMS.length
      else if (key.name === 'down' || key.name === 'j') selected = (selected + 1) % ITEMS.length
      else if (key.name === 'return') return finish(selected)
      else if (key.name === 'q' || key.name === 'escape' || (key.ctrl && key.name === 'c')) return finish(null)
      else if (text && /\d/.test(text)) {
        // Números de dois dígitos: junta as teclas digitadas em sequência.
        clearTimeout(digitsTimer)
        digits += text
        digitsTimer = setTimeout(() => (digits = ''), 700)
        const target = Number(digits) - 1
        if (target >= 0 && target < ITEMS.length) selected = target
      }
      render(selected)
    }

    emitKeypressEvents(process.stdin)
    process.stdin.setRawMode(true)
    process.stdin.resume()
    process.stdin.on('keypress', onKey)
    render(selected)
  })
}

/** Sem terminal interativo (ex.: entrada redirecionada): lista numerada e pergunta o número. */
async function pickByNumber(): Promise<number | null> {
  ITEMS.forEach((item, index) => console.log(`${String(index + 1).padStart(2)}. ${item.label}  ${item.cmd}`))
  const rl = createInterface({ input: process.stdin, output: process.stdout })
  const answer = await rl.question('\nNúmero do comando (Enter sai): ')
  rl.close()
  const index = Number(answer) - 1
  return index >= 0 && index < ITEMS.length ? index : null
}

async function main(): Promise<void> {
  if (!process.stdin.isTTY) {
    const index = await pickByNumber()
    if (index !== null) process.exitCode = await run(ITEMS[index]!)
    return
  }

  let selected = 0
  for (;;) {
    const index = await pick(selected)
    if (index === null) break
    selected = index

    const code = await run(ITEMS[index]!)
    process.stdout.write(code === 0 ? c.green('\n✓ Concluído\n') : c.red(`\n✗ Saiu com código ${code}\n`))
    await waitEnter()
  }
  process.stdout.write('\n')
}

void main()
