# 📤 GitHub Upload Guide

Follow these steps to upload your project to GitHub.

---

## Step 1: Create GitHub Repository

1. Go to [github.com/new](https://github.com/new)
2. **Repository name**: `skin-cancer-ai`
3. **Description**: "AI Skin Cancer Detection with EfficientNet-B4 and Patient Metadata"
4. **Public** or **Private** (your choice)
5. **DO NOT** initialize with README (we already have one)
6. Click **"Create repository"**

---

## Step 2: Initialize Git Locally

Open PowerShell in your project directory:

```powershell
# Navigate to project
cd "d:\skin-cancer-ai (1)\skin-cancer-ai"

# Initialize git repository
git init

# Add all files
git add .

# Create initial commit
git commit -m "Initial commit: Full-stack skin cancer detection app with EfficientNet-B4"
```

---

## Step 3: Add Remote & Push

Copy the commands from your GitHub repository page. Replace `YOUR_USERNAME`:

```powershell
# Add remote origin
git remote add origin https://github.com/YOUR_USERNAME/skin-cancer-ai.git

# Rename branch to main (if needed)
git branch -M main

# Push to GitHub
git push -u origin main
```

---

## Step 4: Handle Large Model File

The `model/best_dermai_v2.pt` file is large (~150MB+). Use Git LFS:

### Option A: Use Git LFS (Recommended)

```powershell
# Install Git LFS
# Windows: Download from https://git-lfs.com or use: choco install git-lfs

# Initialize LFS
git lfs install

# Track .pt files
git lfs track "*.pt"

# Add .gitattributes
git add .gitattributes

# Commit and push
git commit -m "Add Git LFS support for model files"
git push origin main
```

### Option B: Don't Commit Model File

If you don't want to use LFS, exclude the model:

```powershell
# Edit .gitignore
# Add: model/*.pt

# Remove from git cache
git rm --cached model/*.pt

# Add and push
git add .gitignore
git commit -m "Remove model files from git (use Git LFS or re-train)"
git push origin main
```

---

## Step 5: Add `.env.local` to `.gitignore`

Make sure sensitive environment variables are never committed:

```powershell
# Verify .gitignore includes:
# .env
# .env.local

git status  # Should NOT show .env.local files
```

---

## Step 6: Complete! 🎉

Your project is now on GitHub! Share the link:

```
https://github.com/YOUR_USERNAME/skin-cancer-ai
```

---

## Optional: Add GitHub Configuration

### Add a LICENSE

```powershell
# Add MIT license
Invoke-WebRequest -Uri "https://raw.githubusercontent.com/github/gitignore/master/Global/Windows.gitignore" -OutFile "LICENSE"

# Or create manually with your name
git add LICENSE
git commit -m "Add MIT license"
git push origin main
```

### Create GitHub Issues Template

Create `.github/ISSUE_TEMPLATE/bug_report.md`:

```markdown
## Bug Report

**Describe the bug**


**Steps to reproduce**


**Expected behavior**


**System info**
- OS: 
- Python version: 
- Browser: 

**Logs**
```

### Create Pull Request Template

Create `.github/pull_request_template.md`:

```markdown
## Description


## Changes Made


## Testing


## Screenshots


## Checklist
- [ ] Code follows style guidelines
- [ ] Changes tested locally
- [ ] Documentation updated
```

---

## Subsequent Commits

After initial setup, use these commands for regular updates:

```powershell
# Make changes to files

# Stage changes
git add .

# Commit with descriptive message
git commit -m "Fix: Improve BCC detection accuracy"

# Push to GitHub
git push origin main

# Or push all branches
git push origin --all
```

---

## Useful Git Commands

```powershell
# Check status
git status

# View log
git log --oneline

# See changes
git diff

# Create new branch
git checkout -b feature/metadata-model

# Switch branch
git checkout main

# Merge branch
git merge feature/metadata-model

# Delete branch
git branch -d feature/metadata-model
```

---

## Protect Main Branch (Optional)

1. Go to repository **Settings**
2. **Branches** → **Add rule**
3. **Branch name pattern**: `main`
4. Enable:
   - ✅ Require pull request reviews before merging
   - ✅ Dismiss stale pull request approvals
   - ✅ Require branches to be up to date

---

## Add GitHub Badges to README

```markdown
[![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg)](https://opensource.org/licenses/MIT)
[![Python 3.8+](https://img.shields.io/badge/python-3.8+-blue.svg)](https://www.python.org/downloads/)
[![PyTorch](https://img.shields.io/badge/PyTorch-EE4C2C?style=flat&logo=PyTorch&logoColor=white)](https://pytorch.org/)
[![Next.js](https://img.shields.io/badge/Next.js-000000?style=flat&logo=next.js&logoColor=white)](https://nextjs.org/)
```

---

## Troubleshooting

### "Permission denied (publickey)"

```powershell
# Set up SSH key
ssh-keygen -t ed25519 -C "your_email@example.com"

# Add to GitHub: Settings → SSH and GPG keys
```

### "Remote already exists"

```powershell
git remote remove origin
git remote add origin https://github.com/YOUR_USERNAME/skin-cancer-ai.git
```

### "Branch 'main' set up tracking remote"

```powershell
# Create local tracking branch
git branch -u origin/main main
```

---

## Next Steps

1. ✅ Add to GitHub
2. ⏭️ Invite collaborators  
3. ⏭️ Enable GitHub Actions (CI/CD)
4. ⏭️ Create releases
5. ⏭️ Update documentation
6. ⏭️ Share with the community!

---

**Questions?** Check GitHub's [official docs](https://docs.github.com/)
