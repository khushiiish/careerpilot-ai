# CareerPilot AI

CareerPilot AI uses a Next.js frontend, an Express API, Prisma with PostgreSQL, and Google Gemini. Vercel hosts the frontend and API as two projects connected to the same Git repository. The frontend rewrites browser requests from `/api/*` to Express.

## Deploy to Vercel with Neon

### 1. Set up the database

Create a Neon PostgreSQL database in a region near your Vercel backend. Copy the pooled and direct connection strings for the **same database and branch**. Keep the TLS options provided by Neon.

Set `DATABASE_URL` to the pooled URL and `DIRECT_URL` to the direct URL in `backend/.env` when running migrations locally. An integration-provided `DATABASE_URL_UNPOOLED` also works in place of `DIRECT_URL`.

If you use the Neon CLI, run `neon deploy` from the repository root. The backend and Prisma read the database variables the CLI writes to the root `.env.local` or `.env`. Variables already set in the shell or on the hosting platform take precedence. Keep the JWT secrets and Gemini key in `backend/.env` for local development. On Render or Vercel, set `DATABASE_URL` to the pooled URL in the backend service's environment settings.

```sh
cd backend
npm ci
npm run db:migrate
```

Run migrations against the intended database before each release that changes the schema. The build generates the Prisma client. If you need existing users and résumés from another database, import that database into Neon with its migration history before applying pending migrations.

### 2. Deploy the Express API

Import the repository as a Vercel project. Select **Express**, set the **Root Directory** to `backend`, and use **Node.js 24.x**. The repository sets the build command to `npm run build`.

Set these variables on the API project:

| Variable | Value |
| --- | --- |
| `DATABASE_URL` | Pooled Neon connection string |
| `JWT_ACCESS_SECRET` | A random secret for signing access tokens |
| `JWT_REFRESH_SECRET` | A separate random secret for signing refresh tokens |
| `GEMINI_API_KEY` | Gemini API key with access to the selected model |
| `GEMINI_MODEL` | Optional override. The default is `gemini-3.5-flash-lite`. |

You can run `node -e "console.log(require('node:crypto').randomBytes(32).toString('hex'))"` twice to generate the two JWT secrets. Keep keys and connection strings outside Git.

Deploy the API and check its `/api/health` and `/api/db-check` endpoints. Use the stable HTTPS domain of the backend deployment for the frontend rewrite. Ensure the frontend rewrite can reach that domain if Deployment Protection is enabled.

### 3. Deploy the Next.js frontend

Import the same repository into another Vercel project. Select **Next.js**, set the **Root Directory** to `frontend`, and use **Node.js 24.x**. Set `API_ORIGIN` to the backend's HTTPS origin, such as `https://careerpilot-api.vercel.app`. Redeploy the frontend after updating this value because Next.js reads it at build time.

For preview environments that need to exercise writes, point the frontend Preview environment at a backend using a separate Neon branch.

### 4. Check the deployed workflow

Open `/api/health` and `/api/db-check` on the frontend domain to verify the rewrite. Then sign up, upload a text-based PDF up to 4 MB, analyze a job description, generate interview questions, and log out.

New uploads are processed in memory. PostgreSQL stores the extracted text and structured résumé data. The app has no download flow for the original PDF.

## Local development

Use Node.js 24.x. To build both apps from the repository root, run `npm run build` after installing dependencies in `backend` and `frontend`. Fill in `backend/.env` using `backend/.env.example`, then use separate terminals:

```sh
cd backend
npm ci
npm run db:migrate
npm run build
npm run dev
```

```sh
cd frontend
npm ci
npm run dev
```

Open `http://localhost:3000`. By default, the Next.js rewrite uses the local API on port 5000. If the API uses a different port, set `API_ORIGIN` in `frontend/.env.local`.
