# kiranaGo frontend

The kiranaGo frontend is a React single-page application built with Vite. It
provides storefront discovery and workflows for administrators, shop owners,
staff, customers, and suppliers.

## Requirements

- Node.js 20 or later
- npm
- The kiranaGo backend running at `http://localhost:5000` for API, uploads, and
  realtime features

## Getting started

```sh
npm ci
npm run dev
```

Vite serves the app at `http://localhost:5173`. Its development server proxies
`/api`, `/uploads`, and `/socket.io` to the backend on port 5000.

## Available scripts

| Command | Description |
| --- | --- |
| `npm run dev` | Start the Vite development server |
| `npm run build` | Create the production build in `dist/` |
| `npm run preview` | Preview the production build locally |

## Project structure

- `src/app/` — app composition, routes, and access guards
- `src/features/` — admin, auth, business, customer, marketplace, supplier, and communication features
- `src/shared/` — shared API client, components, contexts, assets, styles, and utilities

See [ARCHITECTURE.md](./ARCHITECTURE.md) for the architecture and import conventions.

## Configuration

The frontend uses relative `/api` requests and the Vite development proxy
configured in `vite.config.js`. Do not commit credentials or local environment
files. If environment-based configuration is introduced, document the required
variables here and provide only non-secret examples in `.env.example`.

## Security

See [SECURITY.md](./SECURITY.md) for supported versions and private vulnerability
reporting guidance.
