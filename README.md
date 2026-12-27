# Zanstgay Judy frontend

Website of زانستگەی جودی: the public page, the learner pages and the staff panel under `/admin`. Nuxt 4, Vue 3, Tailwind 4, Pinia.

## Start

Use the Node version in `.nvmrc`. Start the backend first.

```bash
npm ci
npm run dev -- --port 3100
```

Copy `.env.example` to `.env` when the backend is not on `http://127.0.0.1:3344`.

## Commands

| Command | Use |
| --- | --- |
| `npm run build`, `npm start` | Build and run for production |
| `npm run typecheck` | Check the code |

## Where things are

- `app/pages`: one file for each address. `app/pages/admin` is the staff panel.
- `app/components/ui`: shared parts, each with a usage example on its first line.
- `app/assets/css/main.css`: colours of the light and dark look, and the glass styles.
- `i18n/locales/ckb.json`: every text of the interface.
