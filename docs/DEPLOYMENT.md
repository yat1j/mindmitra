# MindMitra — Deployment Guide

MindMitra separates the static React frontend (hosted on **Netlify**) from the Python FastAPI adaptive engine (hosted on a Python-compatible backend host such as **Render**, **Railway**, or **Fly.io**).

---

## 1. Push to GitHub
Ensure local databases and `node_modules` are ignored (already configured in `.gitignore`):
```bash
git status
git add .
git commit -m "Upgrade MindMitra to React + FastAPI adaptive platform"
git push origin main
```

---

## 2. Deploy the FastAPI Backend (e.g., Render / Railway)
1. Create a new Web Service pointing to your GitHub repository.
2. **Root Directory**: leave at repo root (or set `PYTHONPATH=backend`).
3. **Build Command**:
   ```bash
   pip install -r backend/requirements.txt
   python -m ml.scripts.train_model
   ```
4. **Start Command**:
   ```bash
   PYTHONPATH=backend uvicorn main:app --host 0.0.0.0 --port $PORT
   ```
5. **Persistent Disk**: Mount a persistent volume (e.g., `/var/data`) and set:
   - `MINDMITRA_DB_PATH=/var/data/mindmitra.db`
   - `MINDMITRA_CORS_ORIGINS=https://your-site.netlify.app`
   - `MINDMITRA_TARGET_SUCCESS_PROB=0.75`
   - `MINDMITRA_EXPLORATION_RATE=0.20`
6. Verify `https://your-backend-host/api/health` returns `{"status": "ok", ...}`.

---

## 3. Deploy the React Frontend to Netlify
1. Log in to Netlify and click **Add new site → Import an existing project**.
2. Connect your GitHub repository.
3. Netlify will automatically read `frontend/netlify.toml`:
   - **Base directory**: `frontend`
   - **Build command**: `npm run build`
   - **Publish directory**: `dist`
4. Under **Site configuration → Environment variables**, add:
   - `VITE_API_BASE_URL` = `https://your-backend-host` (no trailing slash)
5. Trigger a deploy. `frontend/netlify.toml` includes SPA fallback (`/* -> /index.html 200`) and security headers.

---

## 4. Post-Deployment Verification Checklist
1. Open `https://your-site.netlify.app` and create a player profile.
2. Complete a 3-question round in **Sequence Safari** and verify immediate feedback and round results.
3. Refresh the browser (`F5`) on `/progress` — confirm SPA routing works and session history persists.
4. Check `/caregiver` to verify shared profiles appear and PIN-locked profiles remain excluded.
