# kiranaGo frontend

The kiranaGo frontend is a React single-page application built with Vite. It
provides storefront discovery and workflows for administrators, shop owners,
staff, customers, and suppliers.

## Requirements

- Node.js 20 or later
- npm

## Getting started

```sh
npm ci
npm run dev
```

Vite serves the app at `http://localhost:5173`. Its development server proxies
`/api`, `/uploads`, and `/socket.io` to the backend configured by
`VITE_DEV_PROXY_TARGET`.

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

Configure these variables in the frontend `.env` file:

- `VITE_BACKEND_ORIGIN` — backend origin for production API and media requests.
- `VITE_SOCKET_URL` — optional realtime server URL; defaults to
  `VITE_BACKEND_ORIGIN` in production.
- `VITE_DEV_PROXY_TARGET` — backend target for the local Vite proxy.

The `.env` file uses the deployed backend origin and a local development
backend at `http://localhost:5000`. These values are public configuration, not
secrets. Never put credentials or private secrets in the frontend `.env` file.

## Security

See [SECURITY.md](./SECURITY.md) for supported versions and private vulnerability
reporting guidance.
