# 🚀 Deployment Guide - DermAI to Vercel

This guide will help you deploy the skin cancer detection app to Vercel in minutes.

## Prerequisites

✅ **Already Completed:**
- GitHub repository: https://github.com/kharsha006/skin-cancer-ai
- Vercel account: https://vercel.com (connected to GitHub)
- Model file: `model/best_dermai_v2.pt`

---

## Step 1️⃣: Prepare Your Local Environment

### 1.1 Generate NextAuth Secret
```powershell
# Option A: Using PowerShell
$secret = [Convert]::ToBase64String((1..32 | ForEach-Object { Get-Random -Maximum 256 }))
Write-Host $secret

# Option B: Online tool
# Copy from: https://generate-secret.vercel.app/32
```

Save this secret somewhere safe - you'll need it for Vercel.

### 1.2 Update Environment Variables
```bash
cd "d:\skin-cancer-ai (1)\skin-cancer-ai"
copy .env.example .env.local
```

Edit `.env.local` and update:
```
NEXTAUTH_URL=https://yourdomain.vercel.app  # Replace with your Vercel domain
NEXTAUTH_SECRET=<paste-your-generated-secret>
```

---

## Step 2️⃣: Update Model Path for Deployment

The model file needs to be downloaded at runtime on Vercel (serverless functions have limited storage).

### Option A: Store Model in S3 (Recommended)

**1. Create AWS S3 Bucket:**
- Go to AWS S3: https://s3.console.aws.amazon.com
- Create bucket: `dermai-models` (or similar)
- Upload `model/best_dermai_v2.pt`
- Make it publicly readable (or use signed URLs)

**2. Update `.env.local`:**
```
MODEL_PATH=https://dermai-models.s3.amazonaws.com/best_dermai_v2.pt
AWS_ACCESS_KEY_ID=your_key
AWS_SECRET_ACCESS_KEY=your_secret
```

### Option B: Store Model in GitHub Releases

**1. Release Model File:**
```bash
cd "d:\skin-cancer-ai (1)\skin-cancer-ai"
git tag -a v1.0-model -m "Model release"
git push origin v1.0-model
```

**2. Upload model to GitHub Release:**
- Go to: https://github.com/kharsha006/skin-cancer-ai/releases
- Create new release from tag `v1.0-model`
- Upload `best_dermai_v2.pt` file
- Copy download URL to `.env.local`

### Option C: Use HuggingFace Model Hub

Store your model on HuggingFace and reference it: `https://huggingface.co/yourusername/dermai-model`

---

## Step 3️⃣: Push to GitHub

```bash
cd "d:\skin-cancer-ai (1)\skin-cancer-ai"
git add -A
git commit -m "chore: add vercel deployment configuration"
git push origin main
```

---

## Step 4️⃣: Deploy to Vercel

### Method A: Using Vercel CLI (Easiest)

```bash
# Install Vercel CLI
npm install -g vercel

# Login to Vercel
vercel login

# Deploy
cd "d:\skin-cancer-ai (1)\skin-cancer-ai"
vercel
```

Follow the prompts:
- **Project Name**: `skin-cancer-ai`
- **Framework**: Next.js
- **Root Directory**: `./frontend`
- **Build Command**: Use default
- **Environment Variables**: Add from `.env.local`

### Method B: Deploy from GitHub (GitHub Dashboard)

**1. Go to Vercel Dashboard:**
   https://vercel.com/dashboard

**2. Click "Add New Project"**

**3. Import from GitHub:**
   - Select repository: `kharsha006/skin-cancer-ai`
   - Configure project:
     - **Framework**: Next.js
     - **Root Directory**: `frontend`
     - **Build Command**: `npm run build`
     - **Output Directory**: `.next`

**4. Add Environment Variables:**
   ```
   NEXTAUTH_URL=https://[project-name].vercel.app
   NEXTAUTH_SECRET=[your-generated-secret]
   MODEL_PATH=[your-model-url]
   ```

**5. Click "Deploy"** ✅

---

## Step 5️⃣: Verify Deployment

### Check API Status
```
GET https://[your-project].vercel.app/api/predict
```

Expected response:
```json
{
  "status": "ok",
  "model": "EfficientNet-B4",
  "classes": ["AKIEC", "BCC", "BKL", "DF", "MEL", "NV", "VASC"]
}
```

### Test Prediction
Upload an image at: `https://[your-project].vercel.app`

---

## Step 6️⃣: Add Custom Domain (Optional)

**1. Buy a Domain:**
   - Namecheap: https://www.namecheap.com
   - Google Domains: https://domains.google
   - Or use any registrar

**2. Add to Vercel:**
   - Project Settings → Domains
   - Add domain and follow DNS setup instructions
   - Update `NEXTAUTH_URL` environment variable

---

## 🔧 Environment Variables Reference

| Variable | Required | Value |
|----------|----------|-------|
| `NEXTAUTH_URL` | ✅ Yes | `https://yourdomain.vercel.app` |
| `NEXTAUTH_SECRET` | ✅ Yes | Random 32-char secret |
| `MODEL_PATH` | ✅ Yes | Path to model file (local or URL) |
| `AWS_ACCESS_KEY_ID` | ❌ Optional | AWS credentials for S3 |
| `AWS_SECRET_ACCESS_KEY` | ❌ Optional | AWS credentials for S3 |
| `NEXT_PUBLIC_API_URL` | ❌ Optional | Custom API endpoint |

---

## 📊 Performance Metrics

**Expected Performance on Vercel:**
- **Cold Start**: 3-5 seconds (first request)
- **Warm Request**: 500-1500ms (model inference)
- **Response Time**: <2 seconds (TTA with 5 passes)
- **Concurrent Requests**: Supported (autoscaling)

**To Improve Performance:**
1. Use faster storage (S3 vs GitHub)
2. Reduce model size (quantization)
3. Implement request caching
4. Use regional Vercel Edge Functions

---

## 🐛 Troubleshooting

### Issue: "Module not found: timm"
```bash
# Add torch packages to dependencies
pip install torch torchvision timm
```

### Issue: "No module named 'PIL'"
```bash
vercel env add PYTHON_REQUIREMENT_VERSION 3.11
```

### Issue: Model file not found
1. Check `MODEL_PATH` environment variable
2. Verify file accessibility (S3 permissions, GitHub public release)
3. Check Vercel logs: `vercel logs`

### Issue: Timeout errors
- Model files are too large for cold starts
- **Solution**: Pre-warm the function or use model serve

### Issue: CORS errors
- Update Next.js `next.config.mjs` with proper headers
- Check `NEXTAUTH_URL` matches actual domain

---

## Monitoring & Logging

### View Logs
```bash
vercel logs [project-name]
```

### Monitoring Dashboard
- Vercel Insights: https://vercel.com/docs/concepts/analytics
- Error tracking: Check Vercel dashboard
- Performance: View deployment analytics

---

## 🎉 Deployment Complete!

Your app is now live at: **https://[your-project].vercel.app**

### Next Steps
1. ✅ Share with dermatologists for feedback
2. ✅ Collect predictions for model improvement
3. ✅ Monitor performance metrics
4. ✅ Set up automated retraining pipeline

---

## Advanced Configuration

### Use Vercel KV (Redis) for Caching
```javascript
// Store recent predictions
import { kv } from '@vercel/kv';

await kv.setex(`prediction:${imageHash}`, 3600, result);
```

### Set up Model Updates Pipeline
Create a GitHub Action to automatically:
1. Retrain model on new data
2. Upload to S3
3. Trigger Vercel redeploy

### Multi-Region Deployment
Deploy to multiple regions for better global performance:
```bash
vercel deploy --regions sfo1 iad1 arn1
```

---

## Support & Resources

- **Vercel Docs**: https://vercel.com/docs
- **Next.js Guide**: https://nextjs.org/docs
- **Python on Vercel**: https://vercel.com/docs/concepts/functions/serverless-functions/runtimes/python
- **PyTorch Serving**: https://pytorch.org/serve

---

**Happy Deployment! 🚀**
