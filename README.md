This is a [Next.js](https://nextjs.org) project bootstrapped with [`create-next-app`](https://nextjs.org/docs/app/api-reference/cli/create-next-app).

## Base de datos

El proyecto usa Prisma con PostgreSQL. Copia la plantilla de variables de entorno y ajusta las credenciales:

```bash
cp .env.example .env
```

Define tus modelos en `prisma/schema.prisma` y crea la migración inicial:

```bash
npm run db:migrate -- --name init
```

El cliente compartido para código de servidor está disponible en `src/lib/prisma.ts`:

```ts
import { prisma } from "@/lib/prisma";
```

Si la base de datos ya existe, configura `DATABASE_URL` y ejecuta `npx prisma db pull` antes de generar el cliente.

## Autenticación

Auth.js permite registro e inicio de sesión con correo y contraseña. Las contraseñas se almacenan con `scrypt`, salt aleatorio y comparación segura; los usuarios se guardan en PostgreSQL mediante Prisma. Aplica las migraciones antes de probar el formulario:

```bash
npm run db:start
npm run db:migrate
```

`db:start` requiere Docker y levanta PostgreSQL 16 con las credenciales de desarrollo incluidas en `.env`. Si ya tienes PostgreSQL instalado, inicia tu servidor local y ejecuta solamente la migración.

GitHub OAuth queda disponible como alternativa cuando se configuran sus variables en `.env`:

```dotenv
AUTH_SECRET="un-secreto-aleatorio-seguro"
AUTH_GITHUB_ID="tu-client-id"
AUTH_GITHUB_SECRET="tu-client-secret"
```

En desarrollo, usa `http://localhost:3000/api/auth/callback/github` como callback de la OAuth App.

El formulario personalizado está disponible en `http://localhost:3000/auth`.

## Pruebas

El proyecto usa el runner nativo de Node.js para mantener separadas las pruebas
de unidad, integración e interfaz sin añadir otra cadena de compilación.

```bash
npm run test:unit
npm run test:integration
npm run test:interface
npm test
```

Las pruebas de integración que accedan a PostgreSQL requieren `DATABASE_URL` y
una base preparada con las migraciones del proyecto.

La preparación operativa del catálogo institucional, el primer
superadministrador y el calendario semestral está documentada en
[`docs/operations/catalogo-institucional.md`](docs/operations/catalogo-institucional.md).

## Getting Started

First, run the development server:

```bash
npm run dev
# or
yarn dev
# or
pnpm dev
# or
bun dev
```

Open [http://localhost:3000](http://localhost:3000) with your browser to see the result.

You can start editing the page by modifying `app/page.tsx`. The page auto-updates as you edit the file.

This project uses [`next/font`](https://nextjs.org/docs/app/building-your-application/optimizing/fonts) to automatically optimize and load [Geist](https://vercel.com/font), a new font family for Vercel.

## Learn More

To learn more about Next.js, take a look at the following resources:

- [Next.js Documentation](https://nextjs.org/docs) - learn about Next.js features and API.
- [Learn Next.js](https://nextjs.org/learn) - an interactive Next.js tutorial.

You can check out [the Next.js GitHub repository](https://github.com/vercel/next.js) - your feedback and contributions are welcome!

## Deploy on Vercel

The easiest way to deploy your Next.js app is to use the [Vercel Platform](https://vercel.com/new?utm_medium=default-template&filter=next.js&utm_source=create-next-app&utm_campaign=create-next-app-readme) from the creators of Next.js.

Check out our [Next.js deployment documentation](https://nextjs.org/docs/app/building-your-application/deploying) for more details.
