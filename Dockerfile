# A mesma versão do "packageManager" no package.json.
ARG BUN_VERSION=1.5.0

# ---- build: instala as dependências e gera o .output ----
FROM oven/bun:${BUN_VERSION} AS build
WORKDIR /app

# Só os manifestos primeiro, para o Docker reaproveitar a camada do install
# enquanto as dependências não mudarem. --ignore-scripts porque o postinstall
# (nuxt prepare) precisa do código, que ainda não foi copiado; o build faz o prepare.
COPY package.json bun.lock ./
RUN bun install --frozen-lockfile --ignore-scripts

COPY . .
RUN bun run build

# ---- runtime: só o servidor gerado, sem node_modules nem código-fonte ----
FROM oven/bun:${BUN_VERSION}-slim AS runtime
WORKDIR /app

ENV NODE_ENV=production \
    HOST=0.0.0.0 \
    PORT=3000

COPY --from=build --chown=bun:bun /app/.output ./.output

USER bun
EXPOSE 3000

CMD ["bun", "run", ".output/server/index.mjs"]
