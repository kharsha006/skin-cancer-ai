#!/bin/bash
# 🚀 DermAI Vercel Deployment Setup Script

echo "╔═══════════════════════════════════════════════════════════════╗"
echo "║     🚀 DermAI - Vercel Deployment Setup              ║"
echo "╚═══════════════════════════════════════════════════════════════╝"
echo ""

# ✅ Step 1: Check prerequisites
echo "📋 Checking prerequisites..."
if ! command -v git &> /dev/null; then
    echo "❌ Git not found. Please install Git."
    exit 1
fi

if ! command -v node &> /dev/null; then
    echo "❌ Node.js not found. Please install Node.js."
    exit 1
fi

if ! command -v vercel &> /dev/null; then
    echo "⚠️  Vercel CLI not found. Installing..."
    npm install -g vercel
fi

echo "✅ Prerequisites OK"
echo ""

# ✅ Step 2: Generate NextAuth Secret
echo "🔐 Generating NextAuth Secret..."
NEXTAUTH_SECRET=$(openssl rand -base64 32)
echo "Generated: $NEXTAUTH_SECRET"
echo ""

# ✅ Step 3: Check for .env.local
echo "📝 Setting up environment variables..."
if [ ! -f .env.local ]; then
    echo "Creating .env.local..."
    cat > .env.local <<EOF
# NextAuth Configuration
NEXTAUTH_URL=https://yourdomain.vercel.app
NEXTAUTH_SECRET=$NEXTAUTH_SECRET

# Model Configuration
MODEL_PATH=/tmp/best_dermai_v2.pt
# MODEL_PATH=https://your-s3-bucket.amazonaws.com/best_dermai_v2.pt

# Optional: AWS S3 Configuration
# AWS_ACCESS_KEY_ID=your_key
# AWS_SECRET_ACCESS_KEY=your_secret
# AWS_REGION=us-east-1
EOF
    echo "✅ .env.local created"
else
    echo "⏭️  .env.local already exists"
fi
echo ""

# ✅ Step 4: Install dependencies
echo "📦 Installing dependencies..."
npm install
if [ -f requirements.txt ]; then
    pip install -r requirements.txt
fi
echo "✅ Dependencies installed"
echo ""

# ✅ Step 5: Local testing
echo "🧪 Testing local build..."
npm run build
if [ $? -ne 0 ]; then
    echo "❌ Build failed. Please check your code."
    exit 1
fi
echo "✅ Build successful"
echo ""

# ✅ Step 6: Deploy to Vercel
echo "🌐 Ready to deploy to Vercel!"
echo ""
echo "Options:"
echo "  1. Deploy now (interactive)"
echo "  2. Show deployment checklist"
echo "  3. Exit"
echo ""
read -p "Choose option (1-3): " choice

case $choice in
    1)
        echo ""
        echo "Deploying to Vercel..."
        vercel
        ;;
    2)
        cat <<EOF

📋 DEPLOYMENT CHECKLIST:

Before deploying to production, make sure:

  ✅ Update NEXTAUTH_URL in .env.local
     Current: NEXTAUTH_URL=https://yourdomain.vercel.app

  ✅ Configure Model Storage:
     - Option A: Upload model to S3
       Set MODEL_PATH=https://your-bucket.s3.amazonaws.com/best_dermai_v2.pt
     
     - Option B: Use GitHub Releases
       Set MODEL_PATH=https://github.com/kharsha006/skin-cancer-ai/releases/download/v1.0-model/best_dermai_v2.pt
     
     - Option C: Use HuggingFace Hub
       Set MODEL_PATH=https://huggingface.co/yourusername/dermai-model

  ✅ Verify all environment variables are set in Vercel:
     - NEXTAUTH_URL
     - NEXTAUTH_SECRET  
     - MODEL_PATH
     - (Optional) AWS credentials

  ✅ Test API endpoint after deployment:
     curl https://your-project.vercel.app/api/predict

📚 For detailed instructions, see DEPLOYMENT.md

EOF
        ;;
    3)
        echo "Cancelled."
        exit 0
        ;;
    *)
        echo "Invalid option."
        exit 1
        ;;
esac

echo ""
echo "🎉 Setup complete!"
echo ""
echo "Next steps:"
echo "  1. Update NEXTAUTH_URL in .env.local with your Vercel domain"
echo "  2. Upload model to cloud storage (S3, GitHub, or HuggingFace)"
echo "  3. Update MODEL_PATH in .env.local"
echo "  4. Run: vercel deploy --prod"
echo ""
