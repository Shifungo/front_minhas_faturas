# MetaGoal.Finance.Web

Nova SPA do MetaGoal.Finance, criada do zero na Fase 7. Consome exclusivamente a API
`MetaGoal.Finance` e segue [`docs/08-frontend.md`](../CSHARP/BackEnd.Financas/docs/08-frontend.md)
do repositório do backend.

## Stack

- Vite + React 19 + TypeScript estrito
- Tailwind CSS 4 + shadcn/ui sobre Base UI
- TanStack Query 5 e React Router 7
- `openapi-typescript` + `openapi-fetch` para o contrato da API
- Vitest + Testing Library; oxlint para lint

## Comandos

```bash
npm install
cp .env.example .env.local
npm run dev
npm run lint
npm run test
npm run build
npm run api:types
```

`VITE_API_URL` é a única variável de ambiente e contém apenas a base URL da API.
Nenhum cálculo financeiro, agregação ou competência é resolvido no navegador: todos os
números vêm prontos da API e são apenas formatados.
