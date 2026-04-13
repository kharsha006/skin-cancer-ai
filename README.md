# 🔬 DermAI — Skin Cancer Detection with Explainable AI

A full-stack web app for detecting **7 types of skin lesions** from dermoscopy or clinical photos. Built on the [HAM10000 dataset](https://www.kaggle.com/datasets/kmader/skin-lesion-analysis-toward-melanoma-detection), using **ResNet50 + Grad-CAM** for visual explainability.

Adapted from the **Toe-Be-Sure** DFU detection template — same architecture, completely re-skinned for dermatology.

---

## 🗂️ Project Structure

```
skin-cancer-ai/              ← Next.js frontend + API proxy
  pages/
    index.js                 ← Main dashboard UI
    login.js                 ← Google OAuth login page
    api/
      predict.js             ← API route (forwards to Colab or returns demo)
      auth/[...nextauth].js  ← NextAuth Google provider
  styles/globals.css         ← Dark/light theme (violet/pink palette)
  .env.example               ← Copy to .env.local and fill in

skin_cancer_api_server.ipynb ← Google Colab: train + serve the model
```

---

## 🩺 Skin Lesion Classes (HAM10000)

| ID     | Full Name                        | Risk   |
|--------|----------------------------------|--------|
| MEL    | Melanoma                         | 🔴 High |
| BCC    | Basal Cell Carcinoma             | 🔴 High |
| AKIEC  | Actinic Keratosis / In-situ CA   | 🟠 High |
| BKL    | Benign Keratosis                 | 🟢 Low  |
| DF     | Dermatofibroma                   | 🟢 Low  |
| VASC   | Vascular Lesion                  | 🟡 Medium |
| NV     | Melanocytic Nevi (Mole)          | 🟢 Low  |

---

## 🚀 Complete Setup Guide

### PART 1 — Run the Frontend Locally

#### Step 1: Install Node.js
Download from https://nodejs.org (LTS version, 18+)

#### Step 2: Install dependencies
```bash
cd skin-cancer-ai
npm install
```

#### Step 3: Create environment file
```bash
cp .env.example .env.local
```

#### Step 4: Fill in `.env.local`

**Google OAuth** (required for login):
1. Go to https://console.cloud.google.com
2. Create a new project (or use existing)
3. APIs & Services → Credentials → Create Credentials → OAuth 2.0 Client ID
4. Application type: **Web application**
5. Authorized redirect URIs: `http://localhost:3000/api/auth/callback/google`
6. Copy the Client ID and Client Secret into `.env.local`

**NEXTAUTH_SECRET**: Run this in your terminal and paste the output:
```bash
openssl rand -base64 32
```

**NEXTAUTH_URL**: `http://localhost:3000` for local dev

#### Step 5: Start the dev server
```bash
npm run dev
```

Open http://localhost:3000 — the app runs in **demo mode** (simulated predictions) until you connect the Colab backend.

---

### PART 2 — Train the Model on Google Colab

Your Google Drive already has the dataset at `My Drive > skin_cancer_dataset > test/` (with NV, VASC, BKL, MEL, DF, BCC, AKIEC folders). You need to ensure **train/** and **val/** also exist at the same level.

#### Step 1: Verify your Drive folder structure
```
My Drive/
  skin_cancer_dataset/
    train/
      AKIEC/  BCC/  BKL/  DF/  MEL/  NV/  VASC/
    val/
      AKIEC/  BCC/  BKL/  DF/  MEL/  NV/  VASC/
    test/
      AKIEC/  BCC/  BKL/  DF/  MEL/  NV/  VASC/
```

If you only have one big folder of images, use the `split_dataset.py` helper below.

#### Step 2: Open Colab
1. Go to https://colab.research.google.com
2. Upload `skin_cancer_api_server.ipynb`
3. Runtime → Change runtime type → **GPU** (T4 is free, enough for this)

#### Step 3: Update the dataset path
In **Cell 0**, update:
```python
DATASET_ROOT = '/content/drive/MyDrive/skin_cancer_dataset'
```
to match your exact Drive path.

#### Step 4: Run the cells in order
- **Cell 0** — Mount Drive, verify paths
- **Cell 1** — Install packages
- **Cell 2** — Train ResNet50 (~20 epochs, ~30 min on T4 GPU)
  - Model saved to Drive as `best_skin_cancer.pt`
  - Expected accuracy: **78–85%** on HAM10000
- **Cell 3** — Test set evaluation report
- **Cell 4** — Load saved model
- **Cell 5** — Start Flask API + ngrok tunnel

#### Step 5: Get your ngrok token
1. Sign up free at https://ngrok.com
2. Dashboard → Your Authtoken → copy it
3. Paste into Cell 5: `NGROK_AUTHTOKEN = 'your_token_here'`
4. Optionally set a free static domain at https://dashboard.ngrok.com/cloud-edge/domains

#### Step 6: Copy the public URL
After running Cell 5, you'll see:
```
✅  DermAI API is LIVE
🌐  URL     : https://abc123.ngrok-free.app
👉  Add this to .env.local:
    COLAB_URL=https://abc123.ngrok-free.app
```

Add that line to your `.env.local` and restart `npm run dev`.

---

### PART 3 — Deploy to Vercel (Production)

#### Step 1: Push to GitHub
```bash
git init
git add .
git commit -m "DermAI skin cancer detection"
git remote add origin https://github.com/YOUR_USERNAME/skin-cancer-ai.git
git push -u origin main
```

#### Step 2: Deploy on Vercel
1. Go to https://vercel.com
2. Import your GitHub repo
3. Add Environment Variables (same as `.env.local`):
   - `GOOGLE_CLIENT_ID`
   - `GOOGLE_CLIENT_SECRET`
   - `NEXTAUTH_SECRET`
   - `NEXTAUTH_URL` = `https://your-app.vercel.app`
   - `COLAB_URL` = your ngrok URL (update whenever Colab restarts)

#### Step 3: Update Google OAuth redirect URI
In Google Cloud Console, add:
```
https://your-app.vercel.app/api/auth/callback/google
```

---

## 🔧 Split Dataset Helper (if needed)

If your images are all in one flat folder, run this locally:

```python
# split_dataset.py
import os, shutil, random
from pathlib import Path

SRC   = 'path/to/all/images'          # flat folder with class subfolders
DST   = 'path/to/skin_cancer_dataset' # destination root
SPLIT = (0.7, 0.15, 0.15)             # train / val / test

for cls in os.listdir(SRC):
    imgs = list(Path(SRC, cls).glob('*'))
    random.shuffle(imgs)
    n = len(imgs)
    splits = [int(n*SPLIT[0]), int(n*(SPLIT[0]+SPLIT[1]))]
    for i, (start, end, split) in enumerate([
        (0, splits[0], 'train'),
        (splits[0], splits[1], 'val'),
        (splits[1], n, 'test')
    ]):
        dst = Path(DST, split, cls)
        dst.mkdir(parents=True, exist_ok=True)
        for img in imgs[start:end]:
            shutil.copy(img, dst / img.name)
    print(f'{cls}: {splits[0]} train, {splits[1]-splits[0]} val, {n-splits[1]} test')
```

---

## 🔄 Demo Mode (No Colab needed)

Leave `COLAB_URL` empty in `.env.local`. The app returns realistic simulated predictions so you can develop and test the UI without the model running. A **"Demo Mode"** badge appears on results.

---

## ⚠️ Medical Disclaimer

This tool is for **educational and research purposes only**. It is not a substitute for professional clinical diagnosis. Always consult a board-certified dermatologist for medical decisions.
