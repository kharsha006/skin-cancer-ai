#!/usr/bin/env python3
"""
🚀 DermAI Vercel Setup Automation

This script helps you set up your Vercel environment variables.
Run this to get the exact values to paste into Vercel.
"""

import subprocess
import sys
import secrets
import base64

def generate_secret():
    """Generate a secure random secret for NextAuth"""
    secret_bytes = secrets.token_bytes(32)
    return base64.b64encode(secret_bytes).decode('utf-8')

def print_vercel_config():
    """Print the configuration needed for Vercel"""
    secret = generate_secret()
    
    print("\n" + "="*70)
    print("🚀 VERCEL CONFIGURATION - COPY THESE VALUES")
    print("="*70 + "\n")
    
    config = [
        ("NEXTAUTH_URL", "https://skin-cancer-ai.vercel.app"),
        ("NEXTAUTH_SECRET", secret),
        ("USE_SIMULATION", "true"),
    ]
    
    print("📋 ADD THESE TO VERCEL PROJECT SETTINGS → ENVIRONMENT VARIABLES:\n")
    
    for i, (key, value) in enumerate(config, 1):
        print(f"{i}. Key: {key}")
        print(f"   Value: {value}")
        print(f"   Environment: Production, Preview, Development")
        print()
    
    print("="*70)
    print("✅ Run this command to deploy:")
    print("="*70)
    print("git push origin main  # Auto-deploys to Vercel\n")
    
    return {k: v for k, v in config}

if __name__ == "__main__":
    config = print_vercel_config()
    
    print("\n💾 Saving configuration to VERCEL_CONFIG.txt...")
    with open("VERCEL_CONFIG.txt", "w") as f:
        f.write("VERCEL CONFIGURATION\n")
        f.write("="*50 + "\n\n")
        for key, value in config.items():
            f.write(f"{key}={value}\n")
    
    print("✅ Done! Check VERCEL_CONFIG.txt for your values.\n")
