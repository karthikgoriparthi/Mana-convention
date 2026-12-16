# Hospitality & Business Management Platform

Full-stack business management, inquiry/booking, availability calendar, and payment administration platform for:
1. **Convention Hall**
2. **Resort**
3. **Rooms / Accommodation**

## Tech Stack
- **Frontend**: React.js, Vite, Tailwind CSS, React Router DOM, Axios, Lucide React
- **Backend**: Python, Django, Django REST Framework, SimpleJWT, PyMySQL / MySQL 8.0
- **Database**: MySQL

## Repository Structure
- `backend/` — Django + DRF REST API and MySQL database models
- `frontend/` — React + Vite luxury public site and protected admin dashboard

## Quick Setup
See setup instructions in `backend/.env.example` and `frontend/.env.example`.

## Deployment (Render + Vercel)

### 1. Deploy Backend + PostgreSQL on Render
1. In the [Render Dashboard](https://dashboard.render.com/), click **New +** -> **Blueprint** and connect `karthikgoriparthi/Mana-convention`.
2. Render reads `render.yaml` and provisions:
   - PostgreSQL database `mana-convention-db`
   - Web service `mana-convention-api` (`rootDir: backend`, `buildCommand: bash build.sh`)
3. Once deployed, copy your Render backend URL (e.g., `https://mana-convention-api.onrender.com`).
4. On first deploy (when no users exist yet), `build.sh` automatically seeds initial data and creates a starter superadmin account:
   - **Username:** `superadmin`
   - **Password:** `Admin@12345`
   *(Log in at `/admin/login` and change this password immediately via Settings.)*

### 2. Deploy Frontend on Vercel
1. In the [Vercel Dashboard](https://vercel.com/new), import `karthikgoriparthi/Mana-convention`.
2. Set **Root Directory** to `frontend` (Framework Preset: **Vite**).
3. Add Environment Variables:
   - `VITE_API_BASE_URL=https://<your-render-service>.onrender.com/api`
   - `VITE_MEDIA_BASE_URL=https://<your-render-service>.onrender.com`
   - `VITE_APP_NAME=MANA`
4. Click **Deploy**. (`frontend/vercel.json` configures SPA routing for React Router.)
5. Optional hardening: After Vercel gives you your production URL, update `CORS_ALLOWED_ORIGINS` on Render to your exact `https://<your-app>.vercel.app` URL and remove the wildcard regex `CORS_ALLOWED_ORIGIN_REGEXES`.

> **Note on media uploads:** Render's free tier uses an ephemeral filesystem, so files uploaded via `/media/` will not persist across restarts unless you attach a Render Persistent Disk or configure external object storage.
