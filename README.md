# Informia — Asistente de Informes Psicopedagógicos

Plataforma web con **frontend y backend separados** para cargar baterías de tests estandarizados, calcular baremos determinísticamente, entrecruzar resultados con la mirada clínica de la profesional usando Google Gemini (con anonimización automática previa) y exportar el informe en Word (`.docx`) o PDF.

## Estructura del Repositorio

```text
informia/
├── frontend/                   # Next.js 15 (App Router, TypeScript, Tailwind)
│   └── src/
│       ├── app/                # Rutas Next.js
│       ├── components/         # Componentes UI organizados por dominio
│       ├── context/            # React Contexts (AuthContext, ReportContext)
│       ├── hooks/              # Custom hooks (useAuth, useReportWorkspace, useTestCatalog)
│       ├── services/           # Acceso a Supabase y Backend Python (httpClient)
│       ├── types/              # Interfaces TypeScript centralizadas
│       ├── constants/          # Catálogo de tests y constantes clínicas
│       └── lib/supabase/       # Clientes browser y server de Supabase
├── backend/                    # FastAPI (Python) organizado por capas
│   ├── api/index.py            # Entrypoint Vercel Serverless
│   └── app/
│       ├── main.py             # Factory FastAPI + CORS
│       ├── core/               # Configuración y verificación JWT
│       ├── controllers/        # Routers HTTP
│       ├── dtos/               # Esquemas Pydantic (Request / Response)
│       ├── models/             # Entidades de dominio
│       ├── repositories/       # Persistencia Supabase Postgres y Storage
│       ├── services/           # Scoring, Anonimización, Gemini IA, Word (.docx)
│       └── data/catalog.json   # Plantillas de los 14 tests
└── supabase/
    └── schema.sql              # Tablas + RLS + bucket de firmas
```

---

## Puesta en marcha

### 1. Supabase (Gratis)
1. Creá un proyecto en [supabase.com](https://supabase.com/).
2. Ejecutá completo [`supabase/schema.sql`](supabase/schema.sql) en el **SQL Editor**.
3. En **Authentication → Providers** activá Email y (opcional) Google.

### 2. Google Gemini API (Gratis)
1. Entrá a [aistudio.google.com](https://aistudio.google.com/) y creá tu API Key.

### 3. Deploy en Vercel (2 proyectos desde el mismo repo — \$0)
1. **Proyecto Backend en Vercel:**
   - Root Directory: `backend`
   - Variables (`backend/.env.example`): `SUPABASE_URL`, `SUPABASE_ANON_KEY`, `SUPABASE_SERVICE_ROLE_KEY`, `GEMINI_API_KEY`, `GEMINI_MODEL`, `CORS_ORIGINS`.
2. **Proyecto Frontend en Vercel:**
   - Root Directory: `frontend`
   - Variables (`frontend/.env.example`): `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY`, `BACKEND_URL` (la URL del proyecto backend de Vercel).
   - El proxy de `frontend/next.config.ts` reenvía `/api/py/*` hacia `BACKEND_URL` automáticamente.

### 4. Desarrollo local (opcional)
```bash
# Terminal 1: Backend Python (requiere Python 3.11+)
cd backend
cp .env.example .env.local
pip install -r requirements.txt
uvicorn app.main:app --reload --port 8000

# Terminal 2: Frontend Next.js
cd frontend
cp .env.example .env.local
npm install
npm run dev
```
Abrí `http://localhost:3000`.
