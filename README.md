# Fase4-FCG-Frontend

Frontend Nuxt da FIAP Cloud Games. Em produção ele é publicado como SPA estática no Kubernetes e consome o Gateway pelo mesmo domínio usando rotas relativas (`/api/...`).

## Setup

Make sure to install dependencies:

```bash
# npm
npm install

# pnpm
pnpm install

# yarn
yarn install

# bun
bun install
```

## Development Server

Start the development server on `http://localhost:3000`:

```bash
# npm
npm run dev

# pnpm
pnpm dev

# yarn
yarn dev

# bun
bun run dev
```

## Production

Build the application for production:

```bash
# npm
npm run build

# pnpm
pnpm build

# yarn
yarn build

# bun
bun run build
```

Generate the static SPA used by the Docker image:

```bash
yarn generate
```

Build the production container:

```bash
docker build -t frontend-web:latest .
```

Locally preview production build:

```bash
# npm
npm run preview

# pnpm
pnpm preview

# yarn
yarn preview

# bun
bun run preview
```

Check out the [deployment documentation](https://nuxt.com/docs/getting-started/deployment) for more information.
