# EventFlow — Complete Project

> 📖 **Comprehensive Master Specification:**  
> For the complete architectural blueprint, user workflows, database schema, API contracts, gate security, and design tokens, see [PROJECT_DOCUMENTATION.md](file:///c:/Users/rahul/OneDrive/Desktop/eventflow-complete/PROJECT_DOCUMENTATION.md).

## What's built (Phase 1 + 2 + 3)

### Backend (eventflow-backend) — Deploy to Render
- Club auth: signup, login, profile, password change
- Events: CRUD, custom form fields, publish/unpublish, public slug
- Registrations: submit (public), approve, reject, resend QR
- QR Engine: signed JWT tokens, PNG generation, Supabase Storage
- Email: branded HTML email via Resend with QR image
- Scanner: volunteer login, one-scan enforcement, live dashboard
- File uploads: payment screenshots, banners, logos
- Dashboard: stats, analytics, CSV export

### Frontend (eventflow-frontend) — Deploy to Vercel
- / → Landing page (dark, full marketing page)
- /signup, /login → Club auth
- /dashboard → Stats, recent events, recent registrations
- /events → Event list with tab filters
- /events/new → 3-step event creation wizard + form builder
- /events/:id → Full management: registrations table, approve/reject, copy link, export
- /volunteers → Create volunteers with access codes
- /settings → Update profile, change password
- /register/:slug → Public registration form (dynamic, payment upload)
- /register/:slug/success → Confirmation page
- /scanner/login → Volunteer login with access code
- /scanner/:eventId → Live QR scanner PWA

---

## Setup

### Step 1 — Supabase schema
Supabase dashboard → SQL Editor → paste and run `schema.sql`

### Step 2 — Backend on Render
1. Push `eventflow-backend/` to GitHub
2. Render → New Web Service → connect repo
3. Build: `npm install` | Start: `npm start`
4. Environment variables in Render dashboard:

| Key                       | Value                                      |
|---------------------------|--------------------------------------------|
| SUPABASE_URL              | https://thhujoitazdzvazfahdz.supabase.co  |
| SUPABASE_SERVICE_ROLE_KEY | (your key)                                 |
| JWT_SECRET                | (your key)                                 |
| RESEND_API_KEY            | (your key)                                 |
| FRONTEND_URL              | https://your-vercel-app.vercel.app         |
| NODE_ENV                  | production                                 |

5. Verify: GET https://qless-kxcg.onrender.com/health

### Step 3 — Frontend on Vercel
1. Push `eventflow-frontend/` to GitHub
2. Vercel → New Project → connect repo → Framework: Vite
3. Environment variable: VITE_API_URL = https://qless-kxcg.onrender.com
4. Deploy

### Local dev
```bash
cd eventflow-frontend
npm install
npm run dev        # → localhost:5173
```
