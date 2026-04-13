#!/usr/bin/env powershell
# 🚀 DERMAI VERCEL SETUP - WINDOWS QUICK START

Write-Host ""
Write-Host "╔════════════════════════════════════════════════════════════════╗" -ForegroundColor Cyan
Write-Host "║       🚀 DERMAI - VERCEL DEPLOYMENT FINAL SETUP               ║" -ForegroundColor Cyan
Write-Host "║            ✅ ALL FILES READY - JUST 3 STEPS!               ║" -ForegroundColor Cyan
Write-Host "╚════════════════════════════════════════════════════════════════╝" -ForegroundColor Cyan
Write-Host ""

Write-Host "📋 YOUR CREDENTIALS:" -ForegroundColor Yellow
Write-Host ""
Write-Host "  NEXTAUTH_URL = " -NoNewline
Write-Host "https://skin-cancer-ai.vercel.app" -ForegroundColor Green
Write-Host ""
Write-Host "  NEXTAUTH_SECRET = " -NoNewline
Write-Host "63DWpPcJv30WrzqrN+UPmsGpLdihaVi2shr5nmSAbfo=" -ForegroundColor Green
Write-Host ""
Write-Host "  USE_SIMULATION = " -NoNewline
Write-Host "true" -ForegroundColor Green
Write-Host ""

Write-Host "🎯 COPY THESE VALUES TO VERCEL:" -ForegroundColor Cyan
Write-Host ""
Write-Host "  1. Go to: https://vercel.com/kharsha006s-projects/skin-cancer-ai" -ForegroundColor White
Write-Host "  2. Settings → Environment Variables" -ForegroundColor White
Write-Host "  3. Add 3 variables (copy from above)" -ForegroundColor White
Write-Host "  4. Save → Wait 2 min → LIVE!" -ForegroundColor White
Write-Host ""

Write-Host "═════════════════════════════════════════════════════════════════" -ForegroundColor Cyan
Write-Host "⏱️  ESTIMATED TIME: 5 MINUTES" -ForegroundColor Yellow
Write-Host "═════════════════════════════════════════════════════════════════" -ForegroundColor Cyan
Write-Host ""

Write-Host "✅ DEPLOYMENT STATUS:" -ForegroundColor Green
Write-Host ""
Write-Host "  ✓ GitHub Repository: Connected" -ForegroundColor Green
Write-Host "  ✓ Vercel Project: Created" -ForegroundColor Green
Write-Host "  ✓ Code: Pushed to GitHub" -ForegroundColor Green
Write-Host "  ⏳ Environment Variables: PENDING (you do this)" -ForegroundColor Yellow
Write-Host "  ⏳ Auto Deployment: Triggered when env vars saved" -ForegroundColor Yellow
Write-Host ""

Write-Host "🔗 LINKS:" -ForegroundColor Cyan
Write-Host ""
Write-Host "  Vercel Dashboard: https://vercel.com/kharsha006s-projects/skin-cancer-ai" -ForegroundColor White
Write-Host "  Your App (when ready): https://skin-cancer-ai.vercel.app" -ForegroundColor White
Write-Host "  GitHub Repo: https://github.com/kharsha006/skin-cancer-ai" -ForegroundColor White
Write-Host ""

Write-Host "═════════════════════════════════════════════════════════════════" -ForegroundColor Green
Write-Host "Ready? Press Enter to open Vercel dashboard..." -ForegroundColor Yellow
Read-Host

# Open Vercel dashboard
Start-Process "https://vercel.com/kharsha006s-projects/skin-cancer-ai"

Write-Host ""
Write-Host "✨ Dashboard opened! Now:" -ForegroundColor Green
Write-Host "  1. Click Settings" -ForegroundColor White
Write-Host "  2. Click Environment Variables" -ForegroundColor White
Write-Host "  3. Add the 3 variables from above" -ForegroundColor White
Write-Host "  4. Save each one" -ForegroundColor White
Write-Host "  5. Wait 2-3 minutes" -ForegroundColor White
Write-Host "  6. Your app is LIVE! 🎉" -ForegroundColor Green
Write-Host ""
