# Contributing

## Development setup

1. Install Node.js 20 or later.
2. Run `npm ci` to install the locked dependencies.
3. Set `VITE_DEV_PROXY_TARGET` in `.env` to the backend address if it is not
   running at `http://localhost:5000`.
4. Start the backend if your work needs API, upload, or realtime features.
5. Run `npm run dev` to start the frontend at `http://localhost:5173`.

## Before submitting

- Keep changes focused and follow the feature-first structure described in
  [ARCHITECTURE.md](./ARCHITECTURE.md).
- Run `npm run build` and confirm it completes successfully.
- Do not put secrets in frontend environment files or commit generated build
  output.
- Describe the change and any relevant manual testing in your pull request.

## Reporting issues

Use the repository's issue templates for bugs and feature requests. For
security-sensitive reports, follow [SECURITY.md](./SECURITY.md) instead.
