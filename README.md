# White Castle Motel Admin

Staff portal for **White Castle Motel**. It covers bookings, guests, housekeeping, units and rates, payments, catering, reports, user management, roles, audit logs, settings and the staff User Guide.

## Tech stack

- **Next.js 16** (App Router) and **React 19**
- **TypeScript**
- **Tailwind CSS v4** with shadcn/ui components
- **TanStack Query** for server state
- **React Hook Form** and **Zod** for forms and validation

## Getting started

```bash
npm install
cp .env.example .env.local
npm run dev
```

Open http://localhost:3000.

### Environment variables

| Variable | Purpose |
| --- | --- |
| `API_PROXY_TARGET` | Backend origin that the Next server proxies `/api/*` requests to |
| `NEXT_PUBLIC_API_BASE` | Browser-facing API base path; keep it same-origin (`/api`) so the refresh cookie works |

## Scripts

| Command | Purpose |
| --- | --- |
| `npm run dev` | Start the development server |
| `npm run build` | Create a production build |
| `npm run start` | Serve the production build |
| `npm run typecheck` | Run the TypeScript checker |
| `npm run lint` | Run ESLint |
| `npm run format` | Format TypeScript and TSX files with Prettier |

## UI components

Add shadcn/ui components with:

```bash
npx shadcn@latest add button
```

Shared components live in `components/`; UI primitives are in `components/ui/`. Import them using the `@/` alias:

```tsx
import { Button } from "@/components/ui/button"
```
