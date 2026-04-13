# ⚡ Quick Start

## Option 1: Automatic Setup (Recommended for Windows)

1. **Run setup script**: Double-click `setup.bat`
   - This installs all Python and Node.js dependencies
   - Takes 5-10 minutes on first run

2. **Start Backend**: Double-click `start-backend.bat`
   - Backend runs on http://localhost:8000

3. **Start Frontend** (in a new terminal): Double-click `start-frontend.bat`
   - Frontend runs on http://localhost:3000

4. **Open browser**: Go to http://localhost:3000

✅ Done! Upload an image and get predictions.

---

## Option 2: Manual Setup (All Platforms)

### Terminal 1 - Backend:
```bash
pip install -r requirements.txt
python backend/app.py
```

### Terminal 2 - Frontend:
```bash
npm install
npm run dev
```

### Browser:
Open http://localhost:3000

---

## What's Running?

| Service | URL | Purpose |
|---------|-----|---------|
| Frontend | http://localhost:3000 | Web interface |
| Backend | http://localhost:8000 | AI prediction API |
| API Docs | http://localhost:8000/docs | Backend documentation |

---

## Common Issues

| Problem | Solution |
|---------|----------|
| Port 8000 already in use | Change port in `backend/app.py` |
| PyTorch won't install | Run: `pip install torch-cpu` (uses less space) |
| npm install fails | Delete `node_modules/` and retry |
| Can't reach backend | Make sure both servers are running |

**Detailed troubleshooting**: See `LOCAL_SETUP.md`
