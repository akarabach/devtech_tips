# devtech_tips

Opensource tech blog (devtech.tips) — Russian-primary, multi-locale, SEO-first.

## Stack

- TanStack Start on Vite 8 (Nitro SSR), React 19
- Convex backend + Better Auth (Google + email/password)
- shadcn/ui (Base UI primitives), Tailwind 4
- Custom i18n (RU default at `/`, EN at `/en/*`)
- Markdown posts via BlockNote in admin → `react-markdown` + Shiki on render
- Cloudflare R2 for cover images

## Local setup

```bash
bun install
cp .env.example .env.local              # fill in
bunx convex dev                         # in one shell
bun run dev                             # in another, http://localhost:3000
```

## Scripts

- `bun run dev` — dev server on :3000
- `bun run build` — production build (Nitro)
- `bun run typecheck` — `tsgo --noEmit`
- `bun run lint` — oxlint
- `bun run format` — oxfmt
- `bun run test` — vitest
- `bun run convex:codegen` — regenerate Convex types
