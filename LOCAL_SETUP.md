# 🚀 Skin Cancer AI - Local Setup Guide

This guide will help you run the Skin Cancer AI detector on your local machine.

## Project Structure

- **Frontend**: Next.js application (port 3000)
- **Backend**: FastAPI server (port 8000) 
- **Model**: PyTorch model for skin lesion classification

---

## Prerequisites

- **Python 3.8+** - Download from [python.org](https://www.python.org)
- **Node.js 16+** - Download from [nodejs.org](https://nodejs.org)
- **Git** - For version control (optional)

---

## Step 1: Backend Setup (Python)

### 1.1 Install Python Dependencies

Open a terminal in the project root and run:

```bash
# Windows
pip install -r requirements.txt

# macOS/Linux (if you have pip3)
pip3 install -r requirements.txt
```

This installs:
- `fastapi` - Web framework
- `uvicorn` - ASGI server
- `torch` & `torchvision` - PyTorch and computer vision
- `pillow` - Image processing
- `timm` - PyTorch Image Models

**Note**: The first install may take 5-10 minutes as PyTorch is large (~1-2GB download).

### 1.2 Verify Model File

Ensure the model file exists at:
```
model/best_dermai_v2.pt
```

If missing, download it from your repository or training source.

### 1.3 Start Backend Server

In a **new terminal**, run:

```bash
# Windows
python backend/app.py

# macOS/Linux
python3 backend/app.py
```

You should see output like:
```
INFO:     Uvicorn running on http://0.0.0.0:8000
INFO:     Application startup complete
```

**Backend is now running on `http://localhost:8000`**

---

## Step 2: Frontend Setup (Node.js)

### 2.1 Install Frontend Dependencies

In a **new terminal**, run:

```bash
npm install
```

This installs Next.js, React, and other required packages.

### 2.2 Start Frontend Development Server

```bash
npm run dev
```

You should see:
```
  ▲ Next.js [VERSION]
  - Local:        http://localhost:3000
```

**Frontend is now running on `http://localhost:3000`**

---

## Step 3: Access the Application

1. Open your browser to: **http://localhost:3000**
2. You should see the Skin Cancer AI detector interface
3. Upload an image of a skin lesion
4. The app will send the image to the backend, which classifies it using the ML model
5. View the prediction with risk level and explanation

---

## Environment Configuration

The file `.env.local` in the project root connects the frontend to the backend.

**Current configuration:**
```
COLAB_URL=http://localhost:8000
```

This tells the frontend API to send predictions to your local backend. No changes needed!

---

## 🔍 Troubleshooting

### Backend won't start
- **PyTorch not installed?** Try: `pip install torch torchvision`
- **Port 8000 in use?** Change port in `backend/app.py` line with `port=8000`
- **Model file missing?** Ensure `model/best_dermai_v2.pt` exists

### Frontend won't start
- **npm install fails?** Delete `node_modules` and `package-lock.json`, then re-run `npm install`
- **Port 3000 in use?** Run `npm run dev -- -p 3001` to use a different port
- **Can't connect to backend?** Make sure backend is running on port 8000

### Predictions not working
- Check browser console (F12) for errors
- Ensure both backend and frontend are running
- Verify `.env.local` has `COLAB_URL=http://localhost:8000`

### CORS errors
- CORS is enabled for localhost - should work automatically
- If issues persist, check backend terminal for detailed error messages

---

## 📡 API Reference

The backend provides these endpoints:

**GET /**: Health check
```bash
curl http://localhost:8000/
# Response: {"message": "API running"}
```

**POST /predict**: Classify an image
```bash
curl -X POST -F "file=@image.jpg" http://localhost:8000/predict
```

**POST /analyze**: Same as /predict (frontend uses this)
```bash
curl -X POST -F "file=@image.jpg" http://localhost:8000/analyze
```

---

## ⚙️ Advanced: Custom Ports

To use different ports, edit these files:

**Backend** (`backend/app.py`):
```python
if __name__ == "__main__":
    import uvicorn
    uvicorn.run(app, host="0.0.0.0", port=8001)  # Change 8000 to 8001
```

**Frontend** (`.env.local`):
```
COLAB_URL=http://localhost:8001
```

**Start frontend** on different port:
```bash
npm run dev -- -p 3001
```

---

## 📚 Useful Commands

```bash
# Build frontend for production
npm run build

# Start production frontend (after build)
npm start

# Run ESLint checks
npm run lint

# View backend API documentation
# Open http://localhost:8000/docs in browser (auto-generated)
# Open http://localhost:8000/redoc in browser (alternative format)
```

---

## 🎉 You're Ready!

Both services should now be running and communicating. Enjoy using the Skin Cancer AI detector!

Need help? Check the terminal output for error messages - they usually indicate what's wrong.
