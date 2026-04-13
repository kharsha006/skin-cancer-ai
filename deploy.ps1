# 🚀 DermAI Vercel Deployment Setup Script (Windows)

Write-Host "╔═══════════════════════════════════════════════════════════════╗" -ForegroundColor Cyan
Write-Host "║     🚀 DermAI - Vercel Deployment Setup                      ║" -ForegroundColor Cyan
Write-Host "╚═══════════════════════════════════════════════════════════════╝" -ForegroundColor Cyan
Write-Host ""

# ✅ Step 1: Check prerequisites
Write-Host "📋 Checking prerequisites..." -ForegroundColor Yellow
$hasGit = $null -ne (Get-Command git -ErrorAction SilentlyContinue)
$hasNode = $null -ne (Get-Command node -ErrorAction SilentlyContinue)

if (-not $hasGit) {
    Write-Host "❌ Git not found. Please install Git from https://git-scm.com" -ForegroundColor Red
    exit 1
}

if (-not $hasNode) {
    Write-Host "❌ Node.js not found. Please install from https://nodejs.org" -ForegroundColor Red
    exit 1
}

Write-Host "✅ Prerequisites OK" -ForegroundColor Green
Write-Host ""

# ✅ Step 2: Generate NextAuth Secret
Write-Host "🔐 Generating NextAuth Secret..." -ForegroundColor Yellow
$bytes = [System.Security.Cryptography.RandomNumberGenerator]::GetBytes(32)
$NEXTAUTH_SECRET = [Convert]::ToBase64String($bytes)
Write-Host "Generated: $NEXTAUTH_SECRET" -ForegroundColor Cyan
Write-Host ""

# ✅ Step 3: Check for .env.local
Write-Host "📝 Setting up environment variables..." -ForegroundColor Yellow
$envPath = ".env.local"
if (-not (Test-Path $envPath)) {
    Write-Host "Creating .env.local..." -ForegroundColor Yellow
    $envContent = @"
# NextAuth Configuration
NEXTAUTH_URL=https://your-vercel-domain.vercel.app
NEXTAUTH_SECRET=$NEXTAUTH_SECRET

# Model Configuration
MODEL_PATH=/tmp/best_dermai_v2.pt
# MODEL_PATH=https://your-s3-bucket.s3.amazonaws.com/best_dermai_v2.pt

# Optional: AWS S3 Configuration
# AWS_ACCESS_KEY_ID=your_key
# AWS_SECRET_ACCESS_KEY=your_secret
# AWS_REGION=us-east-1

# Development
NEXT_PUBLIC_API_URL=http://localhost:3000/api
USE_SIMULATION=false
"@
    Set-Content -Path $envPath -Value $envContent
    Write-Host "✅ .env.local created" -ForegroundColor Green
} else {
    Write-Host "⏭️  .env.local already exists" -ForegroundColor Cyan
}
Write-Host ""

# ✅ Step 4: Install dependencies
Write-Host "📦 Installing dependencies..." -ForegroundColor Yellow
npm install
if ($LASTEXITCODE -ne 0) {
    Write-Host "❌ npm install failed" -ForegroundColor Red
    exit 1
}

if (Test-Path "requirements.txt") {
    Write-Host "Installing Python dependencies..." -ForegroundColor Yellow
    python -m pip install -r requirements.txt
}
Write-Host "✅ Dependencies installed" -ForegroundColor Green
Write-Host ""

# ✅ Step 5: Local testing
Write-Host "🧪 Testing local build..." -ForegroundColor Yellow
npm run build
if ($LASTEXITCODE -ne 0) {
    Write-Host "❌ Build failed. Please check your code." -ForegroundColor Red
    exit 1
}
Write-Host "✅ Build successful" -ForegroundColor Green
Write-Host ""

# ✅ Step 6: Deploy to Vercel
Write-Host "🌐 Ready to deploy to Vercel!" -ForegroundColor Cyan
Write-Host ""
Write-Host "Options:" -ForegroundColor Cyan
Write-Host "  1. Deploy now (interactive)" -ForegroundColor White
Write-Host "  2. Show deployment checklist" -ForegroundColor White
Write-Host "  3. Exit" -ForegroundColor White
Write-Host ""

$choice = Read-Host "Choose option (1-3)"

switch ($choice) {
    "1" {
        Write-Host ""
        Write-Host "Deploying to Vercel..." -ForegroundColor Yellow
        vercel
        break
    }
    "2" {
        Write-Host ""
        Write-Host "📋 DEPLOYMENT CHECKLIST:" -ForegroundColor Cyan
        Write-Host ""
        Write-Host "Before deploying to production, make sure:" -ForegroundColor White
        Write-Host ""
        Write-Host "  ✅ Update NEXTAUTH_URL in .env.local" -ForegroundColor White
        Write-Host "     Current: https://your-vercel-domain.vercel.app" -ForegroundColor Gray
        Write-Host ""
        Write-Host "  ✅ Configure Model Storage:" -ForegroundColor White
        Write-Host "     Option A: Upload to AWS S3" -ForegroundColor Gray
        Write-Host "       MODEL_PATH=https://bucket.s3.amazonaws.com/best_dermai_v2.pt" -ForegroundColor Gray
        Write-Host ""
        Write-Host "     Option B: Use GitHub Releases" -ForegroundColor Gray
        Write-Host "       MODEL_PATH=https://github.com/kharsha006/skin-cancer-ai/releases/download/v1/best_dermai_v2.pt" -ForegroundColor Gray
        Write-Host ""
        Write-Host "  ✅ Set Vercel environment variables:" -ForegroundColor White
        Write-Host "     - NEXTAUTH_URL" -ForegroundColor Gray
        Write-Host "     - NEXTAUTH_SECRET" -ForegroundColor Gray
        Write-Host "     - MODEL_PATH" -ForegroundColor Gray
        Write-Host ""
        Write-Host "  ✅ Test API after deployment:" -ForegroundColor White
        Write-Host "     curl https://your-project.vercel.app/api/predict" -ForegroundColor Gray
        Write-Host ""
        break
    }
    "3" {
        Write-Host "Cancelled." -ForegroundColor Yellow
        exit 0
    }
    default {
        Write-Host "Invalid option." -ForegroundColor Red
        exit 1
    }
}

Write-Host ""
Write-Host "🎉 Setup complete!" -ForegroundColor Green
Write-Host ""
Write-Host "Next steps:" -ForegroundColor Cyan
Write-Host "  1. Update NEXTAUTH_URL in .env.local with your Vercel domain" -ForegroundColor White
Write-Host "  2. Upload model to cloud storage (S3 or GitHub)" -ForegroundColor White
Write-Host "  3. Update MODEL_PATH in .env.local" -ForegroundColor White
Write-Host "  4. Run: vercel deploy --prod" -ForegroundColor White
Write-Host ""
Write-Host "📚 For detailed instructions, see DEPLOYMENT.md" -ForegroundColor Cyan
Write-Host ""
