# QR Code Studio

Gerador de QR Codes feito com **Nuxt 4 + TypeScript**, rodando com **Bun**. Você escolhe o que o QR Code vai levar (texto, URL, Wi-Fi, contato, WhatsApp, Pix ou link de loja de apps), define tamanho, cores e formato, e a imagem é gerada na hora pela API pública do [goQR.me](https://goqr.me/api/). Os QR Codes que você salvar (os últimos 10) ficam num histórico do navegador e podem ser reabertos, editados ou baixados.

## Como rodar

Só é preciso **Docker** e **conexão com a internet** (para a API do goQR.me).

```bash
# 1. Clonar (ou baixar e descompactar o .zip)
git clone <url-do-repositório> qr-code-studio
cd qr-code-studio

# 2. Buildar a imagem
docker build -t qr-code-studio .

# 3. Rodar o container
docker run -p 3000:3000 qr-code-studio
```

A aplicação sobe em **http://localhost:3000**, em modo produção. `Ctrl+C` para o container.

O mesmo também funciona com `docker compose up --build`.

### Porta e variáveis de ambiente

Nenhuma variável é obrigatória: a imagem já vem com os valores abaixo.

| Variável | Padrão | Para que serve |
| --- | --- | --- |
| `PORT` | `3000` | Porta do servidor dentro do container. |
| `HOST` | `0.0.0.0` | Interface em que o servidor escuta. |
| `NUXT_GOQR_BASE_URL` | `https://api.qrserver.com/v1/create-qr-code/` | Endereço da API do goQR.me. Útil para apontar para outro servidor ou simular falhas. |
| `NUXT_RATE_LIMIT_ENABLED` | `true` | Liga o limite de requisições do `/api/qr` (ver "Segurança"). |
| `NUXT_RATE_LIMIT_CAPACITY` | `60` | Quantas requisições podem chegar de uma vez. |
| `NUXT_RATE_LIMIT_REFILL_PER_MINUTE` | `60` | Quantas requisições voltam a ficar disponíveis por minuto. |
| `NUXT_RATE_LIMIT_TRUST_PROXY` | `false` | Identifica o cliente pelo `X-Forwarded-For`. Ligue só atrás de um proxy reverso confiável. |

Exemplo, subindo na porta 8080 da sua máquina: `docker run -p 8080:3000 qr-code-studio`.

Em produção, o container também roda com o sistema de arquivos só de leitura e sem privilégios extras, porque o servidor não escreve em disco:

```bash
docker run --read-only --cap-drop ALL --security-opt no-new-privileges -p 3000:3000 qr-code-studio
```

### Desenvolvimento (opcional)

Com [Bun](https://bun.sh) 1.5.0 instalado:

| Comando | O que faz |
| --- | --- |
| `bun run menu` | Menu interativo com todos os comandos abaixo e os de Docker (setas ou número, Enter executa). |
| `bun install` | Instala as dependências. |
| `bun run dev` | Servidor de desenvolvimento em http://localhost:3000. |
| `bun run test` | Testes unitários (`bun test`). |
| `bun run lint` | ESLint. |
| `bun run typecheck` | Checagem de tipos (`vue-tsc`). |
| `bun run build` e `bun run preview` | Build de produção e servidor local dele. |

## Funcionalidades

- **Geração:** conteúdo de sete tipos, tamanho (atalhos de 150, 300, 500 e 1000 px, ou um valor de 10 a 1000), cor do QR, cor de fundo e formato (PNG, JPEG ou SVG).
- **Tipos de conteúdo.** Cada tipo tem os seus campos, e a app monta o texto do QR Code no formato que os celulares reconhecem. Trocar de tipo não apaga o que já foi preenchido nos outros.

  | Tipo | O que a pessoa preenche | O que vai no QR Code |
  | --- | --- | --- |
  | **Texto** (padrão) | Qualquer texto | O texto, exatamente como foi digitado |
  | **URL** | Um endereço `http` ou `https` | O endereço, com `https://` na frente se faltar |
  | **Wi-Fi** | Rede, segurança (WPA/WPA2, WEP ou aberta), senha e rede oculta | O formato `WIFI:`, que oferece conectar |
  | **Contato** | Nome, telefone, e-mail, site, empresa e cargo | Um vCard 3.0, que oferece salvar o contato |
  | **WhatsApp** | Número e, se quiser, uma mensagem | O link `https://wa.me/…`, que abre a conversa com a mensagem já escrita |
  | **Pix** | Chave (CPF, CNPJ, celular, e-mail ou aleatória), nome, cidade e, se quiser, valor, identificador e descrição | Um Pix estático no padrão BR Code do Banco Central |
  | **Loja de apps** | Um link da App Store ou do Google Play | O link |

- **Validação no formulário:** mensagem em cada campo, ao sair dele ou ao gerar, foco no primeiro campo com erro, campos que só aceitam o que faz sentido (CPF e celular ignoram letras e ganham a pontuação sozinhos), conferência dos dígitos do CPF e do CNPJ, inclusive o CNPJ com letras, contador de bytes do conteúdo e aviso quando o contraste entre as cores é baixo demais para leitores de QR Code.
- **Destaque:** a imagem gerada, com estados de vazio, carregando, erro (com "Tentar de novo" quando faz sentido) e sucesso.
- **Gerar e depois salvar.** "Gerar QR Code" mostra o resultado no Destaque sem gravar nada. Depois da primeira geração aparece o "Salvar no histórico", que grava o que o Destaque mostra, sem chamar a API de novo. Ele fica bloqueado, com uma dica, quando o formulário mudou depois de gerar ou quando aquele QR Code já está salvo. Gerar algo que já está no histórico só marca o item.
- **QR Code não salvo:** reexibir ou editar um item com um QR gerado e ainda não salvo pede para descartá-lo antes. F5 ou fechar a aba nesse estado mostra o aviso do navegador. Excluir outro item ou limpar o histórico não mexe no QR não salvo.
- **Download** do arquivo com o nome e a extensão certos (ex.: `qr-supranet-com-br.svg`), salvo ou não.
- **Histórico** dos últimos 10 QR Codes, salvo no `localStorage`: sobrevive ao F5 e a fechar o navegador. Cada item mostra um resumo legível, como o nome da rede ou do contato, sem a senha nem a chave Pix. Clicar num item recarrega o formulário, com o tipo e os campos como foram digitados, e o Destaque. A mesma configuração nunca aparece duas vezes. Com o histórico cheio, um aviso junto do "Salvar no histórico" diz qual item, o mais antigo, vai sair, e outro confirma depois de salvar. Dá para limpar tudo, com confirmação.
- **Editar e excluir itens do histórico.** "Editar" abre o item no formulário, com o aviso "Editando" e dois botões. "Gerar QR Code" mostra a nova versão no Destaque, sem mexer no histórico. "Salvar alterações" só fica habilitado depois de gerar a versão atual do formulário; ele substitui o item, que sobe para o topo, sem virar um item novo e sem chamar a API de novo. Se a edição deixar o item igual a outro do histórico, o "Gerar" é bloqueado com um aviso, sem chamar a API. Sair da edição com uma versão gerada e não salva pede confirmação; em "Cancelar", descartar volta o formulário ao item original. Salvar sem mudar nada só sobe o item para o topo. Se a geração falhar, o item não muda. "Excluir" pede confirmação e leva o foco para o item vizinho.
- **Preferências padrão.** "Usar como padrão" salva no navegador o tamanho, as cores e o formato atuais, e o formulário passa a abrir com eles. "Restaurar padrão original" volta a 300 px, preto sobre branco, PNG. O conteúdo nunca é salvo junto, e abrir um item do histórico não muda as preferências.
- **Compartilhar por link.** O botão "Compartilhar", no Destaque, entrega um link do QR Code exibido, salvo ou não. No computador ele copia o link; em aparelhos de toque, abre o menu de compartilhamento. Se o navegador não permitir copiar, o link aparece num campo para copiar à mão.
  - **Quem abre o link** vê a página `/qr`, só com aquele QR Code, o conteúdo escrito, "Baixar" e "Criar o meu QR Code". Ela não mexe no histórico nem nas preferências de quem abre, e nunca redireciona sozinha para o conteúdo.
  - **Não viram link:** Wi-Fi, contato, Pix e códigos de verificação em duas etapas (`otpauth:`), mesmo colados no tipo Texto. Nesses casos, a app sugere baixar a imagem.
  - **Limite de 2.000 caracteres** no link inteiro: cerca de 1.400 caracteres de conteúdo, ou menos com acentos e emojis.
  - **Em `localhost`, o link só abre na própria máquina.** Ele usa o endereço em que a app foi aberta. Para enviar a outra pessoa, a app precisa estar num endereço que ela alcance.
- **Tour guiado.** O botão "Como funciona", no cabeçalho, explica a tela em cinco passos: tipo de conteúdo, visual, gerar e salvar, Destaque e histórico. Ele só abre pelo botão e não muda nada: não preenche, não gera e não salva. Funciona com o mouse, o toque e o teclado (setas, Enter e Esc), e ao fechar a página volta para onde estava.
- **Feedback:** avisos curtos (toasts) ao gerar (dizendo o que fazer para salvar), ao salvar no histórico, ao salvar uma edição, ao carregar do histórico, ao baixar, ao excluir, ao limpar e quando algo falha.
- **Acessibilidade e responsividade:** funciona a partir de 360 px de largura, navegação por teclado, link "Ir para o conteúdo", contraste AA nas cores e respeito a "reduzir movimento".

## Arquitetura

```
app/                     interface (Vue), roda no navegador e no SSR
├── pages/index.vue      a página principal: liga formulário, Destaque e histórico
├── pages/qr.vue         a página que abre um link compartilhado
├── layouts/default.vue  cabeçalho (com o botão do tour), rodapé e área dos avisos
├── components/          agrupados por parte da tela, usados pelo nome do arquivo
│   ├── ui/              AppIcon, AppIconSprite, AppToasts, AppConfirmDialog, AppTour, TextField, FieldError…
│   ├── form/            QrForm e os campos (tipo, tamanho, cores, formato)
│   │   └── content/     um componente por tipo de conteúdo
│   ├── highlight/       QrHighlight, QrStage (imagem, carregando e erro), QrShare
│   └── history/         QrHistory, QrHistoryItem
├── composables/         useQrGenerator, useQrDownload, useShareLink, usePreferredAppearance, useToast, useVisitedFields
├── stores/              stores Pinia: history.ts e preferences.ts
├── repositories/        adaptadores localStorage: local-history.ts e local-preferences.ts
├── plugins/             history.client.ts e preferences.client.ts: ligam cada store ao adaptador
├── utils/               cliente do proxy, nome do arquivo, opções do formulário, passos e posição do tour…
└── assets/css/main.css  Tailwind CSS v4 e os tokens da identidade visual
server/                  Nitro (servidor do Nuxt)
├── api/qr.get.ts        GET /api/qr: proxy para o goQR.me
├── utils/goqr.ts        chamada ao goQR, timeout e classificação de erros
├── utils/rate-limit.ts  limite de requisições (token bucket), sem dependência do Nitro
├── utils/qr-rate-limit.ts liga o limite ao /api/qr: configuração e chave do cliente
└── plugins/shutdown.ts  encerra o servidor ao receber SIGTERM/SIGINT
shared/                  código usado pelos dois lados, sem dependência do Nuxt
├── types/               QrConfig, Content, QrError, HistoryItem, HistoryRepository, QrPreferences…
└── utils/               validação, montagem das URLs, link compartilhado, regras do histórico, contraste
    └── content/         um arquivo por tipo: monta, valida, lê e resume o conteúdo
tests/                   testes com bun test (shared/, app/ e server/)
```

**Regras de dependência:** componentes falam com composables e stores, nunca com `fetch` ou `localStorage`. Regras de negócio (validação, limites, montagem de URL, inserção no histórico) ficam em `shared/`, como funções puras. Assim o navegador e o servidor validam com o mesmo código, e tudo isso é testável sem o Nuxt.

### Decisões técnicas

- **Salvar é uma ação explícita.** O enunciado fala em histórico dos QR Codes gerados. Escolhi gravar só o que a pessoa salva: assim o histórico guarda o que ela quis manter, e não cada teste de cor ou tamanho, e o aviso "ao salvar no histórico" corresponde a uma ação de verdade. Depois de cada geração, um aviso explica como salvar. O gerador só mostra a imagem; quem grava é a página, com o mesmo fluxo para criar e para editar.
- **Proxy no servidor (`server/api/qr`)** em vez de chamar o goQR.me direto do navegador. Detalhes na seção seguinte.
- **Histórico atrás de uma interface.** A store Pinia depende só de `HistoryRepository` (`list`, `add`, `replace`, `remove`, `clear`). A implementação entregue grava no `localStorage`, como o enunciado pede. A interface é assíncrona mesmo com o `localStorage` síncrono, para que um adaptador remoto entre sem mudar a store nem os componentes.
- **Histórico só no navegador.** O `localStorage` não existe no servidor. Por isso o HTML do servidor vem com um esqueleto no lugar da lista, e o histórico é lido depois que a página carrega, sem diferença de hidratação. O que está salvo é validado na leitura: dados corrompidos, de outra versão ou inválidos são descartados sem quebrar a página. Se o navegador bloquear o armazenamento ou ele encher, a app avisa e o histórico vale só até fechar a aba.
- **Preferências no mesmo padrão do histórico:** interface de repositório, adaptador `localStorage` e leitura depois da hidratação. O HTML do servidor vem com o padrão original, então quem tem preferências salvas pode ver a troca por um instante. Evitar isso exigiria um cookie enviado em toda requisição. Se a pessoa mexer no tamanho, nas cores ou no formato antes de a leitura terminar, vale o que ela escolheu.
- **O link compartilhado leva a configuração inteira**, em `/qr#1.<dados>`, em vez de um código curto que aponta para um banco. O container da avaliação roda sem volume, então links curtos parariam de abrir quando ele fosse removido.
  - Os dados são um JSON em base64url, porque o roteador do Nuxt reescreve o que vem depois do `#` e um conteúdo com `%26` chegaria alterado.
  - O `1` é a versão do formato. Se ele mudar, os links já enviados continuam abrindo pelo leitor da versão 1.
- **Tour sem biblioteca.** O `<dialog>` nativo já prende o foco, bloqueia a página e fecha com Esc. Sobra calcular a posição do balão, em funções puras com testes (`app/utils/tour.ts`). Uma biblioteca pronta, como o driver.js, custaria cerca de 17 kB comprimidos e ainda precisaria ser adaptada à identidade visual. Os componentes só levam um atributo `data-tour` e não conhecem o tour.
- **O histórico guarda a configuração, não a imagem.** A imagem "sempre vem da API". As miniaturas são pedidas ao proxy com 96 px, em vez do tamanho original, e com `loading="lazy"`.
- **O tipo de conteúdo é da app, não da API.** O goQR.me só codifica um texto. Cada tipo é um módulo de funções puras em `shared/utils/content/` que monta esse texto, então o proxy e a chamada à API são os mesmos para todos, e um tipo novo não mexe neles.
- **O histórico guarda o tipo e os campos**, além do texto montado, em vez de deduzir o tipo pelo texto. Assim a edição reabre o que a pessoa digitou ("João" num Pix volta com acento, embora o padrão exija "Joao" no QR Code). Na leitura, a app monta o texto de novo a partir dos campos: se não bater com o salvo, ou se o item não tiver tipo, ele abre como Texto, sem se perder.
- **Bun no desenvolvimento e na produção.** Os scripts usam `bun --bun`, para o Bun ser o runtime também no desenvolvimento, mesmo com o Node instalado. O Nitro usa o preset `bun`, e o container roda `bun run .output/server/index.mjs`. A versão é fixa (`packageManager: bun@1.5.0` e a imagem `oven/bun:1.5.0`), e o `bun.lock` é versionado e instalado com `--frozen-lockfile`. Assim, a imagem montada hoje e daqui a um mês usa as mesmas versões. Os testes também rodam no Bun (`bun test`).
- **Docker em duas fases.** A primeira instala as dependências e faz o build. A segunda, sobre `oven/bun:1.5.0-slim`, leva só a pasta `.output` e roda com o usuário `bun`, sem root: sem código-fonte e sem `node_modules`. Como o Bun é o processo principal do container e não trata sinais por padrão, um plugin do servidor encerra o processo ao receber `SIGTERM`/`SIGINT`. Sem ele, o `Ctrl+C` e o `docker stop` ficariam travados.
- **Tailwind CSS v4.** As cores, a fonte (Titillium Web), a escala de texto, as sombras e as animações estão no `@theme` de `app/assets/css/main.css`, com o contraste de cada cor comentado. A paleta padrão do Tailwind foi desligada: só existem as cores do projeto. As cores partem da identidade da Supranet, ajustadas para contraste AA.
- **Testes:** 461 testes unitários com `bun test`. Eles cobrem a validação, os sete tipos de conteúdo (com o exemplo do manual do Pix conferido caractere por caractere), a montagem das URLs, o proxy (com um goQR falso), o limite de requisições (com relógio falso), o cliente do navegador, a posição do tour na tela, as regras do histórico e do QR não salvo (quando o "Salvar" fica livre, o que pede confirmação), o link compartilhado (ida e volta, links alterados e bloqueios), o adaptador `localStorage` (cheio, corrompido e bloqueado), as preferências e as stores com um repositório falso.

## Integração com o goQR.me

O navegador nunca chama o goQR.me direto. Ele pede a imagem ao nosso endpoint:

```
GET /api/qr?data=<conteúdo>&size=300&color=%23000000&bgColor=%23ffffff&format=png
```

1. **Validação.** O endpoint valida a configuração com as mesmas regras do formulário (`shared/utils/qr-options.ts`). Configuração inválida recebe `400`, com uma mensagem em português e o campo com erro.
2. **Chamada.** Monta a URL do goQR (`create-qr-code/?data=…&size=300x300&color=000000&bgcolor=ffffff&format=png`), com as cores sem `#` e o fundo sempre explícito. Espera até 8 s.
3. **Conferência da resposta.** Confere o status, o tipo da imagem e, no PNG, as dimensões. Isso é necessário porque o goQR.me não documenta erros, e os testes com requisições reais mostraram que:
   - sem conteúdo, ele responde `400` com texto puro;
   - com conteúdo longo demais (cerca de 2.900 bytes em UTF-8), ele responde **`200` com uma imagem PNG escrita "ERROR"**, mesmo quando o pedido era SVG ou JPEG;
   - tamanho, formato ou cor inválidos são trocados pelo padrão, sem aviso.

   Por isso o limite do conteúdo é contado em bytes (acentos e emojis ocupam mais), e a validação acontece do nosso lado.
4. **Resposta.** Em caso de sucesso, devolve a imagem com cache de 7 dias no navegador (a mesma configuração sempre gera a mesma imagem) e uma política de segurança restrita, já que o SVG é servido pelo nosso domínio. Em caso de falha, devolve JSON com um código e uma mensagem pronta para o usuário: `upstream` (`502`), quando o goQR falhou ou respondeu algo que não é a imagem pedida, `timeout` (`504`) ou `rate-limited` (`429`, com `Retry-After`). Nenhum stack trace chega ao navegador.

No navegador, `app/utils/qr-client.ts` transforma qualquer falha numa mensagem amigável: sem conexão, demorou demais, serviço falhou ou campo inválido. O navegador espera até 15 s, mais que o servidor, para o `504` dele chegar primeiro. A imagem recebida vira um blob local, e o download usa esse blob, sem nova requisição e sem depender de CORS.

**Por que um proxy:** a validação e o tratamento de erro ficam num lugar só, o comportamento estranho do goQR fica escondido do navegador, a imagem é servida com cache, o endereço da API é configurável (`NUXT_GOQR_BASE_URL`) e o download não depende das regras de CORS de terceiros.

## Segurança

A app não tem login nem banco. O que ela protege é o proxy, que gasta recurso de verdade, a página, contra injeção de scripts, e os dados que a pessoa põe no QR Code.

- **Por onde passam a senha do Wi-Fi, o contato, o WhatsApp e a chave Pix.** Um aviso no formulário resume isto para quem usa:
  - **goQR.me:** recebe o conteúdo inteiro, porque é ele quem gera a imagem.
  - **URL do `/api/qr`:** o conteúdo vai na query string. O servidor da app não registra as URLs, mas um proxy reverso na frente costuma registrar: nesse caso, tire a query string do log dessa rota.
  - **Cache:** a resposta é `private`, então só o navegador da pessoa a guarda, por até 7 dias, nunca um cache compartilhado.
  - **Histórico:** se a pessoa salvar, os dados ficam em texto puro no `localStorage`. Sem a senha não daria para refazer nem editar o QR Code. Excluir o item ou limpar o histórico os apaga de lá.
  - **Na tela:** a senha começa oculta, e ela e a chave Pix não aparecem no histórico, no Destaque nem no nome do arquivo. Quem cola um `WIFI:…` pronto no tipo Texto vê o texto inteiro.
- **Quem tem o link compartilhado vê o conteúdo**, e um link enviado não pode ser cancelado.
  - **O base64url não protege nada:** é só codificação, e qualquer pessoa consegue ler. A proteção é não criar links de Wi-Fi, contato, Pix e `otpauth:`. A página também recusa links desses tipos montados à mão, para ninguém divulgar um Pix falso no endereço da app.
  - **O que a regra não reconhece:** uma senha digitada como texto comum, uma URL privada ou um Pix colado na mensagem do WhatsApp. Por isso há um aviso fixo junto do botão.
  - **Os dados vão depois do `#`**, que o navegador não envia ao abrir a página. O limite disso: para mostrar a imagem, a página pede o `/api/qr` com o conteúdo na URL, como a tela principal.
  - **O link é entrada não confiável:** passa pelas mesmas validações do formulário, e o conteúdo aparece como texto, não como link clicável, com os caracteres invisíveis marcados. A página pede para não ser indexada. Ela não sabe se um endereço é malicioso, então avisa para conferir antes de escanear.
  - **Cada abertura conta no limite de requisições** abaixo, salvo se a imagem já estiver no cache do navegador.
- **O Pix é conferido só no formato.** A app não consulta o Banco Central: ela não sabe se a chave existe nem de quem é. Por isso a tela pede para testar no app do banco antes de divulgar.

- **Validação no servidor.** O `/api/qr` valida tudo com as mesmas regras do formulário antes de chamar o goQR. O endereço do goQR é fixo, configurado no servidor: o usuário só manda os parâmetros e nunca escolhe para onde o servidor faz a requisição (sem SSRF).
- **Resposta conferida.** O servidor confere o tipo e os primeiros bytes da imagem do goQR, e a chamada tem tempo máximo. O SVG é servido com `Content-Security-Policy: default-src 'none'` e `nosniff`: aberto direto no navegador, ele não executa nada.
- **Limite de requisições no `/api/qr`.** Token bucket: 60 requisições de uma vez, que voltam a 1 por segundo. Requisições inválidas também contam, e a conta é feita antes de chamar o goQR. Acima do limite, a resposta é `429` com `Retry-After`, e a tela mostra "Muitas tentativas" com o tempo de espera. O uso normal fica bem abaixo disso: mesmo com o histórico cheio e uma geração a cada 2 segundos, são cerca de 40 requisições no primeiro minuto, e as miniaturas e o "reexibir" vêm do cache do navegador.
  - **Hoje o limite é do servidor inteiro, não por pessoa.** O preset `bun` do Nitro repassa a requisição sem o endereço de quem conectou, então todos os clientes dividem o mesmo limite. Isso ainda protege o goQR. Atrás de um proxy reverso, `NUXT_RATE_LIMIT_TRUST_PROXY=true` separa os clientes pelo `X-Forwarded-For`. Sem proxy, o caminho seria o preset `node-server` rodando no Bun, que expõe o IP do socket.
  - As contagens ficam em memória, com limpeza sem timer e um teto de clientes. Com várias instâncias, cada uma conta separado; a interface do armazenamento permite trocar por Redis (`useStorage` do Nitro).
- **Cabeçalhos de segurança**, com o módulo [`nuxt-security`](https://nuxt-security.vercel.app/):
  - **CSP com nonce**, em produção: scripts só com o nonce de cada requisição (`'strict-dynamic'`), estilos e fontes só da própria app e do Google Fonts, imagens só da própria app e `blob:`, nada de `object`, `base` ou iframe. Com um nonce, o script inline que o Nuxt gera passa sem `'unsafe-inline'` em `script-src`. No `bun run dev` a CSP fica desligada, porque o HMR do Vite a violaria.
  - `X-Frame-Options: DENY`, `Referrer-Policy: no-referrer`, `Permissions-Policy` (câmera, microfone e localização desligados), `Cross-Origin-Opener-Policy`, `Cross-Origin-Resource-Policy` e `nosniff`.
  - **Desligados de propósito:** o HSTS e o `upgrade-insecure-requests`, porque a app roda em HTTP; o segundo quebraria a página aberta pelo IP na rede local, trocando os assets para `https://`. O `Cross-Origin-Embedder-Policy` e o `X-DNS-Prefetch-Control` ficam desligados para não atrapalhar as fontes do Google. O CORS também, porque a app só chama a si mesma. O validador de XSS do módulo também, porque um QR com `<b>` no texto é válido: o Vue escapa tudo o que exibe, e não há `v-html` no código.
- **Container sem root**, com o usuário `bun`, e pronto para rodar com o sistema de arquivos só de leitura (ver "Porta e variáveis de ambiente").
- **Histórico validado na leitura.** Dados corrompidos ou manipulados no `localStorage` são descartados sem quebrar a página.

**Quando estiver atrás de HTTPS:** ligar o HSTS e o `upgrade-insecure-requests`. **Depois:** `bun audit` no CI e, se o limite por pessoa for necessário sem proxy reverso, trocar para o preset `node-server`.

## O que ficou de fora e como eu faria

- **Histórico no servidor (SQLite).** Ficou de fora porque o container da avaliação roda sem volume (o arquivo do banco sumiria com o container) e, sem login, um banco no servidor misturaria o histórico de todo mundo. Para fazer: criar `server/api/history` com `bun:sqlite` (já vem no Bun, sem compilar nada no Docker), identificar o usuário por um cookie de sessão anônima, escrever um adaptador `app/repositories/api-history.ts` que implementa `HistoryRepository` chamando essa API, e trocá-lo no plugin `history.client.ts`. A store, os composables e os componentes não mudam. No Docker, persistir com `-v qr-data:/app/.data`.
- **Cache das imagens no servidor** com `useStorage()` do Nitro. Hoje o cache é só HTTP, no navegador.
- **Testes de ponta a ponta e de componentes.** Os fluxos foram conferidos num Chrome automatizado contra o container de produção, mas esses scripts não estão no repositório. O próximo passo seria Playwright no CI e testes de componente com Vitest e `@nuxt/test-utils`.
- **Menu de compartilhamento num celular.** O navegador só o oferece em HTTPS (ou em `localhost`). Ele foi conferido com uma simulação, não num aparelho.
- **Link curto, com expiração e cancelamento.** Esconderia o conteúdo do endereço, mas exige um banco com volume e, para cancelar, saber quem criou o link.
- **Leitura em aparelhos.** Os QR Codes de Pix, de contato e de WhatsApp gerados pela app foram lidos de volta pelo leitor do goQR.me e vieram idênticos. Falta testar com câmeras de iPhone e Android (rede oculta e acentos no contato são os pontos que mais variam) e com apps de banco.
- **Pix dinâmico**, com cobrança e confirmação de pagamento: exige um banco ou PSP. O que a app gera é o estático.
- **Um QR Code para as duas lojas.** Um QR Code leva a um endereço só. Para abrir a loja certa em cada celular, seria preciso uma página de redirecionamento.
- **Tema escuro**, sugerido como extra no enunciado.
